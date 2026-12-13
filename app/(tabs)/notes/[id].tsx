import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import {
  Alert,
  Keyboard,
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
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GlassSurface, withAlpha } from "@/components/ui/glass-surface";
import { HeaderIconButton } from "@/components/ui/header-icon-button";
import { SFSymbol } from "@/components/ui/sfsymbol";
import { StreakAccentBackground } from "@/components/ui/streak-accent-background";
import { Colors } from "@/constants/theme";
import { useNotesStore } from "@/context/notes-store";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { formatDate, getIntlLocale, t } from "@/i18n";
import {
  triggerImpactHaptic,
  triggerNotificationHaptic,
  triggerSelectionHaptic,
} from "@/utils/haptics";

const formatDetailDate = (timestamp: number): string => {
  const d = new Date(timestamp);
  const dateStr = d.toLocaleDateString(getIntlLocale(), {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const timeStr = d.toLocaleTimeString(getIntlLocale(), {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${dateStr} um ${timeStr}`;
};

export default function NoteDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useColorScheme() ?? "light";
  const isDark = theme === "dark";
  const insets = useSafeAreaInsets();
  const styles = React.useMemo(() => createStyles(theme), [theme]);
  const keyboard = useAnimatedKeyboard();

  const [isKeyboardVisible, setIsKeyboardVisible] = React.useState(false);

  React.useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow",
      () => setIsKeyboardVisible(true),
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide",
      () => setIsKeyboardVisible(false),
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const animatedSpacerStyle = useAnimatedStyle(() => ({
    height: Math.max(0, keyboard.height.value - 20),
  }));

  const { notes, updateNote, deleteNote, togglePin } = useNotesStore();
  const note = React.useMemo(() => notes.find((n) => n.id === id), [id, notes]);

  const [title, setTitle] = React.useState(note?.title ?? "");
  const [content, setContent] = React.useState(note?.content ?? "");
  const contentInputRef = React.useRef<TextInput>(null);

  React.useEffect(() => {
    if (note) {
      setTitle(note.title);
      setContent(note.content);
    }
  }, [note?.id]);

  const handleTitleChange = React.useCallback(
    (text: string) => {
      setTitle(text);
      if (id) {
        updateNote(id, { title: text });
      }
    },
    [id, updateNote],
  );

  const handleContentChange = React.useCallback(
    (text: string) => {
      setContent(text);
      if (id) {
        updateNote(id, { content: text });
      }
    },
    [id, updateNote],
  );

  const insertSnippet = React.useCallback(
    (prefix: string, suffix: string = "") => {
      triggerImpactHaptic();
      const current = content;
      const needsLeadingNewline = current.length > 0 && !current.endsWith("\n");
      const nextContent = `${current}${needsLeadingNewline ? "\n" : ""}${prefix}${suffix}`;
      setContent(nextContent);
      if (id) {
        updateNote(id, { content: nextContent });
      }
      contentInputRef.current?.focus();
    },
    [content, id, updateNote],
  );

  const handleTogglePin = React.useCallback(() => {
    if (!id) return;
    triggerSelectionHaptic();
    togglePin(id);
  }, [id, togglePin]);

  const handleDelete = React.useCallback(() => {
    if (!id) return;
    Alert.alert(
      t("notes.deleteConfirmTitle"),
      t("notes.deleteConfirmBody"),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("common.delete"),
          style: "destructive",
          onPress: () => {
            deleteNote(id);
            triggerNotificationHaptic();
            router.back();
          },
        },
      ],
    );
  }, [deleteNote, id, router]);

  const isPinned = Boolean(note?.pinned);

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

  if (!note && id) {
    return (
      <View style={[styles.screen, styles.centered]}>
        <Stack.Screen options={{ title: "" }} />
        <Text style={styles.notFoundText}>Notiz nicht gefunden</Text>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backButtonText}>Zurück</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StreakAccentBackground isDark={isDark} />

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
              <View style={styles.headerActions}>
                {isKeyboardVisible && (
                  <Pressable
                    onPress={() => Keyboard.dismiss()}
                    hitSlop={8}
                    style={styles.doneButton}
                  >
                    <Text
                      style={[
                        styles.doneButtonText,
                        { color: Colors[theme].tint },
                      ]}
                    >
                      Fertig
                    </Text>
                  </Pressable>
                )}
                <HeaderIconButton
                  onPress={handleTogglePin}
                  accessibilityRole="button"
                  accessibilityLabel={isPinned ? "Lösen" : "Anpinnen"}
                >
                  <SFSymbol
                    name={isPinned ? "pin.fill" : "pin"}
                    fallback={
                      <MaterialIcons
                        name={isPinned ? "push-pin" : "outlined-flag"}
                        size={22}
                        color={
                          isPinned
                            ? "#FF9500"
                            : withAlpha(Colors[theme].text, 0.65)
                        }
                      />
                    }
                    size={20}
                    color={
                      isPinned
                        ? "#FF9500"
                        : withAlpha(Colors[theme].text, 0.65)
                    }
                  />
                </HeaderIconButton>
                <HeaderIconButton
                  onPress={handleDelete}
                  accessibilityRole="button"
                  accessibilityLabel={t("common.delete")}
                >
                  <MaterialIcons
                    name="delete-outline"
                    size={22}
                    color={withAlpha(Colors[theme].text, 0.65)}
                  />
                </HeaderIconButton>
              </View>
            ),
          } as any
        }
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: 8,
            paddingBottom: insets.bottom + 90,
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
      >
        {/* Timestamp Meta */}
        <View style={styles.metaRow}>
          <Text style={styles.dateLabel}>
            {formatDetailDate(note?.updatedAt ?? Date.now())}
          </Text>
        </View>

        {/* Liquid Glass Editor Surface */}
        <GlassSurface
          style={[styles.editorCard, { borderColor: cardBorder }]}
          glassEffectStyle="regular"
          tintColor={glassTint}
          fallbackBackgroundColor={glassFallback}
        >
          {/* Title Input */}
          <TextInput
            value={title}
            onChangeText={handleTitleChange}
            placeholder={t("notes.placeholder.title")}
            placeholderTextColor={withAlpha(Colors[theme].text, 0.35)}
            multiline
            scrollEnabled={false}
            style={[styles.titleInput, { color: Colors[theme].text }]}
          />

          <View style={[styles.divider, { backgroundColor: hairline }]} />

          {/* Body Content Input */}
          <TextInput
            ref={contentInputRef}
            value={content}
            onChangeText={handleContentChange}
            placeholder={t("notes.placeholder.body")}
            placeholderTextColor={withAlpha(Colors[theme].text, 0.35)}
            multiline
            scrollEnabled={false}
            textAlignVertical="top"
            style={[styles.contentInput, { color: Colors[theme].text }]}
          />
        </GlassSurface>

        <Animated.View style={animatedSpacerStyle} />
      </ScrollView>

      {/* Liquid Glass Styling & Formatting Toolbar */}
      <View
        style={[
          styles.toolbarWrap,
          { bottom: Math.max(12, insets.bottom + 4) },
        ]}
      >
        <GlassSurface
          style={[styles.toolbarSurface, { borderColor: cardBorder }]}
          glassEffectStyle="regular"
          tintColor={glassTint}
          fallbackBackgroundColor={glassFallback}
          isInteractive
        >
          {/* Checklist */}
          <Pressable
            onPress={() => insertSnippet("• [ ] ")}
            style={({ pressed }) => [
              styles.toolbarButton,
              pressed && styles.toolbarButtonPressed,
            ]}
            hitSlop={6}
          >
            <MaterialIcons
              name="check-box"
              size={20}
              color={withAlpha(Colors[theme].text, 0.75)}
            />
          </Pressable>

          {/* Large Heading */}
          <Pressable
            onPress={() => insertSnippet("# ")}
            style={({ pressed }) => [
              styles.toolbarButton,
              pressed && styles.toolbarButtonPressed,
            ]}
            hitSlop={6}
          >
            <Text style={[styles.toolbarTextIcon, { color: withAlpha(Colors[theme].text, 0.75) }]}>
              H1
            </Text>
          </Pressable>

          {/* Subheading */}
          <Pressable
            onPress={() => insertSnippet("## ")}
            style={({ pressed }) => [
              styles.toolbarButton,
              pressed && styles.toolbarButtonPressed,
            ]}
            hitSlop={6}
          >
            <Text style={[styles.toolbarTextIcon, { color: withAlpha(Colors[theme].text, 0.75) }]}>
              H2
            </Text>
          </Pressable>

          {/* Bullet List */}
          <Pressable
            onPress={() => insertSnippet("• ")}
            style={({ pressed }) => [
              styles.toolbarButton,
              pressed && styles.toolbarButtonPressed,
            ]}
            hitSlop={6}
          >
            <MaterialIcons
              name="format-list-bulleted"
              size={20}
              color={withAlpha(Colors[theme].text, 0.75)}
            />
          </Pressable>

          {/* Quote */}
          <Pressable
            onPress={() => insertSnippet("> ")}
            style={({ pressed }) => [
              styles.toolbarButton,
              pressed && styles.toolbarButtonPressed,
            ]}
            hitSlop={6}
          >
            <MaterialIcons
              name="format-quote"
              size={20}
              color={withAlpha(Colors[theme].text, 0.75)}
            />
          </Pressable>

          {/* Divider */}
          <Pressable
            onPress={() => insertSnippet("\n---\n")}
            style={({ pressed }) => [
              styles.toolbarButton,
              pressed && styles.toolbarButtonPressed,
            ]}
            hitSlop={6}
          >
            <MaterialIcons
              name="horizontal-rule"
              size={20}
              color={withAlpha(Colors[theme].text, 0.75)}
            />
          </Pressable>

          {/* Timestamp */}
          <Pressable
            onPress={() =>
              insertSnippet(
                `📅 ${new Date().toLocaleDateString(getIntlLocale(), { day: "2-digit", month: "short" })} ${new Date().toLocaleTimeString(getIntlLocale(), { hour: "2-digit", minute: "2-digit" })}: `,
              )
            }
            style={({ pressed }) => [
              styles.toolbarButton,
              pressed && styles.toolbarButtonPressed,
            ]}
            hitSlop={6}
          >
            <MaterialIcons
              name="schedule"
              size={19}
              color={withAlpha(Colors[theme].text, 0.75)}
            />
          </Pressable>
        </GlassSurface>
      </View>
    </View>
  );
}

const createStyles = (theme: keyof typeof Colors) => {
  const isDark = theme === "dark";
  const text = Colors[theme].text;

  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: "transparent",
    },
    centered: {
      alignItems: "center",
      justifyContent: "center",
      gap: 16,
    },
    headerActions: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    doneButton: {
      paddingHorizontal: 8,
      paddingVertical: 4,
    },
    doneButtonText: {
      fontSize: 16,
      fontWeight: "600",
    },
    scrollView: {
      flex: 1,
    },
    content: {
      paddingHorizontal: 16,
      gap: 12,
    },
    metaRow: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 4,
    },
    dateLabel: {
      fontSize: 12,
      fontWeight: "500",
      color: withAlpha(text, 0.45),
    },
    editorCard: {
      borderRadius: 20,
      borderWidth: StyleSheet.hairlineWidth,
      paddingHorizontal: 18,
      paddingVertical: 16,
      minHeight: 440,
      gap: 12,
    },
    titleInput: {
      fontSize: 22,
      fontWeight: "700",
      letterSpacing: -0.3,
      paddingVertical: 4,
      minHeight: 32,
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      marginVertical: 2,
    },
    contentInput: {
      fontSize: 16,
      lineHeight: 24,
      fontWeight: "400",
      minHeight: 340,
      paddingVertical: 4,
    },
    toolbarWrap: {
      position: "absolute",
      left: 16,
      right: 16,
      alignItems: "center",
    },
    toolbarSurface: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 24,
      borderWidth: StyleSheet.hairlineWidth,
      width: "100%",
      maxWidth: 400,
      ...Platform.select({
        ios: {
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: isDark ? 0.3 : 0.1,
          shadowRadius: 10,
        },
        android: {
          elevation: 4,
        },
      }),
    },
    toolbarButton: {
      padding: 6,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
      minWidth: 36,
      height: 36,
    },
    toolbarButtonPressed: {
      backgroundColor: withAlpha(text, 0.08),
    },
    toolbarTextIcon: {
      fontSize: 14,
      fontWeight: "700",
    },
    notFoundText: {
      fontSize: 17,
      fontWeight: "600",
      color: text,
    },
    backButton: {
      paddingHorizontal: 20,
      paddingVertical: 10,
      borderRadius: 14,
      backgroundColor: Colors[theme].tint,
    },
    backButtonText: {
      color: "#FFFFFF",
      fontSize: 15,
      fontWeight: "600",
    },
  });
};
