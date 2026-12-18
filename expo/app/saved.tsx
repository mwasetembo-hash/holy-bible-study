import { Stack, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, openRef, Scripture } from "@/components/bible/Parts";
import { EmptyState, SegmentedControl } from "@/components/native";
import { useToast } from "@/components/ui/Toast";
import { parseVerseKey, type Ref } from "@/lib/bible";
import { type Annotation, useBible } from "@/lib/store";
import { useThemeColors } from "@/lib/theme";
import { useVerses } from "@/lib/use-scripture";

type Kind = "bookmark" | "highlight" | "note";
const names: Record<Kind, string> = { bookmark: "Bookmarks", highlight: "Highlights", note: "Notes" };

export default function SavedScreen() {
  const params = useLocalSearchParams<{ tab?: Kind }>();
  const { state, annotate } = useBible();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [kind, setKind] = useState<Kind>(params.tab && params.tab in names ? params.tab : "bookmark");

  const items = useMemo(
    () =>
      Object.entries(state.annotations)
        .filter(([, a]) => a[kind])
        .sort((a, b) => b[1].at - a[1].at)
        .map(([key, mark]) => ({ key, mark, at: parseVerseKey(key) })),
    [state.annotations, kind],
  );

  const remove = (key: string, mark: Annotation) => {
    const before = mark[kind];
    annotate([key], kind === "note" ? { note: "" } : { [kind]: false });
    toast.show({ message: `${names[kind].slice(0, -1)} removed`, action: { label: "Undo", onPress: () => annotate([key], { [kind]: before }) } });
  };

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Saved",
          headerShadowVisible: false,
          headerStyle: Platform.OS === "ios" ? undefined : { backgroundColor: c.background },
          headerTintColor: c.foreground,
        }}
      />
      <FlatList
        data={items}
        keyExtractor={(i) => i.key}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32, flexGrow: 1 }}
        ListHeaderComponent={
          <View className="px-margin pb-item pt-stack">
            <SegmentedControl options={(Object.keys(names) as Kind[]).map((k) => ({ label: names[k], value: k }))} value={kind} onChange={setKind} />
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            title={`No ${names[kind].toLowerCase()} yet`}
            description={`Tap a verse while reading and choose ${kind === "note" ? "Note" : kind === "highlight" ? "Highlight" : "Bookmark"}.`}
            action={{ label: "Open the Bible", onPress: () => openRef({ book: state.book, chapter: state.chapter }) }}
          />
        }
        renderItem={({ item }) => (
          <View className="mx-margin flex-row items-start border-b-hairline border-border py-item">
            <Pressable accessibilityRole="button" onPress={() => openRef(item.at)} className="flex-1 active:opacity-60">
              <SavedVerse at={item.at} />
              {kind === "note" && item.mark.note ? (
                <View className="mt-stack rounded-control bg-secondary p-item">
                  <Text className="text-[13px] font-semibold uppercase text-muted-foreground" style={{ letterSpacing: 0.6 }}>
                    Your note
                  </Text>
                  <Text className="mt-inline text-[17px] leading-[23px] text-foreground">{item.mark.note}</Text>
                </View>
              ) : null}
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Remove" onPress={() => remove(item.key, item.mark)} className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-60">
              <Icon name="trash" size={20} color={c.mutedForeground} />
            </Pressable>
          </View>
        )}
      />
    </View>
  );
}

function SavedVerse({ at }: { at: Required<Ref> }) {
  const { state } = useBible();
  const [text] = useVerses(state.version, [at]);
  return <Scripture text={text} at={at} version={state.version} size={18} />;
}
