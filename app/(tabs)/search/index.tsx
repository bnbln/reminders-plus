import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { TaskSwipeDraggableList } from "@/components/tasks/task-swipe-draggable-list";
import { GlassSurface, withAlpha } from "@/components/ui/glass-surface";
import { SFSymbol } from "@/components/ui/sfsymbol";
import { StreakAccentBackground } from "@/components/ui/streak-accent-background";
import { Colors } from "@/constants/theme";
import { useHomeFilters } from "@/context/home-filters-store";
import { Note, useNotesStore } from "@/context/notes-store";
import {
  createRoutineCompletionTransition,
  type Task,
  useTasksStore,
} from "@/context/tasks-store";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { formatDate, getIntlLocale, t } from "@/i18n";
import { triggerSelectionHaptic } from "@/utils/haptics";

const IOS_LIGHT_BASE_BACKGROUND = "#F2F2F7";
const IOS_LIGHT_ELEVATED_SURFACE = "#FFFFFF";
const HOME_TASK_ROW_SURFACE_LIGHT = IOS_LIGHT_ELEVATED_SURFACE;
const HOME_TASK_ROW_SURFACE_DARK = "rgba(35, 35, 35, 0.2)";
const SEARCH_RESULT_LIMIT = 120;
const SEARCH_TASK_ITEM_SPACING = 8;

