import { Stack, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  Share,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/bible/Parts";
import { HeaderActions } from "@/components/native";
import { useToast } from "@/components/ui/Toast";
import { type BibleVerse, bookByNumber, nextChapter, reference, verseKey, versionList, versions, type Version } from "@/lib/bible";
import { useAudio } from "@/lib/audio";
import { loadBook } from "@/lib/bible-load";
import { tick } from "@/lib/haptics";
import { copyText } from "@/lib/native";
import { useBible } from "@/lib/store";
import { fonts, pages, type PageTheme, useAppColorScheme } from "@/lib/theme";
import { useChapter } from "@/lib/use-scripture";

const SIZES = [16, 18, 20, 22, 25, 28, 32];

export default function ReadScreen() {
  const params = useLocalSearchParams<{ book?: string; chapter?: string; verse?: string }>();
  const { state, update, annotate, visit, complete } = useBible();
  const scheme = useAppColorScheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const audio = useAudio();

  const [place, setPlace] = useState(() => ({
    book: Number(params.book) || state.book,
    chapter: Number(params.chapter) || state.chapter,
    focus: Number(params.verse) || 0,
  }));
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [full, setFull] = useState(false);
  const [progress, setProgress] = useState(0);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [compare, setCompare] = useState<{ version: Version; verses: BibleVerse[] }[] | null>(null);
  const list = useRef<FlatList<BibleVerse>>(null);

  const { book, chapter } = place;
  const info = bookByNumber(book);
  const data = useChapter(state.version, book, chapter, attempt);
  const theme: PageTheme = state.page === "auto" ? scheme : state.page;
  const page = pages[theme];
  const size = state.fontSize;
  const line = Math.round(size * 1.6);

  useEffect(() => {
    visit(book, chapter);
    setSelected([]);
    setProgress(0);
  }, [book, chapter, visit]);

  // Arriving at a verse (from search, a bookmark, the verse of the day) brings it into view.
  useEffect(() => {
    if (data.status !== "ready" || !place.focus || state.layout !== "verses") return;
    const index = data.verses.findIndex((v) => v.verse === place.focus);
    if (index <= 0) return;
    const timer = setTimeout(() => list.current?.scrollToIndex({ index, viewPosition: 0.2, animated: false }), 250);
    return () => clearTimeout(timer);
  }, [data, place.focus, state.layout]);

  const go = useCallback(
    (direction: 1 | -1) => {
      const next = nextChapter(book, chapter, direction);
      if (!next) return;
      if (direction === 1) complete(book, chapter);
      setPlace({ ...next, focus: 0 });
      list.current?.scrollToOffset({ offset: 0, animated: false });
    },
    [book, chapter, complete],
  );

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    const room = contentSize.height - layoutMeasurement.height;
    const share = room <= 0 ? 1 : Math.min(1, Math.max(0, contentOffset.y / room));
    if (Math.abs(share - progress) > 0.02 || share === 1) setProgress(share);
    if (share > 0.98) complete(book, chapter);
  };

  const toggle = (verse: number) => {
    tick();
    setSelected((s) => (s.includes(verse) ? s.filter((v) => v !== verse) : [...s, verse].sort((a, b) => a - b)));
  };

  const verses = data.status === "ready" ? data.verses : [];
  const chosen = verses.filter((v) => selected.includes(v.verse));
  const keys = chosen.map((v) => verseKey(book, chapter, v.verse));
  const firstNote = keys[0] ? state.annotations[keys[0]] : undefined;
  const allMarked = keys.length > 0 && keys.every((k) => state.annotations[k]?.highlight);
  const allSaved = keys.length > 0 && keys.every((k) => state.annotations[k]?.bookmark);
  const range =
    chosen.length === 0
      ? ""
      : chosen.length === 1 || chosen[chosen.length - 1]!.verse - chosen[0]!.verse === chosen.length - 1
        ? reference(book, chapter, chosen[0]!.verse, chosen[chosen.length - 1]!.verse)
        : `${reference(book, chapter)}:${chosen.map((v) => v.verse).join(",")}`;
  const quote = `${chosen.map((v) => `${chosen.length > 1 ? `${v.verse} ` : ""}${v.text}`).join(" ")}\n${range} (${state.version})`;

  const openCompare = async () => {
    const sets = await Promise.all(
      versionList.map(async (version) => {
        const b = await loadBook(version, book);
        return { version, verses: (b.chapters[chapter - 1] ?? []).filter((v) => selected.includes(v.verse)) };
      }),
    ).catch(() => null);
    if (sets) setCompare(sets);
  };

  const actions = [
    { icon: "highlighter" as const, android: "border_color" as const, label: allMarked ? "Clear" : "Highlight", run: () => annotate(keys, { highlight: !allMarked }) },
    {
      icon: (allSaved ? "bookmark.fill" : "bookmark") as "bookmark",
      android: undefined,
      label: allSaved ? "Saved" : "Bookmark",
      run: () => {
        annotate(keys, { bookmark: !allSaved });
        toast.show({ message: allSaved ? "Bookmark removed" : "Bookmarked", symbol: "bookmark.fill" });
      },
    },
    {
      icon: "note.text" as const,
      android: undefined,
      label: "Note",
      run: () => {
        setNoteText(firstNote?.note ?? "");
        setNoteOpen(true);
      },
    },
    {
      icon: "doc.on.doc" as const,
      android: undefined,
      label: "Copy",
      run: async () => {
        const ok = await copyText(quote);
        toast.show({ message: ok ? "Copied" : "Copying isn't available on this phone yet", symbol: "doc.on.doc" });
        if (ok) setSelected([]);
      },
    },
    { icon: "square.and.arrow.up" as const, android: undefined, label: "Share", run: () => Share.share({ message: quote }).catch(() => {}) },
    { icon: "rectangle.split.2x1" as const, android: "compare_arrows" as const, label: "Compare", run: openCompare },
  ];

  const verseStyle = (v: BibleVerse) => {
    const mark = state.annotations[verseKey(book, chapter, v.verse)];
    const isSelected = selected.includes(v.verse);
    return {
      backgroundColor: isSelected ? page.select : mark?.highlight ? page.mark : v.verse === place.focus ? page.line : undefined,
      mark,
    };
  };

  const number = (n: number) => (
    <Text style={{ fontFamily: undefined, fontSize: Math.round(size * 0.62), fontWeight: "700", color: page.gold }}>{n}&nbsp;&nbsp;</Text>
  );
  const body = (v: BibleVerse) =>
    v.text ? v.text : <Text style={{ fontFamily: fonts.serifItalic, color: page.quiet }}>{v.translationNote ?? `Not included in the ${state.version} text.`}</Text>;

  const renderVerse = ({ item }: { item: BibleVerse }) => {
    const s = verseStyle(item);
    return (
      <Pressable
        onPress={() => toggle(item.verse)}
        accessibilityLabel={`Verse ${item.verse}. ${item.text}`}
        accessibilityState={{ selected: selected.includes(item.verse) }}
        style={{ flexDirection: "row", paddingHorizontal: 20, paddingVertical: 7, backgroundColor: s.backgroundColor, minHeight: 44 }}
      >
        <Text style={{ flex: 1, fontFamily: fonts.serif, fontSize: size, lineHeight: line, color: page.ink }}>
          {number(item.verse)}
          {body(item)}
        </Text>
        <View style={{ width: 18, alignItems: "flex-end", gap: 4, paddingTop: 6 }}>
          {s.mark?.bookmark ? <Icon name="bookmark.fill" size={14} color={page.gold} /> : null}
          {s.mark?.note ? <Icon name="note.text" size={14} color={page.gold} /> : null}
        </View>
      </Pressable>
    );
  };

  const paragraph = (
    <Text style={{ paddingHorizontal: 20, fontFamily: fonts.serif, fontSize: size, lineHeight: line, color: page.ink }}>
      {verses.map((v) => (
        <Text key={v.verse} onPress={() => toggle(v.verse)} style={{ backgroundColor: verseStyle(v).backgroundColor }}>
          {number(v.verse)}
          {body(v)}{" "}
        </Text>
      ))}
    </Text>
  );

  const previous = nextChapter(book, chapter, -1);
  const following = nextChapter(book, chapter, 1);
  const read = state.completed.includes(`${book}:${chapter}`);
  const barHeight = 118;

  const header = (
    <View style={{ paddingHorizontal: 20, paddingTop: full ? insets.top + 12 : 12, paddingBottom: 12 }}>
      <Text style={{ fontSize: 13, fontWeight: "600", letterSpacing: 0.8, textTransform: "uppercase", color: page.gold }}>
        {versions[state.version]}
      </Text>
      <Text accessibilityRole="header" style={{ fontFamily: fonts.serifBold, fontSize: 34, lineHeight: 42, color: page.ink }}>
        {info.name} {chapter}
      </Text>
      <Text style={{ fontSize: 13, color: page.quiet }}>
        Chapter {chapter} of {info.chapterCount} · {info.testament}
      </Text>
    </View>
  );

  const footer =
    data.status === "ready" ? (
      <View style={{ paddingHorizontal: 20, paddingTop: 32 }}>
        <View style={{ height: 2, width: 44, backgroundColor: page.gold }} />
        <Text style={{ marginTop: 12, fontSize: 15, color: page.quiet }}>
          {read ? `${info.name} ${chapter} read.` : `End of ${info.name} ${chapter}.`}
          {following ? "" : " This is the last chapter of the Bible."}
        </Text>
        <View style={{ flexDirection: "row", gap: 12, marginTop: 16 }}>
          {previous ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Previous chapter, ${reference(previous.book, previous.chapter)}`}
              onPress={() => go(-1)}
              className="active:opacity-60"
              style={{ flex: 1, minHeight: 52, borderRadius: 12, backgroundColor: page.line, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 }}
            >
              <Text style={{ fontSize: 13, color: page.quiet }}>Previous</Text>
              <Text numberOfLines={1} style={{ fontFamily: fonts.serifMedium, fontSize: 17, color: page.ink }}>
                {reference(previous.book, previous.chapter)}
              </Text>
            </Pressable>
          ) : null}
          {following ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Next chapter, ${reference(following.book, following.chapter)}`}
              onPress={() => go(1)}
              className="active:opacity-80"
              style={{ flex: 1, minHeight: 52, borderRadius: 12, backgroundColor: page.gold, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 }}
            >
              <Text style={{ fontSize: 13, color: page.ground }}>Next</Text>
              <Text numberOfLines={1} style={{ fontFamily: fonts.serifMedium, fontSize: 17, color: page.ground }}>
                {reference(following.book, following.chapter)}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    ) : undefined;

  const step = (by: 1 | -1) => {
    const i = SIZES.indexOf(size);
    const next = SIZES[Math.min(SIZES.length - 1, Math.max(0, (i < 0 ? 2 : i) + by))];
    if (next) update({ fontSize: next });
  };

  return (
    <View style={{ flex: 1, backgroundColor: page.ground }}>
      <StatusBar style={theme === "dark" ? "light" : "dark"} hidden={full} />
      <Stack.Screen
        options={{
          headerShown: !full,
          title: reference(book, chapter),
          headerShadowVisible: false,
          headerTintColor: page.ink,
          headerTitleStyle: { color: page.ink, fontFamily: fonts.serifBold, fontSize: 19 },
          headerStyle: Platform.OS === "ios" ? undefined : { backgroundColor: page.ground },
          contentStyle: { backgroundColor: page.ground },
        }}
      />
      {full ? null : (
        <HeaderActions
          tint={page.ink}
          actions={[
            {
              icon: "headphones",
              label: "Listen",
              onPress: () => {
                if (!audio.available) toast.show({ message: "Read-aloud isn't available on this phone yet" });
                else if (audio.playing) audio.pause();
                else audio.play(book, chapter, 0);
              },
            },
            {
              icon: "character.bubble",
              label: "Translation",
              menu: versionList.map((v) => ({ label: `${v === state.version ? "✓ " : ""}${versions[v]}`, onPress: () => update({ version: v }) })),
            },
            {
              icon: "textformat.size",
              android: "format_size",
              label: "Page",
              menu: [
                { label: "Larger text", onPress: () => step(1) },
                { label: "Smaller text", onPress: () => step(-1) },
                { label: "White page", onPress: () => update({ page: "light" }) },
                { label: "Sepia page", onPress: () => update({ page: "sepia" }) },
                { label: "Dark page", onPress: () => update({ page: "dark" }) },
                { label: "Match my phone", onPress: () => update({ page: "auto" }) },
                {
                  label: state.layout === "verses" ? "Show as paragraphs" : "Show verse by verse",
                  onPress: () => update({ layout: state.layout === "verses" ? "paragraph" : "verses" }),
                },
                { label: "Full screen", onPress: () => setFull(true) },
              ],
            },
          ]}
        />
      )}
      <View style={{ height: 3, backgroundColor: page.line }} accessibilityRole="progressbar" accessibilityLabel="Chapter progress">
        <View style={{ height: 3, width: `${Math.round(progress * 100)}%`, backgroundColor: page.gold }} />
      </View>

      {data.status === "error" ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 16 }}>
          <Text style={{ fontSize: 17, textAlign: "center", color: page.ink }}>This chapter couldn&apos;t be opened.</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setAttempt((a) => a + 1)}
            className="active:opacity-70"
            style={{ minHeight: 44, paddingHorizontal: 20, borderRadius: 12, backgroundColor: page.gold, justifyContent: "center" }}
          >
            <Text style={{ fontSize: 17, fontWeight: "600", color: page.ground }}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          ref={list}
          data={state.layout === "verses" ? verses : []}
          extraData={[selected, state.annotations, size, theme]}
          keyExtractor={(v) => String(v.verse)}
          renderItem={renderVerse}
          onScroll={onScroll}
          scrollEventThrottle={64}
          initialNumToRender={30}
          onScrollToIndexFailed={({ index }) => {
            // Rows not measured yet: try once more when they are.
            setTimeout(() => list.current?.scrollToIndex({ index, viewPosition: 0.2, animated: false }), 300);
          }}
          contentContainerStyle={{ paddingBottom: insets.bottom + 32 + (selected.length ? barHeight : 0) }}
          ListHeaderComponent={
            <View>
              {header}
              {data.status === "loading" ? (
                <View style={{ paddingHorizontal: 20, gap: 14 }}>
                  {[1, 0.92, 0.97, 0.6, 1, 0.85, 0.94, 0.5].map((w, i) => (
                    <View key={i} style={{ height: 16, borderRadius: 8, width: `${w * 100}%`, backgroundColor: page.line }} />
                  ))}
                </View>
              ) : state.layout === "paragraph" ? (
                paragraph
              ) : undefined}
            </View>
          }
          ListFooterComponent={footer}
        />
      )}

      {full ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Leave full screen"
          onPress={() => setFull(false)}
          className="active:opacity-60"
          style={{ position: "absolute", top: insets.top + 8, right: 12, width: 44, height: 44, borderRadius: 22, backgroundColor: page.line, alignItems: "center", justifyContent: "center" }}
        >
          <Icon name="xmark" size={20} color={page.ink} />
        </Pressable>
      ) : null}

      {selected.length ? (
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            paddingBottom: insets.bottom + 8,
            paddingTop: 8,
            backgroundColor: page.ground,
            borderTopWidth: 1,
            borderTopColor: page.line,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 20, minHeight: 44 }}>
            <Text numberOfLines={1} style={{ flex: 1, fontFamily: fonts.serifBold, fontSize: 19, color: page.ink }}>
              {range}
            </Text>
            <Pressable accessibilityRole="button" onPress={() => setSelected([])} className="active:opacity-60" style={{ minHeight: 44, justifyContent: "center", paddingLeft: 16 }}>
              <Text style={{ fontSize: 15, fontWeight: "600", color: page.gold }}>Done</Text>
            </Pressable>
          </View>
          <View style={{ flexDirection: "row", paddingHorizontal: 8 }}>
            {actions.map((a) => (
              <Pressable
                key={a.icon}
                accessibilityRole="button"
                accessibilityLabel={a.label}
                onPress={a.run}
                className="active:opacity-50"
                style={{ flex: 1, minHeight: 52, alignItems: "center", justifyContent: "center", gap: 4 }}
              >
                <Icon name={a.icon} android={a.android} size={22} color={page.ink} />
                <Text numberOfLines={1} style={{ fontSize: 11, color: page.quiet }}>
                  {a.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      <Modal visible={noteOpen} transparent animationType="slide" onRequestClose={() => setNoteOpen(false)}>
        <KeyboardAvoidingView style={{ flex: 1, justifyContent: "flex-end" }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <Pressable style={{ flex: 1 }} accessibilityLabel="Close" onPress={() => setNoteOpen(false)} />
          <View style={{ backgroundColor: page.ground, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, paddingBottom: insets.bottom + 20, borderTopWidth: 1, borderColor: page.line }}>
            <Text style={{ fontFamily: fonts.serifBold, fontSize: 22, color: page.ink }}>Note on {chosen[0] ? reference(book, chapter, chosen[0].verse) : ""}</Text>
            <Text style={{ fontSize: 13, color: page.quiet, marginTop: 4 }}>Your own words, kept apart from scripture.</Text>
            <TextInput
              autoFocus
              multiline
              value={noteText}
              onChangeText={setNoteText}
              placeholder="What stands out to you in this verse?"
              placeholderTextColor={page.quiet}
              style={{ marginTop: 16, minHeight: 120, borderRadius: 12, backgroundColor: page.line, padding: 12, fontSize: 17, lineHeight: 22, color: page.ink, textAlignVertical: "top" }}
            />
            <View style={{ flexDirection: "row", gap: 12, marginTop: 16 }}>
              <Pressable accessibilityRole="button" onPress={() => setNoteOpen(false)} className="active:opacity-60" style={{ flex: 1, minHeight: 48, borderRadius: 12, backgroundColor: page.line, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ fontSize: 17, color: page.ink }}>Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  if (keys[0]) annotate([keys[0]], { note: noteText.trim() });
                  setNoteOpen(false);
                  setSelected([]);
                  toast.show({ message: noteText.trim() ? "Note saved" : "Note removed", symbol: "note.text" });
                }}
                className="active:opacity-80"
                style={{ flex: 1, minHeight: 48, borderRadius: 12, backgroundColor: page.gold, alignItems: "center", justifyContent: "center" }}
              >
                <Text style={{ fontSize: 17, fontWeight: "600", color: page.ground }}>Save note</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={compare !== null} animationType="slide" onRequestClose={() => setCompare(null)}>
        <View style={{ flex: 1, backgroundColor: page.ground, paddingTop: insets.top }}>
          <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 20, minHeight: 56 }}>
            <Text style={{ flex: 1, fontFamily: fonts.serifBold, fontSize: 22, color: page.ink }}>{range}</Text>
            <Pressable accessibilityRole="button" onPress={() => setCompare(null)} className="active:opacity-60" style={{ minHeight: 44, justifyContent: "center", paddingLeft: 16 }}>
              <Text style={{ fontSize: 17, fontWeight: "600", color: page.gold }}>Done</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 32, gap: 32 }}>
            {(compare ?? []).map((set) => (
              <View key={set.version}>
                <Text style={{ fontSize: 13, fontWeight: "600", letterSpacing: 0.8, textTransform: "uppercase", color: page.gold }}>{versions[set.version]}</Text>
                <Text style={{ marginTop: 8, fontFamily: fonts.serif, fontSize: size, lineHeight: line, color: page.ink }}>
                  {set.verses.map((v) => (
                    <Text key={v.verse}>
                      {number(v.verse)}
                      {v.text || `Not included in the ${set.version} text.`}{" "}
                    </Text>
                  ))}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
