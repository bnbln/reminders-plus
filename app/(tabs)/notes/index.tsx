import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { FloatingAddButton } from "@/components/ui/floating-add-button";
import { GlassSurface, withAlpha } from "@/components/ui/glass-surface";
import { SFSymbol } from "@/components/ui/sfsymbol";
import { StreakAccentBackground } from "@/components/ui/streak-accent-background";
import { Colors } from "@/constants/theme";
import { Note, useNotesStore } from "@/context/notes-store";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { formatDate, getIntlLocale, t } from "@/i18n";
import {
  triggerImpactHaptic,
  triggerNotificationHaptic,
  triggerSelectionHaptic,
} from "@/utils/haptics";
import { isIOS26OrNewer } from "@/utils/ios-version";

const isSameDay = (d1: Date, d2: Date) =>
  d1.getFullYear() === d2.getFullYear() &&
  d1.getMonth() === d2.getMonth() &&
  d1.getDate() === d2.getDate();

const formatNoteDate = (timestamp: number): string => {
  const noteDate = new Date(timestamp);
  const now = new Date();

  if (isSameDay(noteDate, now)) {
    return noteDate.toLocaleTimeString(getIntlLocale(), {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(noteDate, yesterday)) {
    return "Gestern";
  }

  return formatDate(timestamp, {
    day: "2-digit",
    month: "short",
  });
};

export default function NotesScreen() {
  const router = useRouter();
  const theme = useColorScheme() ?? "light";
  const isDark = theme === "dark";
  const showFloatingAddButton = Platform.OS === "ios" && !isIOS26OrNewer();
  const styles = React.useMemo(() => createStyles(theme), [theme]);
  const { notes, createNote, deleteNote, togglePin } = useNotesStore();

  const pinnedNotes = React.useMemo(
    () => notes.filter((n) => n.pinned),
    [notes],
  );
  const unpinnedNotes = React.useMemo(
    () => notes.filter((n) => !n.pinned),
    [notes],
  );

  const handleCreateNote = React.useCallback(() => {
    triggerImpactHaptic();
    const newNote = createNote();
    router.push(`/(tabs)/notes/${newNote.id}`);
  }, [createNote, router]);

  const handleNotePress = React.useCallback(
    (noteId: string) => {
      triggerSelectionHaptic();
      router.push(`/(tabs)/notes/${noteId}`);
    },
    [router],
  );

  const handleNoteLongPress = React.useCallback(
    (note: Note) => {
      triggerImpactHaptic();
      Alert.alert(
        note.title.trim() || "Notiz",
        note.content.slice(0, 80) || undefined,
        [
          {
            text: note.pinned ? "Lösen" : "Anpinnen",
            onPress: () => {
              togglePin(note.id);
              triggerSelectionHaptic();
            },
          },
          {
            text: t("common.delete"),
            style: "destructive",
            onPress: () => {
              deleteNote(note.id);
              triggerNotificationHaptic();
            },
          },
          { text: t("common.cancel"), style: "cancel" },
        ],
      );
    },
    [deleteNote, togglePin],
  );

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

  const totalCount = notes.length;
  const countText =
    totalCount === 1 ? "1 Notiz" : `${totalCount} Notizen`;

  return (
    <View style={styles.container}>
      <StreakAccentBackground isDark={isDark} />

      <ScrollView
        style={styles.scroll}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
        alwaysBounceVertical
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {notes.length === 0 ? (
          <GlassSurface
            style={[styles.emptyCard, { borderColor: cardBorder }]}
            glassEffectStyle="regular"
            tintColor={glassTint}
            fallbackBackgroundColor={glassFallback}
          >
            <View
              style={[
                styles.emptyIconCircle,
                {
                  backgroundColor: withAlpha(
                    Colors[theme].tint,
                    isDark ? 0.16 : 0.12,
                  ),
                },
              ]}
            >
              <SFSymbol
                name="note.text"
                fallback={
                  <MaterialIcons
                    name="edit-note"
                    size={36}
                    color={Colors[theme].tint}
                  />
                }
                size={34}
                color={Colors[theme].tint}
              />
            </View>
            <Text style={styles.emptyTitle}>{t("notes.emptyTitle")}</Text>
            <Text style={styles.emptySubtitle}>{t("notes.emptySubtitle")}</Text>
            <Pressable
              onPress={handleCreateNote}
              style={({ pressed }) => [
                styles.emptyCreateButton,
                { backgroundColor: Colors[theme].tint },
                pressed && { opacity: 0.8 },
              ]}
            >
              <MaterialIcons
                name="add"
                size={18}
                color="#FFFFFF"
                style={{ marginRight: 6 }}
              />
              <Text style={styles.emptyCreateButtonText}>
                {t("notes.newNote")}
              </Text>
            </Pressable>
          </GlassSurface>
        ) : (
          <View style={styles.notesContainer}>
            {/* Pinned Section */}
            {pinnedNotes.length > 0 && (
              <View style={styles.sectionWrap}>
                <View style={styles.sectionTitleRow}>
                  <Text style={styles.sectionHeaderLabel}>
                    {t("notes.pinned").toUpperCase()}
                  </Text>
                </View>
                <GlassSurface
                  style={[styles.groupedCard, { borderColor: cardBorder }]}
                  glassEffectStyle="regular"
                  tintColor={glassTint}
                  fallbackBackgroundColor={glassFallback}
                >
                  {pinnedNotes.map((note, index) => (
                    <React.Fragment key={note.id}>
                      {index > 0 && (
                        <View
                          style={[
                            styles.cardDivider,
                            { backgroundColor: hairline },
                          ]}
                        />
                      )}
                      <NoteCardRow
                        note={note}
                        theme={theme}
                        onPress={() => handleNotePress(note.id)}
                        onLongPress={() => handleNoteLongPress(note)}
                      />
                    </React.Fragment>
                  ))}
                </GlassSurface>
              </View>
            )}

            {/* Unpinned / All Section */}
            {unpinnedNotes.length > 0 && (
              <View style={styles.sectionWrap}>
                {pinnedNotes.length > 0 && (
                  <View style={styles.sectionTitleRow}>
                    <Text style={styles.sectionHeaderLabel}>
                      {t("notes.all").toUpperCase()}
                    </Text>
                  </View>
                )}
                <GlassSurface
                  style={[styles.groupedCard, { borderColor: cardBorder }]}
                  glassEffectStyle="regular"
                  tintColor={glassTint}
                  fallbackBackgroundColor={glassFallback}
                >
                  {unpinnedNotes.map((note, index) => (
                    <React.Fragment key={note.id}>
                      {index > 0 && (
                        <View
                          style={[
                            styles.cardDivider,
                            { backgroundColor: hairline },
                          ]}
                        />
                      )}
                      <NoteCardRow
                        note={note}
                        theme={theme}
                        onPress={() => handleNotePress(note.id)}
                        onLongPress={() => handleNoteLongPress(note)}
                      />
                    </React.Fragment>
                  ))}
                </GlassSurface>
              </View>
            )}

            {/* Bottom Note Count */}
            <View style={styles.footerWrap}>
              <Text style={styles.footerCount}>{countText}</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {showFloatingAddButton ? (
        <FloatingAddButton onPress={handleCreateNote} />
      ) : null}
    </View>
  );
}

function NoteCardRow({
  note,
  theme,
  onPress,
  onLongPress,
}: {
  note: Note;
  theme: keyof typeof Colors;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const isDark = theme === "dark";
  const displayTitle =
    note.title.trim() || note.content.split("\n")[0]?.trim() || "Neue Notiz";
  const snippet = note.title.trim()
    ? note.content.replace(/\n+/g, " ").trim()
    : note.content.split("\n").slice(1).join(" ").trim();

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={300}
      style={({ pressed }) => [
        stylesRow.row,
        pressed && {
          backgroundColor: isDark
            ? "rgba(255,255,255,0.06)"
            : "rgba(0,0,0,0.04)",
        },
      ]}
    >
      <View style={stylesRow.textStack}>
        <View style={stylesRow.titleRow}>
          <Text
            style={[stylesRow.title, { color: Colors[theme].text }]}
            numberOfLines={1}
          >
            {displayTitle}
          </Text>
          {note.pinned && (
            <View style={stylesRow.pinBadge}>
              <SFSymbol
                name="pin.fill"
                fallback={
                  <MaterialIcons
                    name="push-pin"
                    size={12}
                    color="#FF9500"
                  />
                }
                size={11}
                color="#FF9500"
              />
            </View>
          )}
        </View>

        <View style={stylesRow.metaLine}>
          <Text
            style={[
              stylesRow.dateText,
              { color: withAlpha(Colors[theme].text, 0.45) },
            ]}
          >
            {formatNoteDate(note.updatedAt)}
          </Text>
          <Text
            style={[
              stylesRow.snippetText,
              { color: withAlpha(Colors[theme].text, 0.55) },
            ]}
            numberOfLines={1}
          >
            {snippet || "Kein zusätzlicher Text"}
          </Text>
        </View>
      </View>

      <MaterialIcons
        name="chevron-right"
        size={18}
        color={withAlpha(Colors[theme].text, 0.28)}
        style={{ marginLeft: 6 }}
      />
    </Pressable>
  );
}

const stylesRow = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  textStack: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: -0.2,
    flex: 1,
  },
  pinBadge: {
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: "rgba(255, 149, 0, 0.12)",
  },
  metaLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dateText: {
    fontSize: 14,
    fontWeight: "500",
  },
  snippetText: {
    fontSize: 14,
    fontWeight: "400",
    flex: 1,
  },
});

const createStyles = (theme: keyof typeof Colors) => {
  const isDark = theme === "dark";
  const text = Colors[theme].text;

  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: "transparent",
    },
    scroll: {
      flex: 1,
    },
    content: {
      paddingHorizontal: 16,
      paddingTop: 8,
      paddingBottom: 184,
      gap: 16,
    },
    notesContainer: {
      gap: 20,
    },
    sectionWrap: {
      gap: 8,
    },
    sectionTitleRow: {
      paddingHorizontal: 4,
    },
    sectionHeaderLabel: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "700",
      letterSpacing: 0.8,
      textTransform: "uppercase",
      color: text,
      opacity: 0.48,
    },
    groupedCard: {
      borderRadius: 18,
      borderWidth: StyleSheet.hairlineWidth,
      overflow: "hidden",
    },
    cardDivider: {
      height: StyleSheet.hairlineWidth,
      marginLeft: 16,
    },
    footerWrap: {
      alignItems: "center",
      justifyContent: "center",
      paddingTop: 8,
      paddingBottom: 24,
    },
    footerCount: {
      fontSize: 12,
      fontWeight: "500",
      color: withAlpha(text, 0.45),
    },
    emptyCard: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 60,
      paddingHorizontal: 24,
      borderRadius: 24,
      borderWidth: StyleSheet.hairlineWidth,
      marginTop: 20,
      gap: 12,
    },
    emptyIconCircle: {
      width: 72,
      height: 72,
      borderRadius: 36,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 4,
    },
    emptyTitle: {
      fontSize: 20,
      fontWeight: "700",
      color: text,
    },
    emptySubtitle: {
      fontSize: 14,
      fontWeight: "400",
      color: withAlpha(text, 0.55),
      textAlign: "center",
      lineHeight: 20,
    },
    emptyCreateButton: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 10,
      paddingHorizontal: 20,
      paddingVertical: 11,
      borderRadius: 22,
    },
    emptyCreateButtonText: {
      color: "#FFFFFF",
      fontSize: 15,
      fontWeight: "600",
    },
  });
};
