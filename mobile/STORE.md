# Shipping Lunar Pad to the App Store and Play Store

The web app Lunar is sold in the stores as **Lunar Pad**. Price: **$1.99, paid once, up front.** No
in-app purchases and no subscription.

## Where the build stands (8 December 2026)

| Piece | State |
|---|---|
| iOS app | Release archive exported and signed for the App Store: `App.ipa`, version 1.0.1, build 2, bundle ID `com.naklitechie.lunarpad`, profile "Lunar Pad App Store", certificate "Apple Distribution". Outputs in `$BUILD_DIR/`. |
| App Store | App record 6844225525 "Lunar Pad". Build 2 (1.0.1) uploaded and attached. Listing, Health & Fitness category, age rating (medical information infrequent/mild), $1.99 price, availability (all territories except China), screenshots and review notes are set by API. Support URL is the GitHub repo until `lunar.naklitechie.com` is live. App Privacy "Data Not Collected" published; declared not a regulated medical device (App Compliance). Version 1.0 (build 1) was submitted on 8 Dec 2026 and withdrawn the same day; 1.0.1 (build 2) was submitted on 8 Dec 2026 and is Waiting for Review. |
| Play Store | Closed testing track "Alpha": release 1 (1.0) approved 8 Dec 2026; release 2 (1.0.1) sent for review 8 Dec 2026. $1.99, Health & fitness. Health declaration: period tracking only. 0 testers; production needs 12 testers for 14 days. |
| Testers | Android: Google Group `naklitechie-testers@googlegroups.com` (anyone can join, no approval) on the Alpha track; opt-in `https://play.google.com/apps/testing/com.naklitechie.lunarpad`; tester change sent for review 8 Dec 2026. iOS: TestFlight external group "Public testers", public link `https://testflight.apple.com/join/p3yJF1MP` (limit 1,000), build in beta review 8 Dec 2026. Feedback: support@naklitechie.com. |
| Android app | Signed release bundle `lunarpad-1.0.1-2.aab`, versionCode 2 (1.0.1), uploaded to the Alpha track as release 2 (1.0.1). Upload key `$SECRETS_DIR/lunarpad-android.keystore`, alias `upload`, password in the `.password` file beside it. |
| Offline | The app makes no network requests. The Android app declares no permissions at all, not even INTERNET. |
| Native parts | Encrypted backup and plaintext export go to the share sheet (Save to Files on iOS); backup restore and imports use the system file picker; the clinician summary goes to the system print sheet (AirPrint, Android printing, Save as PDF). |
| Storage | IndexedDB under the fixed origin `capacitor://lunar.naklitechie.com` (iOS) and `https://lunar.naklitechie.com` (Android). Never change `server.hostname` or `iosScheme` in `capacitor.config.json`: users' data is keyed to that origin. |

Commands (`BUILD_DIR` is a build folder outside the repo; `SECRETS_DIR` holds the upload key and is never committed):

```sh
# Web copy and native projects
cd mobile && npm run sync

# iOS archive and export (signing is set on the App target's Release config)
cd ios/App && xcodebuild -project App.xcodeproj -scheme App -configuration Release \
  -destination 'generic/platform=iOS' -derivedDataPath $BUILD_DIR/ios-release-dd \
  -archivePath $BUILD_DIR/LunarPad.xcarchive archive
xcodebuild -exportArchive -archivePath $BUILD_DIR/LunarPad.xcarchive \
  -exportOptionsPlist $BUILD_DIR/ExportOptions.plist \
  -exportPath $BUILD_DIR/export

# iOS upload, once the App Store Connect record exists
source $APPLE_API_ENV   # defines ASC_KEY_ID and ASC_ISSUER_ID
xcrun altool --upload-app -f $BUILD_DIR/export/App.ipa -t ios \
  --apiKey "$ASC_KEY_ID" --apiIssuer "$ASC_ISSUER_ID"

# Android signed bundle
. ./android-env.sh && cd android && \
  LP_UPLOAD_KEYSTORE=$SECRETS_DIR/lunarpad-android.keystore \
  LP_UPLOAD_PASSWORD_FILE=$SECRETS_DIR/lunarpad-android.password ./gradlew bundleRelease
```

Each new store build needs a higher build number: `CURRENT_PROJECT_VERSION` in the Xcode project
and `versionCode` in `android/app/build.gradle`.

## Listing copy

**Name:** Lunar Pad

**Subtitle (Apple, 30 characters max, this is 30):** Private offline period tracker

**Short description (Google, 80 characters max, this is 75):**
A period and cycle tracker that stays on your phone. No account, no server.

**Description:**

