import { useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";

import { useNotesStore } from "@/context/notes-store";

export default function CreateNoteRedirectScreen() {
  const router = useRouter();
  const { createNote } = useNotesStore();
  const hasCreated = React.useRef(false);

  React.useEffect(() => {
    if (hasCreated.current) return;
    hasCreated.current = true;
    const note = createNote();
    router.replace(`/(tabs)/notes/${note.id}`);
  }, [createNote, router]);

  return <View style={{ flex: 1, backgroundColor: "transparent" }} />;
}