export default function SearchIndex() {
  const router = useRouter();
  const { q, withSubtasks } = useLocalSearchParams<{
    q?: string;
    withSubtasks?: string;
  }>();
  const theme = useColorScheme() ?? "light";
  const isDark = theme === "dark";
  const styles = React.useMemo(() => createStyles(theme), [theme]);

  const { tasks, setTasks, projects } = useTasksStore();
  const { notes } = useNotesStore();
  const { enabledTags, showTagIcons, showCompactSubtasks } = useHomeFilters();
  const withSubtasksEnabled =
    withSubtasks === undefined ? showCompactSubtasks : withSubtasks === "1";

  const projectsById = React.useMemo(
    () => new Map(projects.map((p) => [p.id, p] as const)),
    [projects],
  );

  const query = typeof q === "string" ? q.trim().toLowerCase() : "";

  // 1. Matching Tasks
  const matchingTasks = React.useMemo(() => {
    if (!query) return [];
    return tasks
      .filter((t) => !t.deletedAt)
      .filter((t) => {
        const hay =
          `${t.title} ${t.subtitle ?? ""} ${t.notes ?? ""}`.toLowerCase();
        return hay.includes(query);
      })
      .slice(0, SEARCH_RESULT_LIMIT);
  }, [query, tasks]);

  // 2. Matching Notes
  const matchingNotes = React.useMemo(() => {
    if (!query) return [];
    return notes
      .filter((n) => !n.deletedAt)
      .filter((n) => {
        const hay = `${n.title} ${n.content}`.toLowerCase();
        return hay.includes(query);
      })
      .slice(0, 20);
  }, [notes, query]);

  // 3. Matching Projects
  const matchingProjects = React.useMemo(() => {
    if (!query) return [];
    return projects
      .filter((p) => !p.deletedAt)
      .filter((p) => {
        const hay = `${p.name} ${p.description ?? ""}`.toLowerCase();
        return hay.includes(query);
      })
      .slice(0, 10);
  }, [projects, query]);

  const hasAnyResults =
    matchingTasks.length > 0 ||
    matchingNotes.length > 0 ||
    matchingProjects.length > 0;

  const enabledTagsSeed = React.useMemo(
    () => Array.from(enabledTags).sort().join(","),
    [enabledTags],
  );
  const rowLayoutSeed = React.useMemo(
    () =>
      `${enabledTagsSeed}|icons:${showTagIcons ? 1 : 0}|subtasks:${withSubtasksEnabled ? 1 : 0}`,
    [enabledTagsSeed, showTagIcons, withSubtasksEnabled],
  );
  const keyForTask = React.useCallback(
    (task: Task) =>
      `task-${task.id}:${rowLayoutSeed}:${task.subtitle?.length ?? 0}:${task.subtasks?.length ?? 0}:${task.notes?.length ?? 0}:${task.dueAt}:${task.dueHasTime ? 1 : 0}:${task.completedAt ?? 0}:${task.color ?? ""}`,
    [rowLayoutSeed],
  );

  const onPressTask = React.useCallback(
    (taskId: string) => {
      router.push({ pathname: "/task/[id]", params: { id: taskId } });
    },
    [router],
  );

  const toggleComplete = React.useCallback(
    (taskId: string) => {
      const now = Date.now();
      setTasks((prev) => {
        const task = prev.find((candidate) => candidate.id === taskId);
        if (!task) return prev;

        const routineTransition = createRoutineCompletionTransition(
          task,
          now,
          new Set(prev.map((candidate) => candidate.id)),
        );
        if (routineTransition && task.section !== "completed") {
          const next = prev.map((candidate) =>
            candidate.id === taskId ? routineTransition.nextTask : candidate,
          );
          return [...next, routineTransition.completedTask];
        }

        return prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                section: "completed",
                completedAt: now,
              }
            : t,
        );
      });
    },
    [setTasks],
  );

  const deleteTask = React.useCallback(
    (taskId: string) => {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId ? { ...t, deletedAt: Date.now() } : t,
        ),
      );
    },
    [setTasks],
  );

  const toggleSubtask = React.useCallback(
    (taskId: string, subtaskId: string) => {
      setTasks((prev) => {
        let changed = false;
        const next = prev.map((task) => {
          if (task.id !== taskId || !task.subtasks?.length) return task;

          let toggled = false;
          const subtasks = task.subtasks.map((subtask) => {
            if (subtask.id !== subtaskId) return subtask;
            toggled = true;
            return { ...subtask, done: !subtask.done };
          });

          if (!toggled) return task;
          changed = true;
          return { ...task, subtasks };
        });

        return changed ? next : prev;
      });
    },
    [setTasks],
  );

  const handleReorder = React.useCallback(() => {}, []);
  const isEmptyWithoutQuery = query.length === 0;

  const glassTint = React.useMemo(
    () => withAlpha(Colors[theme].background, isDark ? 0.16 : 0.28),
    [isDark, theme],
  );
  const glassFallback = React.useMemo(
    () => withAlpha(Colors[theme].background, isDark ? 0.7 : 0.85),
    [isDark, theme],
  );
  const hairline = isDark ? "rgba(255,255,255,0.09)" : "rgba(60,60,67,0.12)";
  const cardBorder = isDark
    ? "rgba(255,255,255,0.12)"
    : "rgba(60,60,67,0.14)";

  return (
    <View style={[styles.container, { backgroundColor: "transparent" }]}>
      <StreakAccentBackground isDark={isDark} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
      >
        {isEmptyWithoutQuery ? (
          <View style={styles.empty}>
            <GlassSurface
              style={[styles.emptyCard, { borderColor: cardBorder }]}
              glassEffectStyle="regular"
              tintColor={glassTint}
              fallbackBackgroundColor={glassFallback}
            >
              <View style={styles.emptyIconWrap}>
                <MaterialIcons
                  name="search"
                  size={28}
                  color={withAlpha(Colors[theme].text, isDark ? 0.8 : 0.72)}
                />
              </View>
              <Text style={styles.emptyTitle}>{t("search.placeholder")}</Text>
              <Text style={styles.emptyText}>{t("search.empty.hint")}</Text>
            </GlassSurface>
          </View>
        ) : !hasAnyResults ? (
          <View style={styles.empty}>
            <GlassSurface
              style={[styles.emptyCard, { borderColor: cardBorder }]}
              glassEffectStyle="regular"
              tintColor={glassTint}
              fallbackBackgroundColor={glassFallback}
            >
              <View style={styles.emptyIconWrap}>
                <MaterialIcons
                  name="search-off"
                  size={28}
                  color={withAlpha(Colors[theme].text, isDark ? 0.8 : 0.72)}
                />
              </View>
              <Text style={styles.emptyTitle}>
                {t("search.empty.noResults", { query: q ?? "" })}
              </Text>
              <Text style={styles.emptyText}>{t("search.empty.hint")}</Text>
            </GlassSurface>
          </View>
        ) : (
          <View style={styles.resultsStack}>
            {/* 1. Matching Notes Section */}
            {matchingNotes.length > 0 && (
              <View style={styles.resultSection}>
                <Text style={styles.sectionHeaderLabel}>
                  {t("common.notes").toUpperCase()} ({matchingNotes.length})
                </Text>
                <GlassSurface
                  style={[styles.groupedCard, { borderColor: cardBorder }]}
                  glassEffectStyle="regular"
                  tintColor={glassTint}
                  fallbackBackgroundColor={glassFallback}
                >
                  {matchingNotes.map((note, index) => (
                    <React.Fragment key={note.id}>
                      {index > 0 && (
                        <View
                          style={[
                            styles.cardDivider,
                            { backgroundColor: hairline },
                          ]}
                        />
                      )}
                      <Pressable
                        onPress={() => {
                          triggerSelectionHaptic();
                          router.push(`/(tabs)/notes/${note.id}`);
                        }}
                        style={({ pressed }) => [
                          styles.noteRow,
                          pressed && styles.noteRowPressed,
                        ]}
                      >
                        <View style={styles.noteIconBadge}>
                          <SFSymbol
                            name="note.text"
                            fallback={
                              <MaterialIcons
                                name="description"
                                size={18}
                                color="#FF9500"
                              />
                            }
                            size={16}
                            color="#FF9500"
                          />
                        </View>
                        <View style={styles.noteTextStack}>
                          <View style={styles.noteTitleRow}>
                            <Text
                              style={[
                                styles.noteTitle,
                                { color: Colors[theme].text },
                              ]}
                              numberOfLines={1}
                            >
                              {note.title.trim() ||
                                note.content.split("\n")[0]?.trim() ||
                                "Notiz"}
                            </Text>
                            {note.pinned && (
                              <MaterialIcons
                                name="push-pin"
                                size={13}
                                color="#FF9500"
                              />
                            )}
                          </View>
                          <Text
                            style={[
                              styles.noteSnippet,
                              { color: withAlpha(Colors[theme].text, 0.55) },
                            ]}
                            numberOfLines={1}
                          >
                            {note.content.replace(/\n+/g, " ").trim() ||
                              "Kein zusätzlicher Text"}
                          </Text>
                        </View>
                        <MaterialIcons
                          name="chevron-right"
                          size={18}
                          color={withAlpha(Colors[theme].text, 0.3)}
                        />
                      </Pressable>
                    </React.Fragment>
                  ))}
                </GlassSurface>
              </View>
            )}

            {/* 2. Matching Projects Section */}
            {matchingProjects.length > 0 && (
              <View style={styles.resultSection}>
                <Text style={styles.sectionHeaderLabel}>
                  {t("tabs.projects").toUpperCase()} ({matchingProjects.length})
                </Text>
                <GlassSurface
                  style={[styles.groupedCard, { borderColor: cardBorder }]}
                  glassEffectStyle="regular"
                  tintColor={glassTint}
                  fallbackBackgroundColor={glassFallback}
                >
                  {matchingProjects.map((project, index) => (
                    <React.Fragment key={project.id}>
                      {index > 0 && (
                        <View
                          style={[
                            styles.cardDivider,
                            { backgroundColor: hairline },
                          ]}
                        />
                      )}
                      <Pressable
                        onPress={() => {
                          triggerSelectionHaptic();
                          router.push(`/explore/${project.id}`);
                        }}
                        style={({ pressed }) => [
                          styles.noteRow,
                          pressed && styles.noteRowPressed,
                        ]}
                      >
                        <View
                          style={[
                            styles.projectIconBadge,
                            {
                              backgroundColor: withAlpha(
                                project.color,
                                isDark ? 0.22 : 0.15,
                              ),
                            },
                          ]}
                        >
                          {project.emoji ? (
                            <Text style={{ fontSize: 16 }}>{project.emoji}</Text>
                          ) : (
                            <MaterialIcons
                              name="folder"
                              size={18}
                              color={project.color}
                            />
                          )}
                        </View>
                        <View style={styles.noteTextStack}>
                          <Text
                            style={[
                              styles.noteTitle,
                              { color: Colors[theme].text },
                            ]}
                            numberOfLines={1}
                          >
                            {project.name}
                          </Text>
                          {project.description ? (
                            <Text
                              style={[
                                styles.noteSnippet,
                                { color: withAlpha(Colors[theme].text, 0.55) },
                              ]}
                              numberOfLines={1}
                            >
                              {project.description}
                            </Text>
                          ) : null}
                        </View>
                        <MaterialIcons
                          name="chevron-right"
                          size={18}
                          color={withAlpha(Colors[theme].text, 0.3)}
                        />
                      </Pressable>
                    </React.Fragment>
                  ))}
                </GlassSurface>
              </View>
            )}

            {/* 3. Matching Tasks Section */}
            {matchingTasks.length > 0 && (
              <View style={styles.resultSection}>
                <Text style={styles.sectionHeaderLabel}>
                  {t("tabs.tasks").toUpperCase()} ({matchingTasks.length})
                </Text>
                <TaskSwipeDraggableList
                  renderMode="static"
                  animateDataLayoutChanges={false}
                  theme={theme}
                  isDark={theme === "dark"}
                  tasks={matchingTasks}
                  keyForTask={keyForTask}
                  projectsById={projectsById}
                  rowStyles={styles}
                  itemSpacing={SEARCH_TASK_ITEM_SPACING}
                  contentContainerStyle={styles.listContent}
                  containerStyle={{ backgroundColor: "transparent" }}
                  empty={null}
                  enabledTags={enabledTags}
                  showTaskIcons={showTagIcons}
                  showCompactSubtasks={withSubtasksEnabled}
                  onPressTask={onPressTask}
                  toggleComplete={toggleComplete}
                  toggleSubtask={toggleSubtask}
                  deleteTask={deleteTask}
                  onReorder={handleReorder}
                  sortByOrderRank={false}
                />
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const createStyles = (theme: keyof typeof Colors) => {
  const isDark = theme === "dark";
  const useAppleLightPalette = !isDark && Platform.OS === "ios";
  const text = Colors[theme].text;
  const rowCardSurface = isDark
    ? HOME_TASK_ROW_SURFACE_DARK
    : HOME_TASK_ROW_SURFACE_LIGHT;
  const heroCardBorder = isDark
    ? "rgba(255,255,255,0.09)"
    : useAppleLightPalette
      ? "rgba(60,60,67,0.18)"
      : "rgba(17,24,28,0.09)";
  const rowMetaText = withAlpha(text, 0.48);
  const dangerBg = isDark ? "rgba(255,69,58,0.18)" : "rgba(255,59,48,0.14)";
  const dangerBorder = isDark ? "rgba(255,69,58,0.32)" : "rgba(255,59,48,0.26)";

  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: "transparent",
    },
    scroll: {
      flex: 1,
      backgroundColor: "transparent",
    },
    content: {
      paddingHorizontal: 16,
      paddingTop: 8,
      paddingBottom: 184,
    },
    resultsStack: {
      gap: 20,
    },
    resultSection: {
      gap: 8,
    },
    sectionHeaderLabel: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "700",
      letterSpacing: 0.8,
      textTransform: "uppercase",
      color: text,
      opacity: 0.48,
      paddingLeft: 4,
    },
    groupedCard: {
      borderRadius: 18,
      borderWidth: StyleSheet.hairlineWidth,
      overflow: "hidden",
    },
    cardDivider: {
      height: StyleSheet.hairlineWidth,
      marginLeft: 52,
    },
    noteRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 14,
      paddingVertical: 12,
      gap: 12,
    },
    noteRowPressed: {
      backgroundColor: isDark
        ? "rgba(255,255,255,0.06)"
        : "rgba(0,0,0,0.04)",
    },
    noteIconBadge: {
      width: 32,
      height: 32,
      borderRadius: 9,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: isDark
        ? "rgba(255, 149, 0, 0.16)"
        : "rgba(255, 149, 0, 0.12)",
    },
    projectIconBadge: {
      width: 32,
      height: 32,
      borderRadius: 9,
      alignItems: "center",
      justifyContent: "center",
    },
    noteTextStack: {
      flex: 1,
      gap: 2,
    },
    noteTitleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    noteTitle: {
      fontSize: 15,
      fontWeight: "600",
      letterSpacing: -0.2,
      flex: 1,
    },
    noteSnippet: {
      fontSize: 13,
      fontWeight: "400",
    },
    listContent: {
      paddingBottom: 0,
    },
    itemSpacer: {
      marginBottom: 0,
      width: "100%",
      alignSelf: "stretch",
    },
    swipeClip: {
      borderRadius: 20,
      overflow: "hidden",
      backgroundColor: "transparent",
      marginHorizontal: 0,
      minHeight: 52,
      width: "100%",
      alignSelf: "stretch",
    },
    underlay: {
      ...StyleSheet.absoluteFillObject,
    },
    actionSlot: {
      position: "absolute",
      top: 0,
      bottom: 0,
      justifyContent: "center",
    },
    actionSlotLeft: {
      left: 0,
      alignItems: "center",
    },
    actionSlotRight: {
      right: 0,
      alignItems: "center",
    },
    actionSlotInner: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      alignSelf: "stretch",
    },
    row: {
      minHeight: 52,
      width: "100%",
      borderRadius: 20,
      backgroundColor: rowCardSurface,
      justifyContent: "center",
      paddingHorizontal: 12,
      paddingVertical: 8,
      gap: 4,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: heroCardBorder,
    },
    dragRow: {
      borderRadius: 20,
      backgroundColor: rowCardSurface,
      borderWidth: 0,
      opacity: 1,
      overflow: "visible",
      zIndex: 80,
      elevation: 28,
      shadowColor: "#000000",
      shadowOpacity: isDark ? 0.24 : 0.12,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 8 },
    },
    rowInner: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 10,
    },
    emojiTile: {
      width: 36,
      height: 36,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
      borderWidth: 0,
      marginTop: 0,
      backgroundColor: "transparent",
    },
    emojiText: {
      fontSize: 24,
    },
    textStack: {
      flex: 1,
      gap: 2,
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    rowTitle: {
      flex: 1,
      fontSize: 16,
      lineHeight: 20,
      fontWeight: "700",
      color: text,
      letterSpacing: -0.2,
    },
    rowMeta: {
      fontSize: 10,
      lineHeight: 14,
      fontWeight: "600",
      color: rowMetaText,
      letterSpacing: 0.1,
    },
    rowSubtitle: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "500",
      color: withAlpha(text, 0.32),
    },
    tagRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
      marginTop: 2,
    },
    tagChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      maxWidth: "100%",
      paddingVertical: 2,
      paddingHorizontal: 8,
      borderRadius: 999,
      borderWidth: 0,
      backgroundColor: isDark
        ? "rgba(255,255,255,0.12)"
        : useAppleLightPalette
          ? IOS_LIGHT_BASE_BACKGROUND
          : "rgba(255,255,255,0.85)",
    },
    tagChipDanger: {
      backgroundColor: dangerBg,
      borderColor: dangerBorder,
    },
    tagChipText: {
      fontSize: 10,
      lineHeight: 14,
      fontWeight: "700",
      letterSpacing: 0.2,
      textTransform: "uppercase",
      color: isDark ? withAlpha(text, 0.7) : withAlpha(text, 0.5),
      maxWidth: 220,
    },
    empty: {
      minHeight: 340,
      justifyContent: "center",
      alignItems: "center",
      paddingVertical: 24,
    },
    emptyCard: {
      width: "100%",
      borderRadius: 20,
      paddingHorizontal: 20,
      paddingVertical: 28,
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      borderWidth: StyleSheet.hairlineWidth,
    },
    emptyIconWrap: {
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: withAlpha(text, isDark ? 0.12 : 0.08),
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: withAlpha(text, isDark ? 0.22 : 0.12),
      marginBottom: 2,
    },
    emptyTitle: {
      fontSize: 17,
      lineHeight: 22,
      fontWeight: "700",
      textAlign: "center",
      color: text,
    },
    emptyText: {
      fontSize: 14,
      lineHeight: 18,
      fontWeight: "500",
      color: withAlpha(text, isDark ? 0.58 : 0.52),
      textAlign: "center",
    },
  });
};
