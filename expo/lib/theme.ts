import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#f6f7fa",
    foreground: "#0e1b33",
    card: "#ffffff",
    cardForeground: "#0e1b33",
    primary: "#14306b",
    primaryForeground: "#ffffff",
    secondary: "#e8ebf2",
    secondaryForeground: "#0e1b33",
    muted: "#e8ebf2",
    mutedForeground: "#566075",
    destructive: "#be1e2d",
    destructiveForeground: "#ffffff",
    border: "#e1e4ec",
    input: "#e8ebf2",
    accent: "#946812",
  },
  dark: {
    background: "#091226",
    foreground: "#f0f2f7",
    card: "#121f3d",
    cardForeground: "#f0f2f7",
    primary: "#e0bc6a",
    primaryForeground: "#091226",
    secondary: "#1b2b4f",
    secondaryForeground: "#f0f2f7",
    muted: "#1b2b4f",
    mutedForeground: "#a0abc4",
    destructive: "#ff6b6b",
    destructiveForeground: "#091226",
    border: "#223258",
    input: "#1b2b4f",
    accent: "#e0bc6a",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};

// The faces: Crimson Pro for scripture and titles (a text serif cut for long reading), the system face for controls.
export const fonts = {
  serif: "CrimsonPro_400Regular",
  serifItalic: "CrimsonPro_400Regular_Italic",
  serifMedium: "CrimsonPro_500Medium",
  serifBold: "CrimsonPro_600SemiBold",
} as const;

// The reader's own pages, independent of the phone's appearance.
export const pages = {
  light: { ground: "#ffffff", ink: "#16203a", quiet: "#566075", gold: "#946812", mark: "#fbe9b0", select: "#dfe6f6", line: "#e1e4ec" },
  sepia: { ground: "#f4ecd8", ink: "#3b2f20", quiet: "#6f5e48", gold: "#8a5a12", mark: "#ecd592", select: "#e3d6b4", line: "#e2d6ba" },
  dark: { ground: "#091226", ink: "#e6e9f1", quiet: "#a0abc4", gold: "#e0bc6a", mark: "#5c4a1c", select: "#1f3566", line: "#223258" },
} as const;
export type PageTheme = keyof typeof pages;
