import { router } from "expo-router";
import { type AndroidSymbol, type SFSymbol, SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { type ColorValue, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { reference, type Ref } from "@/lib/bible";
import { symbolProps } from "@/lib/symbols";
import { fonts, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

export function Icon({ name, android, size = 22, color }: { name: SFSymbol; android?: AndroidSymbol; size?: number; color?: ColorValue }) {
  const c = useThemeColors();
  return <SymbolView {...symbolProps(name, android ? { android } : {})} size={size} tintColor={color ?? c.foreground} />;
}

/** Top and bottom room a tab's scroll content needs: the status bar, and the tab bar where it floats over content. */
export function useTabInsets() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  return { top: Platform.OS === "ios" ? 0 : insets.top, bottom: clearance + 24 };
}

export function ScreenTitle({ children, detail }: { children: string; detail?: string }) {
  return (
    <View className="px-margin pb-item pt-inset">
      <Text accessibilityRole="header" className="text-foreground" style={{ fontFamily: fonts.serifBold, fontSize: 34, lineHeight: 40 }}>
        {children}
      </Text>
      {detail ? <Text className="mt-inline text-[15px] text-muted-foreground">{detail}</Text> : null}
    </View>
  );
}

export function SectionTitle({ children, action }: { children: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View className="mt-group min-h-[44px] flex-row items-center justify-between px-margin">
      <Text accessibilityRole="header" className="flex-1 text-foreground" style={{ fontFamily: fonts.serifBold, fontSize: 22, lineHeight: 28 }}>
        {children}
      </Text>
      {action ? (
        <Pressable accessibilityRole="button" onPress={action.onPress} className="min-h-[44px] justify-center pl-inset active:opacity-60">
          <Text className="text-[15px] font-semibold text-accent">{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function openRef(ref: Ref) {
  router.push({ pathname: "/read", params: { book: String(ref.book), chapter: String(ref.chapter), verse: ref.verse ? String(ref.verse) : "" } });
}

/** A list row: a title, an optional second line, something trailing. The whole row is the target. */
export function Row({
  title,
  detail,
  leading,
  trailing,
  onPress,
  last,
  serif,
  label,
}: {
  title: string;
  detail?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
  last?: boolean;
  serif?: boolean;
  label?: string;
}) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={label}
      disabled={!onPress}
      onPress={onPress}
      className="min-h-[56px] flex-row items-center gap-item px-inset active:bg-secondary"
    >
      {leading}
      <View className={cn("min-h-[56px] flex-1 flex-row items-center gap-item py-stack", !last && "border-b-hairline border-border")}>
        <View className="flex-1">
          <Text className="text-foreground" style={serif ? { fontFamily: fonts.serifMedium, fontSize: 19, lineHeight: 24 } : { fontSize: 17, lineHeight: 22 }}>
            {title}
          </Text>
          {detail ? <Text className="mt-[2px] text-[13px] leading-[18px] text-muted-foreground">{detail}</Text> : null}
        </View>
        {trailing ?? (onPress ? <Icon name="chevron.right" size={18} color={c.mutedForeground} /> : null)}
      </View>
    </Pressable>
  );
}

/** A group of rows on one surface. */
export function Group({ children, className }: { children: ReactNode; className?: string }) {
  return <View className={cn("mx-margin overflow-hidden rounded-card bg-card", className)}>{children}</View>;
}

/** Scripture as it is set everywhere outside the reader: the words in the serif, the reference in gold beneath. */
export function Scripture({ text, at, version, size = 19, lines }: { text?: string; at: Required<Ref>; version: string; size?: number; lines?: number }) {
  return (
    <View>
      {text === undefined ? (
        <View className="gap-stack">
          <View className="h-[14px] rounded-control bg-muted" />
          <View className="h-[14px] w-4/5 rounded-control bg-muted" />
        </View>
      ) : (
        <Text numberOfLines={lines} className="text-foreground" style={{ fontFamily: fonts.serif, fontSize: size, lineHeight: Math.round(size * 1.45) }}>
          {text || "This verse is not part of this translation's text."}
        </Text>
      )}
      <Text className="mt-stack text-[13px] font-semibold uppercase text-accent" style={{ letterSpacing: 0.6 }}>
        {reference(at.book, at.chapter, at.verse)} · {version}
      </Text>
    </View>
  );
}
