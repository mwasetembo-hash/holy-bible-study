import { Stack, useLocalSearchParams } from "expo-router";
import { FlatList, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, openRef } from "@/components/bible/Parts";
import { Meter } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { type Ref, reference } from "@/lib/bible";
import { planDay, plans } from "@/lib/content";
import { success } from "@/lib/haptics";
import { useBible } from "@/lib/store";
import { fonts, useThemeColors } from "@/lib/theme";

function label(reading: Ref[]) {
  const first = reading[0];
  const last = reading[reading.length - 1];
  if (!first || !last) return "";
  if (first.book !== last.book) return `${reference(first.book, first.chapter)} – ${reference(last.book, last.chapter)}`;
  return first.chapter === last.chapter ? reference(first.book, first.chapter) : `${reference(first.book, first.chapter)}–${last.chapter}`;
}

export default function PlanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, update } = useBible();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const plan = plans.find((p) => p.id === id) ?? plans[0]!;
  const progress = state.plans[plan.id];
  const done = progress?.done ?? [];
  const today = progress ? Math.min(plan.days, Math.floor((Date.now() - progress.startedAt) / 86400000) + 1) : 1;
  const days = Array.from({ length: plan.days }, (_, i) => i + 1);

  const setDone = (day: number) => {
    const has = done.includes(day);
    if (!has) success();
    update((s) => ({
      plans: { ...s.plans, [plan.id]: { startedAt: progress?.startedAt ?? Date.now(), done: has ? done.filter((d) => d !== day) : [...done, day] } },
    }));
  };

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Reading plan",
          headerShadowVisible: false,
          headerStyle: Platform.OS === "ios" ? undefined : { backgroundColor: c.background },
          headerTintColor: c.foreground,
        }}
      />
      <FlatList
        data={days}
        extraData={done}
        keyExtractor={String}
        initialNumToRender={20}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        ListHeaderComponent={
          <View className="px-margin pb-inset pt-stack">
            <Text accessibilityRole="header" className="text-foreground" style={{ fontFamily: fonts.serifBold, fontSize: 28, lineHeight: 34 }}>
              {plan.title}
            </Text>
            <View className="mt-inset">
              <Meter kind="capacity" label={progress ? `Day ${today} of ${plan.days}` : `${plan.days} days`} value={done.length} max={plan.days} valueText={`${Math.round((done.length / plan.days) * 100)}% complete`} color={c.accent} />
            </View>
            {progress ? (
              <Button variant="ghost" className="mt-stack self-start px-0" onPress={() => update((s) => ({ plans: Object.fromEntries(Object.entries(s.plans).filter(([k]) => k !== plan.id)) }))}>
                Stop this plan
              </Button>
            ) : (
              <Button className="mt-inset" onPress={() => update((s) => ({ plans: { ...s.plans, [plan.id]: { startedAt: Date.now(), done: [] } } }))}>
                Start today
              </Button>
            )}
          </View>
        }
        renderItem={({ item: day }) => {
          const reading = planDay(plan, day);
          const isDone = done.includes(day);
          const first = reading[0];
          return (
            <View className="mx-margin min-h-[60px] flex-row items-center border-b-hairline border-border">
              <Pressable accessibilityRole="button" accessibilityLabel={`Day ${day}, ${label(reading)}. Open`} onPress={() => first && openRef(first)} className="min-h-[60px] flex-1 justify-center active:opacity-60">
                <Text className="text-[13px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                  Day {day}
                  {progress && day === today ? " · today" : ""}
                </Text>
                <Text className="text-foreground" style={{ fontFamily: fonts.serifMedium, fontSize: 19, lineHeight: 24, textDecorationLine: isDone ? "line-through" : "none" }}>
                  {label(reading)}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isDone }}
                accessibilityLabel={`Day ${day} read`}
                onPress={() => setDone(day)}
                className="min-h-[48px] min-w-[48px] items-center justify-center active:opacity-60"
              >
                <Icon name={isDone ? "checkmark.circle.fill" : "circle"} size={28} color={isDone ? c.accent : c.mutedForeground} />
              </Pressable>
            </View>
          );
        }}
      />
    </View>
  );
}
