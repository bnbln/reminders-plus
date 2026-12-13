import AsyncStorage from "@react-native-async-storage/async-storage";
import React from "react";

export type Note = {
  id: string;
  title: string;
  content: string;
  pinned?: boolean;
  color?: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
};

type NotesContextValue = {
  notes: Note[];
  createNote: (initial?: Partial<Note>) => Note;
  updateNote: (id: string, patch: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  togglePin: (id: string) => void;
  getNote: (id: string) => Note | undefined;
  hasHydrated: boolean;
};

const STORAGE_KEY = "reminders.notes.v1";

const createNoteId = () => `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const INITIAL_SEED_NOTES: Note[] = [
  {
    id: "note-welcome",
    title: "Willkommen bei Notizen 📝",
    content:
      "Halte deine Gedanken, Entwürfe und Notizen schnell und übersichtlich fest.\n\n• Automatische Speicherung beim Tippen\n• Wichtige Notizen oben anpinnen\n• Schnelle Suche & filterbare Ansicht",
    pinned: true,
    createdAt: Date.now() - 3600000,
    updatedAt: Date.now() - 3600000,
  },
];

const NotesContext = React.createContext<NotesContextValue | null>(null);

export function NotesProvider({ children }: { children: React.ReactNode }) {
  const [allNotes, setAllNotes] = React.useState<Note[]>([]);
  const [hasHydrated, setHasHydrated] = React.useState(false);
  const isHydratedRef = React.useRef(false);

  // Hydrate on mount
  React.useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (!isMounted) return;
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setAllNotes(parsed);
            isHydratedRef.current = true;
            setHasHydrated(true);
            return;
          }
        }
        // First launch: seed initial notes
        setAllNotes(INITIAL_SEED_NOTES);
        void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SEED_NOTES));
      } catch (error) {
        if (__DEV__) console.warn("[NotesStore] Hydration error:", error);
        setAllNotes(INITIAL_SEED_NOTES);
      } finally {
        isHydratedRef.current = true;
        if (isMounted) setHasHydrated(true);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, []);

  // Persist changes
  const persistNotes = React.useCallback(async (nextNotes: Note[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextNotes));
    } catch (error) {
      if (__DEV__) console.warn("[NotesStore] Persistence error:", error);
    }
  }, []);

  const createNote = React.useCallback(
    (initial?: Partial<Note>): Note => {
      const now = Date.now();
      const newNote: Note = {
        id: createNoteId(),
        title: initial?.title ?? "",
        content: initial?.content ?? "",
        pinned: initial?.pinned ?? false,
        color: initial?.color,
        createdAt: now,
        updatedAt: now,
      };

      setAllNotes((prev) => {
        const next = [newNote, ...prev];
        void persistNotes(next);
        return next;
      });

      return newNote;
    },
    [persistNotes],
  );

  const updateNote = React.useCallback(
    (id: string, patch: Partial<Note>) => {
      setAllNotes((prev) => {
        const next = prev.map((item) =>
          item.id === id
            ? {
                ...item,
                ...patch,
                updatedAt: Date.now(),
              }
            : item,
        );
        void persistNotes(next);
        return next;
      });
    },
    [persistNotes],
  );

  const deleteNote = React.useCallback(
    (id: string) => {
      setAllNotes((prev) => {
        const next = prev.map((item) =>
          item.id === id ? { ...item, deletedAt: Date.now() } : item,
        );
        void persistNotes(next);
        return next;
      });
    },
    [persistNotes],
  );

  const togglePin = React.useCallback(
    (id: string) => {
      setAllNotes((prev) => {
        const next = prev.map((item) =>
          item.id === id ? { ...item, pinned: !item.pinned, updatedAt: Date.now() } : item,
        );
        void persistNotes(next);
        return next;
      });
    },
    [persistNotes],
  );

  const getNote = React.useCallback(
    (id: string) => {
      return allNotes.find((n) => n.id === id && !n.deletedAt);
    },
    [allNotes],
  );

  const notes = React.useMemo(() => {
    return allNotes
      .filter((n) => !n.deletedAt)
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) {
          return a.pinned ? -1 : 1;
        }
        return b.updatedAt - a.updatedAt;
      });
  }, [allNotes]);

  const value = React.useMemo<NotesContextValue>(
    () => ({
      notes,
      createNote,
      updateNote,
      deleteNote,
      togglePin,
      getNote,
      hasHydrated,
    }),
    [notes, createNote, updateNote, deleteNote, togglePin, getNote, hasHydrated],
  );

  return <NotesContext.Provider value={value}>{children}</NotesContext.Provider>;
}

export function useNotesStore(): NotesContextValue {
  const ctx = React.useContext(NotesContext);
  if (!ctx) {
    throw new Error("useNotesStore must be used within a NotesProvider");
  }
  return ctx;
}
