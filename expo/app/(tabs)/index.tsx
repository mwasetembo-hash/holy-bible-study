import { AdBanner } from "@/components/bible/AdBanner";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { FlatList, Pressable, ScrollView, Share, Text, View } from "react-native";

import { Group, Icon, openRef, Row, Scripture, SectionTitle, useTabInsets } from "@/components/bible/Parts";
import { bookByNumber, parseVerseKey, reference } from "@/lib/bible";
import { dailyVerses, dayOfYear, eveningPrayers, morningPrayers, pick, planDay, plans, popular, reflections } from "@/lib/content";
import { useBible } from "@/lib/store";
import { fonts, useThemeColors } from "@/lib/theme";
import { useVerses } from "@/lib/use-scripture";

const DAY = 86400000;

export default function HomeScreen() {
  const { state } = useBible();
  const c = useThemeColors();
  const pad = useTabInsets();
  const focused = useIsFocused();
  const now = new Date();
  const day = dayOfYear(now);
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const today = pick(dailyVerses, day);
  const [todayText] = useVerses(state.version, [today]);
  const popularTexts = useVerses(state.version, popular);

  const book = bookByNumber(state.book);
  const readInBook = state.completed.filter((k) => k.startsWith(`${state.book}:`)).length;

  const activePlan = plans.find((p) => state.plans[p.id]);
  const progress = activePlan ? state.plans[activePlan.id] : undefined;
  const planDayNumber = activePlan && progress ? Math.min(activePlan.days, Math.floor((now.getTime() - progress.startedAt) / DAY) + 1) : 1;
  const reading = activePlan ? planDay(activePlan, planDayNumber) : [];
  const first = reading[0];
  const last = reading[reading.length - 1];
  const readingLabel =
    first && last
      ? first.book === last.book && first.chapter !== last.chapter
        ? `${reference(first.book, first.chapter)}–${last.chapter}`
        : first.book !== last.book
          ? `${reference(first.book, first.chapter)} – ${reference(last.book, last.chapter)}`
          : reference(first.book, first.chapter)
      : "";

  const bookmarks = Object.entries(state.annotations)
    .filter(([, a]) => a.bookmark)
    .sort((a, b) => b[1].at - a[1].at)
    .slice(0, 3)
    .map(([key]) => parseVerseKey(key));
  const bookmarkTexts = useVerses(state.version, bookmarks);
  const morning = hour < 15;

  return (
    <View className="flex-1 bg-background">
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ paddingBottom: pad.bottom }}>
      {focused ? <StatusBar style="light" /> : null}
      <View style={{ minHeight: 470 }}>
        <Image source={require("../../assets/home-hero.jpg")} contentFit="cover" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
        <LinearGradient
          colors={["rgba(9,18,38,0.72)", "rgba(9,18,38,0.5)", "rgba(9,18,38,0.15)"]}
          style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
        />
        <View style={{ paddingTop: pad.top + 16 }} className="px-margin pb-group">
          <Text className="text-[15px] text-white/80">{greeting}</Text>
          <Text className="mt-pause text-[13px] font-semibold uppercase text-[#e0bc6a]" style={{ letterSpacing: 1.2 }}>
            Verse of the day
          </Text>
          {todayText === undefined ? (
            <View className="mt-item gap-item">
              <View className="h-[20px] rounded-control bg-white/15" />
              <View className="h-[20px] w-4/5 rounded-control bg-white/15" />
            </View>
          ) : (
            <Text className="mt-item text-white" style={{ fontFamily: fonts.serifMedium, fontSize: 28, lineHeight: 36 }}>
              {todayText}
            </Text>
          )}
          <View className="mt-inset h-[2px] w-[44px] bg-[#e0bc6a]" />
          <Text className="mt-item text-[15px] font-semibold text-white">
            {reference(today.book, today.chapter, today.verse)} · {state.version}
          </Text>
          <View className="mt-inset flex-row gap-item">
            <Pressable
              accessibilityRole="button"
              onPress={() => openRef(today)}
              className="min-h-[44px] justify-center rounded-control bg-[#e0bc6a] px-inset active:opacity-80"
            >
              <Text className="text-[15px] font-semibold text-[#091226]">Read the chapter</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={!todayText}
              onPress={() =>
                Share.share({ message: `“${todayText}”\n${reference(today.book, today.chapter, today.verse)} (${state.version})` }).catch(() => {})
              }
              className="min-h-[44px] justify-center rounded-control bg-white/15 px-inset active:opacity-70"
            >
              <Text className="text-[15px] font-semibold text-white">Share</Text>
            </Pressable>
          </View>
        </View>
      </View>

      <Pressable
        accessibilityRole="search"
        accessibilityLabel="Search the Bible"
        onPress={() => router.navigate("/discover")}
        className="mx-margin mt-margin min-h-[48px] flex-row items-center gap-item rounded-control bg-input px-inset active:opacity-70"
      >
        <Icon name="magnifyingglass" size={20} color={c.mutedForeground} />
        <Text className="flex-1 text-[17px] text-muted-foreground">Search a verse, word or topic</Text>
      </Pressable>

      <SectionTitle>Continue reading</SectionTitle>
      <Group>
        <Row
          serif
          last
          title={reference(state.book, state.chapter)}
          detail={`${readInBook} of ${book.chapterCount} chapters of ${book.name} read`}
          leading={<Icon name="book.fill" color={c.accent} />}
          onPress={() => openRef({ book: state.book, chapter: state.chapter, verse: state.verse > 1 ? state.verse : undefined })}
        />
      </Group>

      <SectionTitle action={{ label: "All plans", onPress: () => router.navigate("/discover") }}>Daily reading plan</SectionTitle>
      <Group>
        {activePlan && progress && first ? (
          <Row
            last
            title={`Day ${planDayNumber}: ${readingLabel}`}
            detail={`${activePlan.title} · ${Math.round((progress.done.length / activePlan.days) * 100)}% complete`}
            leading={<Icon name={progress.done.includes(planDayNumber) ? "checkmark.circle.fill" : "calendar"} color={c.accent} />}
            onPress={() => router.push({ pathname: "/plan/[id]", params: { id: activePlan.id } })}
          />
        ) : (
          <Row
            last
            title="Complete Bible in 365 Days"
            detail="Three or four chapters a day, Genesis to Revelation"
            leading={<Icon name="calendar" color={c.accent} />}
            onPress={() => router.push({ pathname: "/plan/[id]", params: { id: "bible-365" } })}
          />
        )}
      </Group>

      <SectionTitle>Today&apos;s devotional</SectionTitle>
      <View className="mx-margin rounded-card bg-card p-inset">
        <Text className="text-[13px] font-semibold uppercase text-muted-foreground" style={{ letterSpacing: 0.6 }}>
          Reflection · commentary, not scripture
        </Text>
        <Text className="mt-stack text-[17px] leading-[24px] text-foreground">{pick(reflections, day)}</Text>
        <View className="my-inset h-hairline bg-border" />
        <Text className="text-[13px] font-semibold uppercase text-muted-foreground" style={{ letterSpacing: 0.6 }}>
          {morning ? "Morning prayer" : "Evening prayer"}
        </Text>
        <Text className="mt-stack text-foreground" style={{ fontFamily: fonts.serifItalic, fontSize: 19, lineHeight: 27 }}>
          {pick(morning ? morningPrayers : eveningPrayers, day)}
        </Text>
      </View>

      <SectionTitle>Popular scriptures</SectionTitle>
      <FlatList
        horizontal
        data={popular}
        keyExtractor={(r) => `${r.book}:${r.chapter}:${r.verse}`}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
        renderItem={({ item, index }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={reference(item.book, item.chapter, item.verse)}
            onPress={() => openRef(item)}
            className="w-[270px] justify-between rounded-card bg-card p-inset active:opacity-80"
            style={{ minHeight: 190 }}
          >
            <Scripture text={popularTexts[index]} at={item} version={state.version} lines={6} />
          </Pressable>
        )}
      />

      {state.recent.length > 0 ? (
        <>
          <SectionTitle>Recently read</SectionTitle>
          <Group>
            {state.recent.slice(0, 4).map((r, i, list) => (
              <Row
                key={`${r.book}:${r.chapter}`}
                serif
                last={i === list.length - 1}
                title={reference(r.book, r.chapter)}
                detail={new Date(r.at).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" })}
                onPress={() => openRef(r)}
              />
            ))}
          </Group>
        </>
      ) : null}

      <SectionTitle action={bookmarks.length ? { label: "See all", onPress: () => router.push("/saved") } : undefined}>Saved bookmarks</SectionTitle>
      {bookmarks.length ? (
        <View className="mx-margin gap-item">
          {bookmarks.map((b, i) => (
            <Pressable key={`${b.book}:${b.chapter}:${b.verse}`} onPress={() => openRef(b)} className="rounded-card bg-card p-inset active:opacity-80">
              <Scripture text={bookmarkTexts[i]} at={b} version={state.version} lines={3} size={17} />
            </Pressable>
          ))}
        </View>
      ) : (
        <Text className="px-margin text-[15px] leading-[21px] text-muted-foreground">
          Tap any verse while reading and choose Bookmark. Your saved verses will wait here.
        </Text>
      )}
    </ScrollView>
      <AdBanner />
    </View>
  );
}
