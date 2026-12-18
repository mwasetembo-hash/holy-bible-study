import { Stack } from "expo-router";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/bible/Parts";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { keyboardScrollProps } from "@/lib/motion";
import { type Prayer, useBible } from "@/lib/store";
import { fonts, useThemeColors } from "@/lib/theme";

export default function JournalScreen() {
  const { state, update } = useBible();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [text, setText] = useState("");

  const add = () => {
    const value = text.trim();
    if (!value) return;
    update((s) => ({ prayers: [{ id: `${Date.now()}`, text: value, at: Date.now() }, ...s.prayers] }));
    setText("");
  };
  const remove = (prayer: Prayer) => {
    update((s) => ({ prayers: s.prayers.filter((p) => p.id !== prayer.id) }));
    toast.show({ message: "Prayer removed", action: { label: "Undo", onPress: () => update((s) => ({ prayers: [prayer, ...s.prayers].sort((a, b) => b.at - a.at) })) } });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Prayer journal",
          headerShadowVisible: false,
          headerStyle: Platform.OS === "ios" ? undefined : { backgroundColor: c.background },
          headerTintColor: c.foreground,
        }}
      />
      <FlatList
        className="flex-1 bg-background"
        data={state.prayers}
        keyExtractor={(p) => p.id}
        {...keyboardScrollProps}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 24, flexGrow: 1 }}
        ListEmptyComponent={
          <View className="flex-1 justify-center px-group">
            <Text className="text-center text-foreground" style={{ fontFamily: fonts.serifBold, fontSize: 22, lineHeight: 28 }}>
              Your prayers, kept in one place
            </Text>
            <Text className="mt-stack text-center text-[15px] leading-[21px] text-muted-foreground">Write a prayer below. Mark it answered when the day comes.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View className="mx-margin flex-row items-start gap-stack border-b-hairline border-border py-item">
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: !!item.answered }}
              accessibilityLabel="Answered"
              onPress={() => update((s) => ({ prayers: s.prayers.map((p) => (p.id === item.id ? { ...p, answered: !p.answered } : p)) }))}
              className="min-h-[44px] min-w-[44px] items-start justify-center active:opacity-60"
            >
              <Icon name={item.answered ? "checkmark.circle.fill" : "circle"} size={26} color={item.answered ? c.accent : c.mutedForeground} />
            </Pressable>
            <View className="flex-1 py-stack">
              <Text className="text-foreground" style={{ fontFamily: fonts.serif, fontSize: 19, lineHeight: 26 }}>
                {item.text}
              </Text>
              <Text className="mt-inline text-[13px] text-muted-foreground">
                {new Date(item.at).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}
                {item.answered ? " · answered" : ""}
              </Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Remove prayer" onPress={() => remove(item)} className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-60">
              <Icon name="trash" size={20} color={c.mutedForeground} />
            </Pressable>
          </View>
        )}
      />
      <View className="flex-row items-end gap-stack border-t-hairline border-border bg-background px-margin pt-item" style={{ paddingBottom: insets.bottom + 12 }}>
        <Input value={text} onChangeText={setText} placeholder="Write a prayer" placeholderTextColor={c.mutedForeground} multiline accessibilityLabel="Write a prayer" className="max-h-[120px] flex-1 text-[17px]" />
        <Pressable accessibilityRole="button" accessibilityLabel="Add prayer" disabled={!text.trim()} onPress={add} className="min-h-[44px] justify-center rounded-control bg-primary px-inset active:opacity-80" style={{ opacity: text.trim() ? 1 : 0.4 }}>
          <Text className="text-[17px] font-semibold text-primary-foreground">Add</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
