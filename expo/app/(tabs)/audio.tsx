import { AdBanner } from "@/components/bible/AdBanner";
import { Pressable, ScrollView, Text, View } from "react-native";

import { Group, Icon, openRef, ScreenTitle, useTabInsets } from "@/components/bible/Parts";
import { SegmentedControl, Toggle } from "@/components/native";
import { useAudio } from "@/lib/audio";
import { bookByNumber, nextChapter, reference } from "@/lib/bible";
import { useBible } from "@/lib/store";
import { fonts, useThemeColors } from "@/lib/theme";

const RATES = ["0.75", "1", "1.25", "1.5"] as const;

export default function AudioScreen() {
  const { state, update } = useBible();
  const audio = useAudio();
  const c = useThemeColors();
  const pad = useTabInsets();
  const { book, chapter, index } = audio.position;
  const info = bookByNumber(book);
  const verse = audio.verses[index];
  const share = audio.verses.length ? (index + (audio.playing ? 1 : 0)) / audio.verses.length : 0;
  const rate = RATES.find((r) => Number(r) === state.audioRate) ?? "1";

  return (
    <View className="flex-1 bg-background">
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ paddingTop: pad.top, paddingBottom: pad.bottom }}>
      <ScreenTitle detail="Read aloud by your phone's own voice">Audio</ScreenTitle>

      <View className="mx-margin mt-stack rounded-hero bg-card p-margin">
        <Text className="text-[13px] font-semibold uppercase text-accent" style={{ letterSpacing: 0.8 }}>
          {audio.playing ? "Now reading" : "Ready to read"} · {state.version}
        </Text>
        <Text className="mt-inline text-foreground" style={{ fontFamily: fonts.serifBold, fontSize: 34, lineHeight: 42 }}>
          {info.name} {chapter}
        </Text>
        <View className="mt-inset" style={{ minHeight: 132 }}>
          {verse ? (
            <Text numberOfLines={5} className="text-foreground" style={{ fontFamily: fonts.serif, fontSize: 20, lineHeight: 29 }}>
              <Text className="text-[13px] font-bold text-accent">{verse.verse}  </Text>
              {verse.text}
            </Text>
          ) : (
            <View className="gap-item">
              <View className="h-[16px] rounded-control bg-muted" />
              <View className="h-[16px] w-4/5 rounded-control bg-muted" />
            </View>
          )}
        </View>

        <View accessibilityRole="progressbar" accessibilityLabel="Chapter progress" accessibilityValue={{ min: 0, max: 100, now: Math.round(share * 100) }} className="mt-inset h-[4px] overflow-hidden rounded-control bg-muted">
          <View className="h-[4px] bg-accent" style={{ width: `${Math.round(share * 100)}%` }} />
        </View>
        <View className="mt-stack flex-row justify-between">
          <Text className="text-[13px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
            Verse {verse?.verse ?? 1} of {audio.verses.length || info.verseCounts[chapter - 1]}
          </Text>
          <Text className="text-[13px] text-muted-foreground">
            Chapter {chapter} of {info.chapterCount}
          </Text>
        </View>

        <View className="mt-inset flex-row items-center justify-center gap-group">
          <Pressable accessibilityRole="button" accessibilityLabel="Previous chapter" disabled={!nextChapter(book, chapter, -1)} onPress={() => audio.skip(-1)} className="min-h-[56px] min-w-[56px] items-center justify-center rounded-full active:bg-secondary">
            <Icon name="backward.end.fill" size={30} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={audio.playing ? "Pause" : "Play"}
            disabled={!audio.available}
            onPress={() => (audio.playing ? audio.pause() : audio.play())}
            className="h-[76px] w-[76px] items-center justify-center rounded-full bg-primary active:opacity-80"
            style={{ opacity: audio.available ? 1 : 0.4 }}
          >
            <Icon name={audio.playing ? "pause.fill" : "play.fill"} size={38} color={c.primaryForeground} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Next chapter" disabled={!nextChapter(book, chapter, 1)} onPress={() => audio.skip(1)} className="min-h-[56px] min-w-[56px] items-center justify-center rounded-full active:bg-secondary">
            <Icon name="forward.end.fill" size={30} />
          </Pressable>
        </View>
        {audio.available ? null : (
          <Text className="mt-inset text-center text-[15px] leading-[21px] text-muted-foreground">
            Read-aloud isn&apos;t part of this installed version yet. It arrives with the next app update.
          </Text>
        )}
      </View>

      <Text className="mt-group px-margin pb-stack text-[13px] font-semibold uppercase text-muted-foreground" style={{ letterSpacing: 0.6 }}>
        Reading speed
      </Text>
      <View className="px-margin">
        <SegmentedControl options={RATES.map((r) => ({ label: `${r}×`, value: r }))} value={rate} onChange={(r) => audio.setRate(Number(r))} />
      </View>

      <Group className="mt-group px-inset py-stack">
        <Toggle label={`Play the whole book of ${info.name}`} detail="Carries on to the next chapter by itself" value={state.audioContinue} onChange={(v) => update({ audioContinue: v })} />
      </Group>

      <Pressable accessibilityRole="button" onPress={() => openRef({ book, chapter, verse: verse?.verse })} className="mx-margin mt-inset min-h-[48px] items-center justify-center rounded-control bg-secondary active:opacity-70">
        <Text className="text-[17px] font-medium text-foreground">Follow along in {reference(book, chapter)}</Text>
      </Pressable>
    </ScrollView>
      <AdBanner />
    </View>
  );
}
