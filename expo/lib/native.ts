// Speech and the clipboard are native modules added after the first phone shell was built: load them only where present.
import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

const has = (name: string) => Platform.OS === "web" || requireOptionalNativeModule(name) != null;

export const speechAvailable = has("ExpoSpeech");
export const clipboardAvailable = has("ExpoClipboard");

export function speech(): typeof import("expo-speech") | null {
  return speechAvailable ? (require("expo-speech") as typeof import("expo-speech")) : null;
}

export async function copyText(text: string): Promise<boolean> {
  if (!clipboardAvailable) return false;
  try {
    const clipboard = require("expo-clipboard") as typeof import("expo-clipboard");
    await clipboard.setStringAsync(text);
    return true;
  } catch {
    return false;
  }
}
