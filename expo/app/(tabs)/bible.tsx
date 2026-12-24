import { AdBanner } from "@/components/bible/AdBanner";
import { useMemo, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";

import { Icon, openRef, ScreenTitle, useTabInsets } from "@/components/bible/Parts";
import { SegmentedControl } from "@/components/native";
import { type BibleBook, books, chapterKey, TOTAL_CHAPTERS } from "@/lib/bible";
import { useBible } from "@/lib/store";
import { fonts, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

type Testament = "Old Testament" | "New Testament";

export default function BibleScreen() {
  const { state } = useBible();
  const c = useThemeColors();
  const pad = useTabInsets();
  const [testament, setTestament] = useState<Testament>(state.book >= 40 ? "New Testament" : "Old Testament");
  const [open, setOpen] = useState<number | null>(null);
  const list = useMemo(() => books.filter((b) => b.testament === testament), [testament]);
  const done = useMemo(() => new Set(state.completed), [state.completed]);

  const renderItem = ({ item }: { item: BibleBook }) => {
    const expanded = open === item.number;
    const read = Array.from({ length: item.chapterCount }, (_, i) => done.has(chapterKey(item.number, i + 1))).filter(Boolean).length;
    return (
      <View className="mx-margin">
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          accessibilityLabel={`${item.name}, ${item.chapterCount} ${item.chapterCount === 1 ? "chapter" : "chapters"}`}
          onPress={() => setOpen(expanded ? null : item.number)}
          className="min-h-[56px] flex-row items-center gap-item border-b-hairline border-border active:opacity-60"
        >
          <Text className="w-[30px] text-[13px] text-accent" style={{ fontVariant: ["tabular-nums"] }}>
            {item.number}
          </Text>
          <Text className="flex-1 text-foreground" style={{ fontFamily: fonts.serifMedium, fontSize: 21, lineHeight: 26 }}>
            {item.name}
          </Text>
          <Text className="text-[13px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
            {read > 0 ? `${read}/${item.chapterCount}` : `${item.chapterCount} ch`}
          </Text>
          <Icon name={expanded ? "chevron.up" : "chevron.down"} size={18} color={c.mutedForeground} />
        </Pressable>
        {expanded ? (
          <View className="flex-row flex-wrap gap-stack py-item">
            {Array.from({ length: item.chapterCount }, (_, i) => i + 1).map((chapter) => {
              const isRead = done.has(chapterKey(item.number, chapter));
              const here = state.book === item.number && state.chapter === chapter;
              return (
                <Pressable
                  key={chapter}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.name} chapter ${chapter}${isRead ? ", read" : ""}`}
                  onPress={() => openRef({ book: item.number, chapter })}
                  className={cn(
                    "min-h-[48px] min-w-[48px] items-center justify-center rounded-control active:opacity-60",
                    here ? "bg-primary" : isRead ? "bg-accent/20" : "bg-secondary",
                  )}
                >
                  <Text
                    className={cn("text-[17px] font-medium", here ? "text-primary-foreground" : "text-foreground")}
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
                    {chapter}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View className="flex-1 bg-background">
    <FlatList
      className="flex-1 bg-background"
      data={list}
      extraData={[open, state.completed.length, state.book, state.chapter]}
      keyExtractor={(b) => String(b.number)}
      renderItem={renderItem}
      contentContainerStyle={{ paddingTop: pad.top, paddingBottom: pad.bottom }}
      ListHeaderComponent={
        <View>
          <ScreenTitle detail={`66 books · ${TOTAL_CHAPTERS.toLocaleString()} chapters · ${state.completed.length} read`}>Bible</ScreenTitle>
          <View className="px-margin pb-item">
            <SegmentedControl
              options={[
                { label: "Old Testament · 39", value: "Old Testament" },
                { label: "New Testament · 27", value: "New Testament" },
              ]}
              value={testament}
              onChange={(v) => {
                setTestament(v);
                setOpen(null);
              }}
            />
          </View>
        </View>
      }
    />
      <AdBanner />
    </View>
  );
}
