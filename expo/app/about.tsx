import { Stack } from "expo-router";
import { Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fonts, useThemeColors } from "@/lib/theme";

const sections: { title: string; body: string }[] = [
  {
    title: "World English Bible (WEB)",
    body: "Public domain. Taken unedited from the official eBible.org text (ebible.org/engwebp). “World English Bible” is a trademark of eBible.org. This app presents the 66-book Protestant canon: 1,189 chapters and 31,103 numbered verses.",
  },
  {
    title: "American Standard Version (ASV, 1901)",
    body: "Public domain. 66 books, 1,189 chapters. A small number of verses found in later manuscripts are not part of the ASV text; the reader marks each of them rather than filling them in.",
  },
  {
    title: "Other translations",
    body: "The King James Version and translations in other languages are added only once the right to distribute each one has been confirmed.",
  },
  {
    title: "Scripture and commentary",
    body: "Verse text always comes from the translation named beside it. Reflections, prayers and your own notes are written separately and are always labelled.",
  },
  {
    title: "Read-aloud",
    body: "Audio is spoken by your phone's own voice. No recorded audio Bible is included in this version.",
  },
  {
    title: "Your privacy",
    body: "Bookmarks, highlights, notes, prayers and reading progress are stored on this phone only and are never sent anywhere.",
  },
  {
    title: "Advertising",
    body: "On Android the app shows Google AdMob banner ads on the Home, Bible, Discover and Audio screens, never on a chapter you are reading or in your prayers and notes. To show ads, Google collects your phone's advertising ID, approximate location from your IP address, and how you interact with ads. Where the law requires it, you are asked for consent first and can change your choice under Profile. Google's policy: policies.google.com/technologies/ads.",
  },
];

export default function AboutScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 32 }}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "About",
          headerShadowVisible: false,
          headerStyle: Platform.OS === "ios" ? undefined : { backgroundColor: c.background },
          headerTintColor: c.foreground,
        }}
      />
      <Text className="mt-inset text-foreground" style={{ fontFamily: fonts.serifBold, fontSize: 34, lineHeight: 40, letterSpacing: 1 }}>
        HOLY BIBLE
      </Text>
      <Text className="text-[15px] text-muted-foreground">Complete Scripture – Read, Study &amp; Listen</Text>
      <View className="mt-inset h-[2px] w-[44px] bg-accent" />
      {sections.map((s) => (
        <View key={s.title} className="mt-group">
          <Text className="text-[17px] font-semibold text-foreground">{s.title}</Text>
          <Text className="mt-inline text-[17px] leading-[24px] text-muted-foreground">{s.body}</Text>
        </View>
      ))}
      <Text className="mt-pause text-[13px] font-semibold uppercase text-accent" style={{ letterSpacing: 1 }}>
        MWASE DIGITAL SOLUTIONS
      </Text>
    </ScrollView>
  );
}
