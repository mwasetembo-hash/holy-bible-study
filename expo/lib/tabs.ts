import type { AndroidSymbol, SFSymbol } from "expo-symbols";

export interface AppTab {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
  web: AndroidSymbol;
}

export const tabs: AppTab[] = [
  { name: "index", title: "Home", sf: { default: "house", selected: "house.fill" }, md: "home", web: "home" },
  { name: "bible", title: "Bible", sf: { default: "book", selected: "book.fill" }, md: "menu_book", web: "menu_book" },
  { name: "discover", title: "Discover", sf: { default: "safari", selected: "safari.fill" }, md: "explore", web: "explore" },
  { name: "audio", title: "Audio", sf: { default: "headphones", selected: "headphones" }, md: "headphones", web: "headphones" },
  { name: "profile", title: "Profile", sf: { default: "person", selected: "person.fill" }, md: "person", web: "person" },
];
