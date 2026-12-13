import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, {
  useAnimatedKeyboard,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { GlassSurface, withAlpha } from "@/components/ui/glass-surface";
import { HeaderIconButton } from "@/components/ui/header-icon-button";
import { SFSymbol } from "@/components/ui/sfsymbol";
import { Colors } from "@/constants/theme";
import {
  createRoutineCompletionTransition,
  getDueAtForSection,
  Project,
  Subtask,
  Task,
  useTasksStore,
} from "@/context/tasks-store";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { getIntlLocale, t } from "@/i18n";
import {
  triggerImpactHaptic,
  triggerNotificationHaptic,
  triggerSelectionHaptic,
} from "@/utils/haptics";
import { deriveActiveSectionFromDueAt, hasValidDueAt } from "@/utils/task-dates";

const pad2 = (n: number) => String(n).padStart(2, "0");

const getRoutineLabel = (task: Task): string => {
  const type = task.routineType || task.routineInterval;
  if (!type) return t("taskDetail.routine.inactive");

  switch (type) {
    case "hourly":
      return t("taskDetail.routine.hourly");
    case "daily":
      return t("taskDetail.routine.daily");
    case "weekdays":
      return t("taskDetail.routine.weekdays");
    case "weekends":
      return t("taskDetail.routine.weekends");
    case "weekly":
      return t("taskDetail.routine.weekly");
    case "biweekly":
      return t("taskDetail.routine.biweekly");
    case "monthly":
      return t("taskDetail.routine.monthly");
    case "quarterly":
      return t("taskDetail.routine.quarterly");
    case "biannually":
      return t("taskDetail.routine.biannually");
    case "yearly":
      return t("taskDetail.routine.yearly");
    case "custom":
      return t("taskDetail.routine.custom");
    default:
      return t("taskDetail.routine.default");
  }
};

const formatDueLabel = (ms: number, hasTime: boolean) => {
  if (!Number.isFinite(ms) || ms <= 0) return t("taskDetail.due.none");
  const d = new Date(ms);
  const date = d.toLocaleDateString(getIntlLocale(), {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  if (!hasTime) return date;
  return `${date} · ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

const newId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

export default function TaskViewScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tasks, setTasks, projects } = useTasksStore();
  const theme = useColorScheme() ?? "light";
  const isDark = theme === "dark";
  const keyboard = useAnimatedKeyboard();

  const animatedSpacerStyle = useAnimatedStyle(() => ({
    height: Math.max(0, keyboard.height.value - 20),
  }));

  const styles = React.useMemo(() => createStyles(theme), [theme]);

  const task = React.useMemo(() => tasks.find((t) => t.id === id), [id, tasks]);

  const project = React.useMemo(() => {
    if (!task?.projectId) return undefined;
    return projects.find((p) => p.id === task.projectId);
  }, [projects, task]);

  const taskColor = task?.color ?? project?.color ?? (isDark ? "#30D158" : "#34C759");
  const glassTint = React.useMemo(
    () => withAlpha(Colors[theme].background, isDark ? 0.12 : 0.2),
    [isDark, theme],
  );
  const glassFallback = React.useMemo(
    () => withAlpha(Colors[theme].background, isDark ? 0.62 : 0.78),
    [isDark, theme],
  );
  const hairline = isDark ? "rgba(255,255,255,0.09)" : "rgba(60,60,67,0.12)";
  const placeholder = withAlpha(Colors[theme].text, 0.35);

  const completeBg = isDark ? "#30D158" : "#34C759";
  const repeatBg = isDark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.06)";

  const isCompleted = task?.section === "completed";
  const completionProgress = useSharedValue(isCompleted ? 1 : 0);

  React.useEffect(() => {
    completionProgress.value = withTiming(isCompleted ? 1 : 0, { duration: 240 });
  }, [isCompleted]);

  const activeStyle = useAnimatedStyle(() => ({
    opacity: 1 - completionProgress.value,
    transform: [{ scale: 1 - completionProgress.value * 0.04 }],
  }));

  const doneStyle = useAnimatedStyle(() => ({
    opacity: completionProgress.value,
    transform: [{ scale: 0.96 + completionProgress.value * 0.04 }],
  }));

  const updateTask = React.useCallback(
    (patch: Partial<Task>) => {
      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      );
    },
    [id, setTasks],
  );

  const [isLocating, setIsLocating] = React.useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = React.useState("");
  const scrollRef = React.useRef<ScrollView>(null);

  const scrollToBottom = React.useCallback(() => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 280);
  }, []);

  const onUseCurrentLocation = React.useCallback(async () => {
    if (!task) return;
    try {
      setIsLocating(true);
      let Location: typeof import("expo-location");
      try {
        Location = await import("expo-location");
      } catch {
        Alert.alert(
          t("taskDetail.alert.locationUnavailableTitle"),
          t("taskDetail.alert.locationUnavailableBody"),
        );
        return;
      }

      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== "granted") {
        Alert.alert(
          t("taskDetail.alert.locationDeniedTitle"),
          t("taskDetail.alert.locationDeniedBody"),
        );
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const [rev] = await Location.reverseGeocodeAsync({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });

      const parts = [
        rev.name,
        rev.street,
        rev.district,
        rev.city,
        rev.region,
      ].filter(
        (v): v is string => typeof v === "string" && v.trim().length > 0,
      );
      const label =
        parts.slice(0, 2).join(" · ") ||
        `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`;
      updateTask({ location: label });
      triggerSelectionHaptic();
    } catch {
      Alert.alert(
        t("taskDetail.alert.locationErrorTitle"),
        t("taskDetail.alert.locationErrorBody"),
      );
    } finally {
      setIsLocating(false);
    }
  }, [task, updateTask]);

  const onToggleComplete = React.useCallback(() => {
    if (!task) return;
    triggerImpactHaptic();

    if (task.section === "completed") {
      const hasDueAt = hasValidDueAt(task.dueAt);
      const restoredSection = hasDueAt
        ? deriveActiveSectionFromDueAt(task.dueAt)
        : "today";
      updateTask(
        hasDueAt
          ? { section: restoredSection, completedAt: undefined }
          : {
              section: "today",
              completedAt: undefined,
              dueAt: getDueAtForSection("today"),
              dueHasTime: true,
            },
      );
      return;
    }

    const now = Date.now();
    const routineTransition = createRoutineCompletionTransition(
      task,
      now,
      new Set(tasks.map((candidate) => candidate.id)),
    );
    if (routineTransition) {
      setTasks((prev) => {
        const current = prev.find((candidate) => candidate.id === task.id);
        if (!current) return prev;
        const resolvedTransition = createRoutineCompletionTransition(
          current,
          now,
          new Set(prev.map((candidate) => candidate.id)),
        );
        if (!resolvedTransition) return prev;
        const next = prev.map((candidate) =>
          candidate.id === task.id ? resolvedTransition.nextTask : candidate,
        );
        return [...next, resolvedTransition.completedTask];
      });
      return;
    }

    updateTask({ section: "completed", completedAt: now });
  }, [setTasks, task, tasks, updateTask]);

  const onDelete = React.useCallback(() => {
    if (!task) return;
    Alert.alert(
      t("taskDetail.alert.deleteTitle"),
      t("taskDetail.alert.deleteBody"),
      [
        { text: t("taskDetail.alert.cancel"), style: "cancel" },
        {
          text: t("taskDetail.alert.delete"),
          style: "destructive",
          onPress: () => {
            setTasks((prev) =>
              prev.map((t) =>
                t.id === task.id ? { ...t, deletedAt: Date.now() } : t,
              ),
            );
            triggerNotificationHaptic();
            router.back();
          },
        },
      ],
    );
  }, [router, setTasks, task]);

  const clearDue = React.useCallback(() => {
    if (!task) return;
    updateTask({ dueAt: 0, dueHasTime: false });
    triggerSelectionHaptic();
  }, [task, updateTask]);

  const clearProject = React.useCallback(() => {
    updateTask({ projectId: "" });
    triggerSelectionHaptic();
  }, [updateTask]);

  const clearRoutine = React.useCallback(() => {
    updateTask({
      isRoutine: undefined,
      routineType: undefined,
      routineInterval: undefined,
      routineWeekday: undefined,
      routineNthWeek: undefined,
      routineMonthDay: undefined,
      routineMonth: undefined,
    });
    triggerSelectionHaptic();
  }, [updateTask]);

  const toggleSubtask = React.useCallback(
    (subtaskId: string) => {
      if (!task) return;
      const current = task.subtasks ?? [];
      const next = current.map((s) =>
        s.id === subtaskId ? { ...s, done: !s.done } : s,
      );
      updateTask({ subtasks: next });
      triggerSelectionHaptic();
    },
    [task, updateTask],
  );

  const deleteSubtask = React.useCallback(
    (subtaskId: string) => {
      if (!task) return;
      const current = task.subtasks ?? [];
      const next = current.filter((s) => s.id !== subtaskId);
      updateTask({ subtasks: next.length ? next : undefined });
      triggerSelectionHaptic();
    },
    [task, updateTask],
  );

  const addSubtask = React.useCallback(() => {
    if (!task) return;
    const title = newSubtaskTitle.trim();
    if (!title) return;
    const current = task.subtasks ?? [];
    const next: Subtask[] = [
      ...current,
      { id: newId("st"), title, done: false },
    ];
    updateTask({ subtasks: next });
    setNewSubtaskTitle("");
    triggerImpactHaptic();
  }, [newSubtaskTitle, task, updateTask]);

  const updateSubtaskTitle = React.useCallback(
    (subtaskId: string, title: string) => {
      if (!task) return;
      const current = task.subtasks ?? [];
      const next = current.map((s) =>
        s.id === subtaskId ? { ...s, title } : s,
      );
      updateTask({ subtasks: next });
    },
    [task, updateTask],
  );

  if (!task) {
    return (
      <View
        style={[
          styles.screen,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <Stack.Screen
          options={
            {
              title: "",
              headerTitle: "",
              headerBackButtonDisplayMode: "minimal",
            } as any
          }
        />
        <Text style={styles.notFoundTitle}>{t("taskDetail.notFound")}</Text>
        <Pressable onPress={() => router.back()} style={styles.primaryButton}>
          <Text style={styles.primaryButtonText}>{t("taskDetail.back")}</Text>
        </Pressable>
      </View>
    );
  }

  const dueHasTime = task.dueHasTime ?? true;
  const hasDueDate = Number.isFinite(task.dueAt) && task.dueAt > 0;
  const hasRoutine = Boolean(task.isRoutine && task.routineType);
  const hasLocation = Boolean(task.location && task.location.trim().length > 0);
  const hasProject = Boolean(project);

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Stack.Screen
        options={
          {
            title: "",
            headerTitle: "",
            headerTransparent: true,
            headerShadowVisible: false,
            headerStyle: { backgroundColor: "transparent" },
            headerBackButtonDisplayMode: "minimal",
            headerRight: () => (
              <HeaderIconButton
                onPress={onDelete}
                accessibilityRole="button"
                accessibilityLabel={t("taskDetail.alert.delete")}
              >
                <MaterialIcons
                  name="delete-outline"
                  size={22}
                  color={withAlpha(Colors[theme].text, 0.65)}
                />
              </HeaderIconButton>
            ),
          } as any
        }
      />

      {/* Hero Task Header */}
      <GlassSurface
        style={[styles.heroCard, { borderColor: hairline }]}
        glassEffectStyle="regular"
        tintColor={glassTint}
        fallbackBackgroundColor={glassFallback}
      >
        <View style={styles.heroRow}>
          <Pressable
            onPress={() =>
              router.push(`/task/emoji-picker?taskId=${task.id}`)
            }
            style={({ pressed }) => [
              styles.emojiButton,
              {
                backgroundColor: withAlpha(
                  taskColor,
                  isDark ? 0.2 : 0.14,
                ),
                borderColor: withAlpha(
                  taskColor,
                  isDark ? 0.35 : 0.25,
                ),
              },
              pressed && { opacity: 0.8 },
            ]}
          >
            <Text style={styles.emojiText}>{task.emoji || "📝"}</Text>
          </Pressable>

          <View style={styles.heroTextStack}>
            <TextInput
              value={task.title}
              onChangeText={(v) => updateTask({ title: v })}
              placeholder={t("taskDetail.placeholder.title")}
              placeholderTextColor={placeholder}
              multiline
              scrollEnabled={false}
              style={[
                styles.heroTitleInput,
                { color: Colors[theme].text },
                isCompleted && styles.completedText,
              ]}
            />
            <TextInput
              value={task.subtitle ?? ""}
              onChangeText={(v) =>
                updateTask({ subtitle: v.trim().length ? v : undefined })
              }
              placeholder={t("taskDetail.placeholder.subtitle")}
              placeholderTextColor={placeholder}
              multiline
              scrollEnabled={false}
              style={[
                styles.heroSubtitleInput,
                { color: withAlpha(Colors[theme].text, 0.65) },
              ]}
            />
          </View>
        </View>
      </GlassSurface>

      {/* Properties Grouped Card (iOS Inset-Grouped Style) */}
      <View style={styles.sectionWrap}>
        <Text style={styles.sectionHeaderLabel}>DETAILS</Text>
        <GlassSurface
          style={[styles.groupedCard, { borderColor: hairline }]}
          glassEffectStyle="regular"
          tintColor={glassTint}
          fallbackBackgroundColor={glassFallback}
        >
          {/* Row 1: Fälligkeit */}
          <Pressable
            onPress={() =>
              router.push(`/task/date-picker?taskId=${task.id}`)
            }
            style={({ pressed }) => [
              styles.groupedRow,
              pressed && styles.groupedRowPressed,
            ]}
          >
            <View
              style={[
                styles.rowIconBadge,
                {
                  backgroundColor: withAlpha(
                    hasDueDate ? "#0A84FF" : Colors[theme].text,
                    isDark ? 0.16 : 0.1,
                  ),
                },
              ]}
            >
              <MaterialIcons
                name="event"
                size={17}
                color={
                  hasDueDate
                    ? "#0A84FF"
                    : withAlpha(Colors[theme].text, 0.6)
                }
              />
            </View>
            <Text style={styles.rowTitle}>
              {t("taskDetail.property.date")}
            </Text>
            <View style={styles.rowRightWrap}>
              <Text
                style={[
                  styles.rowValue,
                  {
                    color: hasDueDate
                      ? "#0A84FF"
                      : withAlpha(Colors[theme].text, 0.45),
                  },
                ]}
                numberOfLines={1}
              >
                {formatDueLabel(task.dueAt, dueHasTime)}
              </Text>
              {hasDueDate ? (
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    clearDue();
                  }}
                  hitSlop={10}
                >
                  <MaterialIcons
                    name="close"
                    size={16}
                    color={withAlpha(Colors[theme].text, 0.45)}
                  />
                </Pressable>
              ) : (
                <MaterialIcons
                  name="chevron-right"
                  size={20}
                  color={withAlpha(Colors[theme].text, 0.3)}
                />
              )}
            </View>
          </Pressable>

          <View style={[styles.rowDivider, { backgroundColor: hairline }]} />

          {/* Row 2: Routine */}
          <Pressable
            onPress={() =>
              router.push(`/task/routine-picker?taskId=${task.id}`)
            }
            style={({ pressed }) => [
              styles.groupedRow,
              pressed && styles.groupedRowPressed,
            ]}
          >
            <View
              style={[
                styles.rowIconBadge,
                {
                  backgroundColor: withAlpha(
                    hasRoutine ? "#AF52DE" : Colors[theme].text,
                    isDark ? 0.16 : 0.1,
                  ),
                },
              ]}
            >
              <MaterialIcons
                name="loop"
                size={17}
                color={
                  hasRoutine
                    ? "#AF52DE"
                    : withAlpha(Colors[theme].text, 0.6)
                }
              />
            </View>
            <Text style={styles.rowTitle}>
              {t("taskDetail.property.routine")}
            </Text>
            <View style={styles.rowRightWrap}>
              <Text
                style={[
                  styles.rowValue,
                  {
                    color: hasRoutine
                      ? "#AF52DE"
                      : withAlpha(Colors[theme].text, 0.45),
                  },
                ]}
                numberOfLines={1}
              >
                {hasRoutine
                  ? getRoutineLabel(task)
                  : t("taskDetail.property.none")}
              </Text>
              {hasRoutine ? (
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    clearRoutine();
                  }}
                  hitSlop={10}
                >
                  <MaterialIcons
                    name="close"
                    size={16}
                    color={withAlpha(Colors[theme].text, 0.45)}
                  />
                </Pressable>
              ) : (
                <MaterialIcons
                  name="chevron-right"
                  size={20}
                  color={withAlpha(Colors[theme].text, 0.3)}
                />
              )}
            </View>
          </Pressable>

          <View style={[styles.rowDivider, { backgroundColor: hairline }]} />

          {/* Row 3: Ort */}
          <Pressable
            onPress={() =>
              router.push(`/task/location-picker?taskId=${task.id}`)
            }
            style={({ pressed }) => [
              styles.groupedRow,
              pressed && styles.groupedRowPressed,
            ]}
          >
            <View
              style={[
                styles.rowIconBadge,
                {
                  backgroundColor: withAlpha(
                    hasLocation ? "#34C759" : Colors[theme].text,
                    isDark ? 0.16 : 0.1,
                  ),
                },
              ]}
            >
              <MaterialIcons
                name="place"
                size={17}
                color={
                  hasLocation
                    ? "#34C759"
                    : withAlpha(Colors[theme].text, 0.6)
                }
              />
            </View>
            <Text style={styles.rowTitle}>
              {t("taskDetail.property.location")}
            </Text>
            <View style={styles.rowRightWrap}>
              <Text
                style={[
                  styles.rowValue,
                  {
                    color: hasLocation
                      ? Colors[theme].text
                      : withAlpha(Colors[theme].text, 0.45),
                  },
                ]}
                numberOfLines={1}
              >
                {task.location || t("taskDetail.placeholder.location")}
              </Text>
              {hasLocation ? (
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    updateTask({ location: undefined });
                    triggerSelectionHaptic();
                  }}
                  hitSlop={10}
                >
                  <MaterialIcons
                    name="close"
                    size={16}
                    color={withAlpha(Colors[theme].text, 0.45)}
                  />
                </Pressable>
              ) : isLocating ? (
                <ActivityIndicator size="small" />
              ) : (
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    onUseCurrentLocation();
                  }}
                  hitSlop={8}
                >
                  <MaterialIcons
                    name="my-location"
                    size={16}
                    color={withAlpha(Colors[theme].text, 0.45)}
                  />
                </Pressable>
              )}
            </View>
          </Pressable>

          <View style={[styles.rowDivider, { backgroundColor: hairline }]} />

          {/* Row 4: Projekt */}
          <Pressable
            onPress={() =>
              router.push(`/task/project-picker?taskId=${task.id}`)
            }
            style={({ pressed }) => [
              styles.groupedRow,
              pressed && styles.groupedRowPressed,
            ]}
          >
            <View
              style={[
                styles.rowIconBadge,
                {
                  backgroundColor: withAlpha(
                    project?.color ?? Colors[theme].text,
                    isDark ? 0.16 : 0.1,
                  ),
                },
              ]}
            >
              {project ? (
                project.emoji ? (
                  <Text style={styles.projectEmoji}>{project.emoji}</Text>
                ) : (
                  <SFSymbol
                    name={project.icon}
                    size={15}
                    color={project.color}
                  />
                )
              ) : (
                <MaterialIcons
                  name="folder"
                  size={17}
                  color={withAlpha(Colors[theme].text, 0.6)}
                />
              )}
            </View>
            <Text style={styles.rowTitle}>
              {t("taskDetail.property.project")}
            </Text>
            <View style={styles.rowRightWrap}>
              <Text
                style={[
                  styles.rowValue,
                  {
                    color: hasProject
                      ? Colors[theme].text
                      : withAlpha(Colors[theme].text, 0.45),
                  },
                ]}
                numberOfLines={1}
              >
                {project?.name ?? t("taskDetail.property.noneProject")}
              </Text>
              {hasProject ? (
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    clearProject();
                  }}
                  hitSlop={10}
                >
                  <MaterialIcons
                    name="close"
                    size={16}
                    color={withAlpha(Colors[theme].text, 0.45)}
                  />
                </Pressable>
              ) : (
                <MaterialIcons
                  name="chevron-right"
                  size={20}
                  color={withAlpha(Colors[theme].text, 0.3)}
                />
              )}
            </View>
          </Pressable>
        </GlassSurface>
      </View>

      {/* Subtasks Section */}
      <View style={styles.sectionWrap}>
        <Text style={styles.sectionHeaderLabel}>
          {t("taskDetail.panel.tasks").toUpperCase()}
        </Text>
        <GlassSurface
          style={[styles.groupedCard, { borderColor: hairline }]}
          glassEffectStyle="regular"
          tintColor={glassTint}
          fallbackBackgroundColor={glassFallback}
        >
          {(task.subtasks ?? []).map((s, idx) => (
            <View key={s.id}>
              {idx > 0 && (
                <View
                  style={[styles.rowDivider, { backgroundColor: hairline }]}
                />
              )}
              <View style={styles.subtaskItemRow}>
                <Pressable
                  onPress={() => toggleSubtask(s.id)}
                  hitSlop={10}
                  style={styles.subtaskCheckPressable}
                >
                  <MaterialIcons
                    name={
                      s.done ? "check-circle" : "radio-button-unchecked"
                    }
                    size={20}
                    color={
                      s.done
                        ? "#34C759"
                        : withAlpha(Colors[theme].text, 0.4)
                    }
                  />
                </Pressable>
                <TextInput
                  value={s.title}
                  onChangeText={(v) => updateSubtaskTitle(s.id, v)}
                  placeholder={t("taskDetail.placeholder.subtask")}
                  placeholderTextColor={placeholder}
                  multiline
                  scrollEnabled={false}
                  style={[
                    styles.subtaskInput,
                    {
                      color: withAlpha(
                        Colors[theme].text,
                        s.done ? 0.45 : 0.92,
                      ),
                      textDecorationLine: s.done
                        ? "line-through"
                        : "none",
                    },
                  ]}
                />
                <Pressable
                  onPress={() => deleteSubtask(s.id)}
                  hitSlop={10}
                  style={styles.subtaskDeletePressable}
                >
                  <MaterialIcons
                    name="close"
                    size={16}
                    color={withAlpha(Colors[theme].text, 0.35)}
                  />
                </Pressable>
              </View>
            </View>
          ))}

          {(task.subtasks ?? []).length > 0 && (
            <View style={[styles.rowDivider, { backgroundColor: hairline }]} />
          )}

          <View style={styles.addSubtaskRow}>
            <MaterialIcons
              name="add"
              size={20}
              color={Colors[theme].tint}
              style={{ marginRight: 10 }}
            />
            <TextInput
              value={newSubtaskTitle}
              onChangeText={setNewSubtaskTitle}
              placeholder={t("taskDetail.placeholder.newSubtask")}
              placeholderTextColor={placeholder}
              style={[styles.addSubtaskInput, { color: Colors[theme].text }]}
              onSubmitEditing={addSubtask}
              returnKeyType="done"
            />
            {newSubtaskTitle.trim().length > 0 && (
              <Pressable
                onPress={addSubtask}
                hitSlop={8}
                style={styles.addSubtaskSubmitBtn}
              >
                <MaterialIcons
                  name="arrow-upward"
                  size={16}
                  color="#FFFFFF"
                />
              </Pressable>
            )}
          </View>
        </GlassSurface>
      </View>

      {/* Notes Section */}
      <View style={styles.sectionWrap}>
        <Text style={styles.sectionHeaderLabel}>
          {t("taskDetail.panel.notes").toUpperCase()}
        </Text>
        <GlassSurface
          style={[styles.groupedCard, { borderColor: hairline }]}
          glassEffectStyle="regular"
          tintColor={glassTint}
          fallbackBackgroundColor={glassFallback}
        >
          <TextInput
            value={task.notes ?? ""}
            onChangeText={(v) =>
              updateTask({ notes: v.length ? v : undefined })
            }
            placeholder={t("taskDetail.placeholder.notes")}
            placeholderTextColor={placeholder}
            multiline
            onFocus={scrollToBottom}
            style={[styles.notesInput, { color: Colors[theme].text }]}
          />
        </GlassSurface>
      </View>

      {/* Primary Completion Button */}
      <View style={styles.bottomActionContainer}>
        <Pressable
          onPress={onToggleComplete}
          style={({ pressed }) => [
            styles.primaryActionPressable,
            pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
          ]}
        >
          <View style={styles.primaryActionButtonWrap}>
            {/* Active (Mark Done) */}
            <Animated.View style={[StyleSheet.absoluteFill, activeStyle]}>
              <GlassSurface
                style={styles.primaryActionButton}
                glassEffectStyle="regular"
                tintColor={withAlpha(completeBg, isDark ? 0.6 : 0.45)}
                fallbackBackgroundColor={withAlpha(
                  completeBg,
                  isDark ? 0.65 : 0.5,
                )}
              >
                <MaterialIcons
                  name="check"
                  size={20}
                  color="#FFFFFF"
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.primaryActionText}>
                  {t("taskDetail.action.complete")}
                </Text>
              </GlassSurface>
            </Animated.View>

            {/* Completed (Undo) */}
            <Animated.View style={doneStyle}>
              <GlassSurface
                style={styles.primaryActionButton}
                glassEffectStyle="regular"
                tintColor={repeatBg}
                fallbackBackgroundColor={repeatBg}
              >
                <MaterialIcons
                  name="undo"
                  size={20}
                  color={Colors[theme].text}
                  style={{ marginRight: 8 }}
                />
                <Text
                  style={[
                    styles.primaryActionText,
                    { color: Colors[theme].text },
                  ]}
                >
                  {t("taskDetail.action.repeat")}
                </Text>
              </GlassSurface>
            </Animated.View>
          </View>
        </Pressable>
      </View>

      <Animated.View style={animatedSpacerStyle} />
    </ScrollView>
  );
}

const createStyles = (theme: keyof typeof Colors) => {
  const isDark = theme === "dark";
  const text = Colors[theme].text;
  const background = Colors[theme].background;

  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: background,
    },
    content: {
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 48,
      gap: 20,
    },

    // Hero Task Card
    heroCard: {
      borderRadius: 20,
      paddingHorizontal: 16,
      paddingVertical: 14,
      overflow: "hidden",
      borderWidth: StyleSheet.hairlineWidth,
    },
    heroRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 14,
    },
    emojiButton: {
      width: 44,
      height: 44,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: StyleSheet.hairlineWidth,
      marginTop: 2,
    },
    emojiText: {
      fontSize: 22,
    },
    heroTextStack: {
      flex: 1,
      gap: 4,
    },
    heroTitleInput: {
      fontSize: 20,
      fontWeight: "700",
      letterSpacing: -0.3,
      paddingVertical: 0,
      minHeight: 28,
    },
    heroSubtitleInput: {
      fontSize: 14,
      fontWeight: "500",
      lineHeight: 19,
      paddingVertical: 0,
      minHeight: 20,
    },
    completedText: {
      textDecorationLine: "line-through",
      opacity: 0.55,
    },

    // Inset-Grouped Sections
    sectionWrap: {
      gap: 6,
    },
    sectionHeaderLabel: {
      fontSize: 12,
      fontWeight: "600",
      color: withAlpha(text, 0.5),
      letterSpacing: 0.4,
      paddingLeft: 12,
      textTransform: "uppercase",
    },
    groupedCard: {
      borderRadius: 18,
      overflow: "hidden",
      borderWidth: StyleSheet.hairlineWidth,
    },
    groupedRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 14,
      paddingVertical: 12,
      gap: 12,
      minHeight: 48,
    },
    groupedRowPressed: {
      backgroundColor: isDark
        ? "rgba(255,255,255,0.06)"
        : "rgba(0,0,0,0.03)",
    },
    rowIconBadge: {
      width: 30,
      height: 30,
      borderRadius: 9,
      alignItems: "center",
      justifyContent: "center",
    },
    projectEmoji: {
      fontSize: 15,
      lineHeight: 18,
    },
    rowTitle: {
      fontSize: 16,
      fontWeight: "500",
      color: text,
      flexShrink: 0,
    },
    rowRightWrap: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "flex-end",
      gap: 8,
      paddingLeft: 10,
    },
    rowValue: {
      fontSize: 15,
      fontWeight: "400",
      textAlign: "right",
      flexShrink: 1,
    },
    rowDivider: {
      height: StyleSheet.hairlineWidth,
      marginLeft: 56,
    },

    // Subtasks
    subtaskItemRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 14,
      paddingVertical: 10,
      gap: 10,
    },
    subtaskCheckPressable: {
      padding: 2,
    },
    subtaskInput: {
      flex: 1,
      fontSize: 15,
      fontWeight: "500",
      lineHeight: 20,
      paddingVertical: 0,
    },
    subtaskDeletePressable: {
      padding: 4,
    },
    addSubtaskRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    addSubtaskInput: {
      flex: 1,
      fontSize: 15,
      fontWeight: "500",
      paddingVertical: 0,
    },
    addSubtaskSubmitBtn: {
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: Colors[theme].tint,
      alignItems: "center",
      justifyContent: "center",
      marginLeft: 8,
    },

    // Notes
    notesInput: {
      fontSize: 15,
      lineHeight: 22,
      fontWeight: "400",
      minHeight: 100,
      paddingHorizontal: 14,
      paddingVertical: 12,
      textAlignVertical: "top",
    },

    // Bottom Action
    bottomActionContainer: {
      marginTop: 4,
      gap: 12,
    },
    primaryActionPressable: {
      borderRadius: 16,
      overflow: "hidden",
    },
    primaryActionButtonWrap: {
      height: 52,
    },
    primaryActionButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      height: 52,
      borderRadius: 16,
      paddingHorizontal: 16,
    },
    primaryActionText: {
      fontSize: 16,
      fontWeight: "600",
      color: "#FFFFFF",
      letterSpacing: -0.2,
    },

    notFoundTitle: {
      fontSize: 18,
      fontWeight: "700",
      color: text,
    },
    primaryButton: {
      marginTop: 12,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 14,
      backgroundColor: isDark ? "#2C2C2E" : "#111827",
    },
    primaryButtonText: {
      color: "#FFFFFF",
      fontSize: 14,
      fontWeight: "600",
    },
  });
};

