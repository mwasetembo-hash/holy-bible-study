import { useEffect, useState } from "react";
import { View } from "react-native";

import { Ads, adsPlatform, bannerUnit, startAds, useAdsReady } from "@/lib/ads";

const SLOT = 60;

/**
 * One banner ad at the foot of a screen, above the tab bar. Kept off the chapter reader, the prayer journal and notes.
 * The slot keeps its height while an ad loads, so the screen never jumps; with no ad to show it closes.
 */
export function AdBanner() {
  const ready = useAdsReady();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    void startAds();
  }, []);
  if (!adsPlatform) return null;
  const unit = bannerUnit();
  if (failed) return null;
  return (
    <View className="items-center justify-center border-t-hairline border-border bg-background" style={{ minHeight: SLOT }} accessibilityLabel="Advertisement">
      {Ads && unit && ready ? (
        <Ads.BannerAd unitId={unit} size={Ads.BannerAdSize.ANCHORED_ADAPTIVE_BANNER} onAdFailedToLoad={() => setFailed(true)} />
      ) : null}
    </View>
  );
}