> Lunar Pad is a period and cycle tracker that keeps everything on your phone.
>
> There is no account, no sign-in, no server, no analytics and no advertising. The app makes no
> network connections. Nobody else holds a copy of your cycle history, so there is nothing for
> anyone to hand over.
>
> What it does:
>
> - Log each day: period flow, symptoms, moods, activities and notes.
> - A calendar of your logged days, your predicted next period and an estimated fertile window.
> - Predictions from your own past cycles, with a choice of two methods: a moving average, or a
>   Bayesian estimate that starts from a typical cycle and moves toward your own pattern as you log
>   more.
> - Stats: average cycle and period length, shortest and longest cycles, a cycle-length chart, your
>   most logged symptoms, and the things you tend to log in the days before a period.
> - Import your history from Apple Health, Flo or Clue. Files are read on your device.
> - A printable one-page summary for a doctor or nurse, which you can also save as a PDF.
>
> Privacy:
>
> - Your data is encrypted on the device with AES-256, using a key made from your passphrase. The
>   passphrase is never stored. If you forget it, nobody can recover your data, including us.
> - Encrypted backups: save a backup file to Files or anywhere you choose, and restore it with the
>   same passphrase.
> - Long-press anywhere to blur the screen at once.
> - An optional second vault, opened by a different passphrase. If someone makes you unlock the
>   app, you can open the second vault and they see only what you logged there. From the outside
>   the two look the same. This gives plausible deniability, not perfect secrecy: someone who
>   suspects a second vault exists can keep asking, and if you forget which passphrase opens which
>   vault you can lose access.
> - Delete all data from Settings in one step.
>
> Important: predictions are estimates based on your past cycles. Lunar Pad is not contraception,
> not a medical device and not medical advice. Do not use it to prevent pregnancy. For health
> concerns, talk to a qualified healthcare provider.
>
> Lunar Pad does not send reminders in this version.

**Keywords (Apple, 100 characters max, this is 94):**
`period,cycle,menstrual,tracker,ovulation,private,offline,encrypted,calendar,symptoms,PMS,diary`

**Category:** Apple: Health & Fitness. Google: Health & Fitness.

**Support URL:** `https://lunar.naklitechie.com/` (not live yet; the hostname is reserved in the
app's configuration). **Privacy policy URL:** `https://lunar.naklitechie.com/privacy.html`, written
in the repo as `privacy.html` and `PRIVACY.md`; it goes live with the first deploy. Contact
`support@naklitechie.com`.

## Age rating notes

- Apple: no objectionable content, no user-generated content shared with others, no web access, no
  ads. The app tracks menstruation and has an activity option labelled "sex (protected)" and "sex
  (unprotected)"; answer "Medical/Treatment Information: Infrequent/Mild" if asked, which gives 12+.
  No "Mature/Suggestive Themes".
- Google (IARC questionnaire): no violence, no sexual content (the activity labels are health
  logging, not sexual content), no user interaction, no data sharing, no location, no purchases of
  digital goods. Expected rating: Everyone or 12+, depending on how the reproductive-health label is
  read.

## Google Play: Health apps declaration and data safety

- **Health apps declaration:** select "Menstrual cycle tracking" (women's health / period tracking).
  Not a medical device. No connection to Health Connect. No clinical claims.
- **Is the app a medical device or does it give diagnosis?** No.
- **Data safety, collection:** No data collected. The app does not transmit any data off the
  device, and it has no INTERNET permission.
- **Data safety, sharing:** No data shared.
- **Encryption in transit:** not applicable (no data transmitted). Data at rest is encrypted.
- **Deletion:** users delete everything in the app (Settings, Delete all data) or by uninstalling.
- **Ads:** none. **Sign-in:** none. **Target audience:** 13 and over (period tracking).
- **Sensitive permissions:** none.

## Apple: privacy and export compliance

- **Privacy label:** Data Not Collected.
- **Health data note:** the app does not use HealthKit. Apple Health import reads an export file the
  user picks.
- **Export compliance:** `ITSAppUsesNonExemptEncryption` is `false` in Info.plist. The app uses the
  operating system's own cryptography (Web Crypto in WKWebView) to encrypt the user's own data on the
  device, which is exempt.

## Screenshots

Five per device, from simulators and an emulator with five months of demo cycles:
today with prediction, calendar, stats and patterns, a logged period day, and backup and export.
iPhone 6.9-inch (1320 x 2868), iPad 13-inch (2064 x 2752), Android phone (1080 x 1920). Play icon
512 x 512 and feature graphic 1024 x 500. The sources for the icon and feature graphic are in
`assets-src/`.

## Two judgment calls

**Apple guideline 4.2, minimum functionality.** The app works fully offline, holds all its data
locally, and uses the share sheet, the file picker and printing. A rejection under 4.2 would be
answered by pointing at those.

**The same app is free on the web.** If Lunar is deployed at `lunar.naklitechie.com`, buyers may
find it free there. That is allowed on both stores; it is a product decision.
