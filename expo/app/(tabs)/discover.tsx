import { AdBanner } from "@/components/bible/AdBanner";
import { router } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, View } from "react-native";

import { Group, Icon, openRef, Row, ScreenTitle, Scripture, SectionTitle, useTabInsets } from "@/components/bible/Parts";
import { Input } from "@/components/ui/Input";
import { findBook, parseReference, reference, versions } from "@/lib/bible";
import { plans, promises, topics } from "@/lib/content";
import { keyboardScrollProps } from "@/lib/motion";
import { type Hit, searchScripture } from "@/lib/search";
import { useBible } from "@/lib/store";
import { useThemeColors } from "@/lib/theme";
import { useVerses } from "@/lib/use-scripture";
import { cn } from "@/lib/utils";

type Result = { status: "idle" } | { status: "searching" } | { status: "done"; hits: Hit[]; total: number };

export default function DiscoverScreen() {
  const { state } = useBible();
  const c = useThemeColors();
  const pad = useTabInsets();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<string | null>(null);
  const [result, setResult] = useState<Result>({ status: "idle" });
  const token = useRef({ cancelled: false });

  const q = query.trim();
  const ref = useMemo(() => parseReference(q), [q]);
  const book = useMemo(() => (ref ? null : findBook(q)), [q, ref]);
  const [refText] = useVerses(state.version, ref?.verse ? [{ book: ref.book, chapter: ref.chapter, verse: ref.verse }] : []);
  const activeTopic = topics.find((t) => t.name === topic);
  const topicTexts = useVerses(state.version, activeTopic?.refs ?? []);
  const promiseTexts = useVerses(state.version, promises);

  useEffect(() => {
    token.current.cancelled = true;
    if (q.length < 2) {
      setResult({ status: "idle" });
      return;
    }
    const mine = { cancelled: false };
    token.current = mine;
    setResult({ status: "searching" });
    const timer = setTimeout(() => {
      searchScripture(state.version, q, mine)
        .then((r) => r && !mine.cancelled && setResult({ status: "done", ...r }))
        .catch(() => !mine.cancelled && setResult({ status: "done", hits: [], total: 0 }));
    }, 350);
    return () => {
      mine.cancelled = true;
      clearTimeout(timer);
    };
  }, [q, state.version]);

  const hits: Hit[] =
    q.length >= 2
      ? result.status === "done"
        ? result.hits
        : []
      : activeTopic
        ? activeTopic.refs.map((r, i) => ({ ...r, text: topicTexts[i] ?? "", exact: true }))
        : [];

  const header = (
    <View>
      <ScreenTitle detail={`Searching the ${versions[state.version]}`}>Discover</ScreenTitle>
      <View className="mx-margin flex-row items-center gap-stack rounded-control bg-input pl-inset">
        <Icon name="magnifyingglass" size={20} color={c.mutedForeground} />
        <Input
          value={query}
          onChangeText={(t) => {
            setQuery(t);
            if (t) setTopic(null);
          }}
          placeholder="John 3:16, Psalm 23, faith…"
          placeholderTextColor={c.mutedForeground}
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Search the Bible"
          className="flex-1 bg-transparent px-0 text-[17px]"
        />
        {query ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setQuery("")} className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60">
            <Icon name="xmark.circle.fill" size={20} color={c.mutedForeground} />
          </Pressable>
        ) : null}
      </View>

      {q.length >= 2 ? (
        <View>
          {ref ? (
            <Pressable onPress={() => openRef(ref)} accessibilityRole="button" className="mx-margin mt-inset rounded-card bg-card p-inset active:opacity-80">
              <Text className="text-[13px] font-semibold uppercase text-muted-foreground" style={{ letterSpacing: 0.6 }}>
                Go to
              </Text>
              {ref.verse ? (
                <View className="mt-stack">
                  <Scripture text={refText} at={{ book: ref.book, chapter: ref.chapter, verse: ref.verse }} version={state.version} />
                </View>
              ) : (
                <Text className="mt-inline text-[22px] font-semibold text-foreground">{reference(ref.book, ref.chapter)}</Text>
              )}
            </Pressable>
          ) : null}
          {book ? (
            <Group className="mt-inset">
              <Row last serif title={book.name} detail={`${book.testament} · ${book.chapterCount} chapters`} leading={<Icon name="book" color={c.accent} />} onPress={() => openRef({ book: book.number, chapter: 1 })} />
            </Group>
          ) : null}
          <Text className="px-margin pb-stack pt-inset text-[13px] text-muted-foreground">
            {result.status === "done"
              ? result.total === 0
                ? ref || book
                  ? ""
                  : `No verse contains “${q}”. Check the spelling, or try one word.`
                : `${result.total.toLocaleString()} ${result.total === 1 ? "verse" : "verses"} contain “${q}”${result.total > result.hits.length ? ` · showing the first ${result.hits.length}` : ""}`
              : "Searching Genesis to Revelation…"}
          </Text>
          {result.status === "searching" ? (
            <View className="gap-inset px-margin pt-stack">
              {[0, 1, 2, 3].map((i) => (
                <View key={i} className="gap-stack">
                  <View className="h-[12px] w-1/3 rounded-control bg-muted" />
                  <View className="h-[14px] rounded-control bg-muted" />
                  <View className="h-[14px] w-4/5 rounded-control bg-muted" />
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : (
        <View>
          <SectionTitle>Topics</SectionTitle>
          <View className="flex-row flex-wrap gap-stack px-margin">
            {topics.map((t) => {
              const on = t.name === topic;
              return (
                <Pressable
                  key={t.name}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => setTopic(on ? null : t.name)}
                  className={cn("min-h-[44px] justify-center rounded-control px-inset active:opacity-70", on ? "bg-primary" : "bg-secondary")}
                >
                  <Text className={cn("text-[15px] font-medium", on ? "text-primary-foreground" : "text-foreground")}>{t.name}</Text>
                </Pressable>
              );
            })}
          </View>
          {activeTopic ? (
            <Pressable accessibilityRole="button" onPress={() => setQuery(activeTopic.name)} className="mx-margin mt-stack min-h-[44px] justify-center active:opacity-60">
              <Text className="text-[15px] font-semibold text-accent">Search every verse with “{activeTopic.name.toLowerCase()}”</Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </View>
  );

  const footer =
    q.length < 2 && !activeTopic ? (
      <View>
        <SectionTitle>Reading plans</SectionTitle>
        <Group>
          {plans.map((p, i) => {
            const progress = state.plans[p.id];
            return (
              <Row
                key={p.id}
                last={i === plans.length - 1}
                title={p.title}
                detail={progress ? `${Math.round((progress.done.length / p.days) * 100)}% complete · ${progress.done.length} of ${p.days} days` : `${p.days} days`}
                onPress={() => router.push({ pathname: "/plan/[id]", params: { id: p.id } })}
              />
            );
          })}
        </Group>
        <SectionTitle>Biblical promises</SectionTitle>
        <View className="mx-margin gap-item">
          {promises.map((r, i) => (
            <Pressable key={`${r.book}:${r.chapter}:${r.verse}`} accessibilityRole="button" onPress={() => openRef(r)} className="rounded-card bg-card p-inset active:opacity-80">
              <Scripture text={promiseTexts[i]} at={r} version={state.version} size={18} />
            </Pressable>
          ))}
        </View>
      </View>
    ) : undefined;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        data={hits}
        keyExtractor={(h) => `${h.book}:${h.chapter}:${h.verse}`}
        {...keyboardScrollProps}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: pad.top, paddingBottom: pad.bottom }}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        renderItem={({ item }) => (
          <Pressable accessibilityRole="button" onPress={() => openRef(item)} className="mx-margin border-b-hairline border-border py-item active:opacity-60">
            <Scripture text={activeTopic && q.length < 2 && !item.text ? undefined : item.text} at={item} version={state.version} size={18} />
          </Pressable>
        )}
      />
      <AdBanner />
    </KeyboardAvoidingView>
  );
}
