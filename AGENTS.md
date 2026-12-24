# Project rules

- The product is the Expo phone app under `expo/`; Android is the target platform. Why: the user asked for an Android Bible app.
- Scripture text ships inside the app as one JSON file per book and translation under `expo/assets/bible/<VERSION>/NN.json`, loaded lazily through `expo/lib/bible-load.ts`. Why: reading and search must work offline, and no screen may hold verse text of its own.
- Never edit, paraphrase or generate verse text; add a translation only as a complete, sourced set with its rights recorded in `expo/app/about.tsx`. Why: accuracy and distribution rights.
- Content files (`expo/lib/content.ts`) hold references only; prayers and reflections are app-written and labelled as not scripture wherever shown.
- Reader state lives in `expo/lib/store.tsx` (AsyncStorage, written on every change). Cloud sync must merge into this shape rather than replace it.
- New native modules load through `expo/lib/native.ts` behind an availability check.
- Ads are Google AdMob, Android only, loaded through `expo/lib/ads.ts`; no ad is requested before the consent step in `startAds()` finishes, and ads are rated G. Why: store policy and a Bible audience.
