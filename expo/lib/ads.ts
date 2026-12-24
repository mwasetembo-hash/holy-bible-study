// Google AdMob, Android only. The package is native: it is loaded only where the installed app contains it.
import { useSyncExternalStore } from "react";
import { Platform, TurboModuleRegistry } from "react-native";
import type * as AdsModule from "react-native-google-mobile-ads";

export const Ads: typeof AdsModule | null = TurboModuleRegistry?.get("RNGoogleMobileAdsModule") ? require("react-native-google-mobile-ads") : null;

/** The owner's banner ad unit from AdMob ("ca-app-pub-…/…"). Empty: Google's test banner is shown, which earns nothing. */
const BANNER_UNIT = "";

/** Ads run on Android phones only; iOS and Quick view never request one. */
export const adsPlatform = Platform.OS === "android";

export function bannerUnit(): string | null {
  if (!Ads) return null;
  return __DEV__ || !BANNER_UNIT ? Ads.TestIds.ADAPTIVE_BANNER : BANNER_UNIT;
}

let ready = false;
let privacyOptions = false;
let started = false;
const listeners = new Set<() => void>();
const publish = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** Asks for ad consent where the law requires it, then starts AdMob. No ad is requested before this finishes. */
export async function startAds() {
  if (!Ads || !adsPlatform || started) return;
  started = true;
  let allowed = true;
  try {
    const info = await Ads.AdsConsent.gatherConsent();
    allowed = info.canRequestAds;
    privacyOptions = info.privacyOptionsRequirementStatus === Ads.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
  } catch {
    // Consent could not be checked (offline): use the last answer the phone holds.
    allowed = await Ads.AdsConsent.getConsentInfo()
      .then((i) => i.canRequestAds)
      .catch(() => false);
  }
  if (!allowed) {
    started = false;
    publish();
    return;
  }
  try {
    // A Bible app: only ads rated for general audiences.
    await Ads.MobileAds().setRequestConfiguration({ maxAdContentRating: Ads.MaxAdContentRating.G });
    await Ads.MobileAds().initialize();
    ready = true;
  } catch {
    started = false;
  }
  publish();
}

/** True once consent is settled and AdMob has started. */
export function useAdsReady(): boolean {
  return useSyncExternalStore(subscribe, () => ready, () => false);
}

/** True where the person must be able to reopen their ad privacy choices (EEA, UK, Switzerland and some US states). */
export function useAdPrivacyOptions(): boolean {
  return useSyncExternalStore(subscribe, () => privacyOptions, () => false);
}

export async function showAdPrivacyOptions() {
  await Ads?.AdsConsent.showPrivacyOptionsForm().catch(() => {});
}
