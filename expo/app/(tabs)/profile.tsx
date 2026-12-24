import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { Group, Icon, Row, ScreenTitle, SectionTitle, useTabInsets } from "@/components/bible/Parts";
import { DateField, Meter, SegmentedControl, Toggle } from "@/components/native";
import { NotificationPrimer } from "@/components/os/NotificationPrimer";
import { showAdPrivacyOptions, useAdPrivacyOptions } from "@/lib/ads";
import { books, TOTAL_CHAPTERS, type Version, versions } from "@/lib/bible";
import { useNotificationPermission } from "@/lib/os/notifications";
import { reminders } from "@/lib/reminders";
import { type ReaderState, useBible } from "@/lib/store";
import { useThemeColors } from "@/lib/theme";

export default function ProfileScreen() {
  const { state, update } = useBible();
  const c = useThemeColors();
  const pad = useTabInsets();
  const permission = useNotificationPermission();
  const [asking, setAsking] = useState(false);
  const adPrivacy = useAdPrivacyOptions();

  const marks = Object.values(state.annotations);
  const count = (pick: "bookmark" | "highlight" | "note") => marks.filter((a) => a[pick]).length;
  const booksDone = books.filter((b) => state.completed.filter((k) => k.startsWith(`${b.number}:`)).length === b.chapterCount).length;

  const on = state.reminder.on && permission.allowed;
  reminders.useSchedule(
    on
      ? [{ id: "daily", kind: "reading", title: "Time for today's reading", body: "Open your Bible and carry on where you stopped.", at: { daily: { hour: state.reminder.hour, minute: state.reminder.minute } } }]
      : [],
  );

  const time = new Date();
  time.setHours(state.reminder.hour, state.reminder.minute, 0, 0);
  const unavailable = permission.state === "denied";

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ paddingTop: pad.top, paddingBottom: pad.bottom }}>
      <ScreenTitle detail="Your reading, kept on this phone">Profile</ScreenTitle>

      <View className="mx-margin rounded-card bg-card p-inset">
        <Meter kind="capacity" label="Bible read" value={state.completed.length} max={TOTAL_CHAPTERS} valueText={`${state.completed.length} of ${TOTAL_CHAPTERS.toLocaleString()} chapters`} color={c.accent} />
        <Text className="mt-item text-[15px] text-muted-foreground">
          {booksDone} of 66 books finished · {Math.round((state.completed.length / TOTAL_CHAPTERS) * 1000) / 10}% of the Bible
        </Text>
      </View>

      <SectionTitle>Saved</SectionTitle>
      <Group>
        <Row title="Bookmarks" trailing={<Trailing n={count("bookmark")} />} leading={<Icon name="bookmark.fill" color={c.accent} />} onPress={() => router.push({ pathname: "/saved", params: { tab: "bookmark" } })} />
        <Row title="Highlights" trailing={<Trailing n={count("highlight")} />} leading={<Icon name="highlighter" android="border_color" color={c.accent} />} onPress={() => router.push({ pathname: "/saved", params: { tab: "highlight" } })} />
        <Row title="Notes" trailing={<Trailing n={count("note")} />} leading={<Icon name="note.text" color={c.accent} />} onPress={() => router.push({ pathname: "/saved", params: { tab: "note" } })} />
        <Row last title="Prayer journal" trailing={<Trailing n={state.prayers.length} />} leading={<Icon name="heart.fill" color={c.accent} />} onPress={() => router.push("/journal")} />
      </Group>

      <SectionTitle>Translation</SectionTitle>
      <View className="px-margin">
        <SegmentedControl options={(Object.keys(versions) as Version[]).map((v) => ({ label: v, value: v }))} value={state.version} onChange={(version) => update({ version })} />
        <Text className="mt-stack text-[15px] text-muted-foreground">{versions[state.version]} · both translations are stored in the app and read without a connection.</Text>
      </View>

      <SectionTitle>Reading page</SectionTitle>
      <View className="px-margin">
        <SegmentedControl<ReaderState["page"]>
          options={[
            { label: "Auto", value: "auto" },
            { label: "White", value: "light" },
            { label: "Sepia", value: "sepia" },
            { label: "Dark", value: "dark" },
          ]}
          value={state.page}
          onChange={(page) => update({ page })}
        />
      </View>

      <SectionTitle>Daily reminder</SectionTitle>
      <Group className="px-inset py-stack">
        <Toggle
          label="Remind me to read"
          detail={unavailable ? "Notifications are off for this app in your phone's settings" : "One quiet notification a day"}
          value={on}
          disabled={unavailable}
          onChange={(value) => {
            if (!value) update({ reminder: { ...state.reminder, on: false } });
            else if (permission.allowed) update({ reminder: { ...state.reminder, on: true } });
            else if (asking) permission.ask().then((ok) => update({ reminder: { ...state.reminder, on: ok } }));
            else setAsking(true);
          }}
        />
        {on ? (
          <DateField label="Time" mode="time" value={time} onChange={(d) => update({ reminder: { on: true, hour: d.getHours(), minute: d.getMinutes() } })} />
        ) : null}
      </Group>
      <NotificationPrimer
        when={asking}
        symbol="bell.fill"
        title="A daily reminder to read"
        body="HOLY BIBLE will send one notification a day at the time you choose, and nothing else."
        onAnswer={(allowed) => update({ reminder: { ...state.reminder, on: allowed } })}
      />

      <SectionTitle>About</SectionTitle>
      <Group>
        {adPrivacy ? <Row title="Ad privacy choices" detail="Change what you agreed to for ads" onPress={() => void showAdPrivacyOptions()} /> : null}
        <Row last title="Sources, permissions and privacy" detail="MWASE DIGITAL SOLUTIONS" onPress={() => router.push("/about")} />
      </Group>
    </ScrollView>
  );
}

function Trailing({ n }: { n: number }) {
  const c = useThemeColors();
  return (
    <View className="flex-row items-center gap-stack">
      <Text className="text-[17px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
        {n}
      </Text>
      <Icon name="chevron.right" size={18} color={c.mutedForeground} />
    </View>
  );
}
