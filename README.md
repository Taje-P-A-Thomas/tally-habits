# Tally · offline-first habit tracker (concept app)

![CI](https://github.com/Taje-P-A-Thomas/tally-habits/actions/workflows/ci.yml/badge.svg)

A habit and fitness tracker that **works with no signal and syncs when you are back online**, with streaks, progress charts and a **home-screen widget**. One React Native codebase for **Android, iPhone and web**.
Concept project by **Taje Thomas**. Sample habits and history are made up; the "cloud" is a mock server, so no account is needed.

| Today | Offline | Back online | Progress | Habit | New habit |
|---|---|---|---|---|---|
| ![Today](docs/screenshots/01-today.png) | ![Offline](docs/screenshots/04-offline.png) | ![Synced](docs/screenshots/05-synced.png) | ![Progress](docs/screenshots/07-progress.png) | ![Habit](docs/screenshots/08-habit.png) | ![New habit](docs/screenshots/09-new.png) |

## Features
- **Design:** Extra-round pebble style with a new tally-marks logo. New app icon, splash screen and web icon to match (Dec 2026).
- **Motion:** screens slide in, lists and cards ease in one after another, and buttons spring under your finger.
- **Accessibility:** every text colour meets WCAG AA contrast, every input, switch and photo has a label a screen reader can read, tap targets are at least 32 points, and no text is smaller than 11 points. Checked with axe-core on every screen of the test flow.
- **Two kinds of habit**: yes/no (read 20 minutes) and count-up with a goal (8 glasses of water), each on chosen weekdays
- **Streaks**: current and best per habit, flame badges on the Today list, best active streak on the hero ring
- **Progress**: this week vs last week, perfect days, 7-day bars, a 14-week heatmap of every habit, and a 30-day ranking
- **Habit detail**: four stat cards, an editable "this week" strip (fix a missed log, even offline) and a 12-week heatmap
- **Offline-first sync** with a live status pill: Synced, Syncing, N to sync, Offline (saved on phone), or an error
- **Demo controls** on the Sync tab: an airplane-mode switch and a "log from another device" button, so anyone can watch sync happen
- **Home-screen widget** for iOS (SwiftUI) and Android (Jetpack Compose) showing today's progress, best streak and the next habit
- Haptics on every log, a success buzz when a habit is completed, dark theme, safe areas, deep-link-safe navigation

## How offline-first sync works
```
tap ──► local store (AsyncStorage) ──► UI updates instantly
            │
            └──► outbox [op, op, op]          (one op per changed habit or day)
                       │  when online: on reconnect, on app foreground,
                       │  800 ms after a change, and every 30 s
                       ▼
                 push(outbox) ──► cloud (last-write-wins by updatedAt)
                       │
                 pull(since cursor) ◄── changes from other devices
                       ▼
                 merge into local store, advance cursor, clear outbox
```
- Each change is an **operation** in an outbox, not a full copy, so a week offline uploads in one small batch
- The server keeps a **version counter**; the app pulls only what changed since its last cursor
- **Conflicts**: the same habit-day edited on two devices resolves to the newest edit (last write wins), and deletes are tombstones so they sync too
- Connectivity comes from `expo-network` (connected and internet reachable) combined with the demo switch

## Tech
| Layer | Choice |
|---|---|
| App | React Native 0.88, Expo SDK 58, TypeScript (strict) |
| Navigation | Expo Router (tabs, detail stack, modal editor) |
| Local data | AsyncStorage store with an operation outbox and sync cursor |
| Sync | Custom push/pull engine against a mock versioned server (swap in Supabase, Firebase or your own API) |
| Widgets | `expo-widgets` with `@expo/ui`: SwiftUI on iOS, Jetpack Compose on Android |
| Charts | react-native-svg progress ring, hand-built bars and heatmaps |
| Native APIs | expo-network, expo-haptics, expo-splash-screen |
| Builds | GitHub Actions APK workflow, EAS profiles, static web export |

## Project layout
```
src/
  app/            Expo Router screens: (tabs)/index, progress, settings · habit/[id] · edit
  components/     HabitRow, Ring, Heatmap, SyncPill
  lib/            store.tsx (state + sync engine), cloud.ts (mock server), seed.ts, dates.ts, widget.ts
  widgets/        TodayWidget.ios.tsx (SwiftUI) · TodayWidget.android.tsx (Compose)
```

## Run it
```bash
npm install
npx expo start          # Expo Go on Android or iPhone
npx expo start --web
```
Widgets need an installed build (the APK below or an EAS build); they do not run in Expo Go or on the web.

## Installable builds
- **Android APK**: `.github/workflows/android-apk.yml` builds one on every push to `main` (see the `latest-apk` release).
- EAS: `npx eas-cli@latest build -p android --profile preview`, or `-p ios` with an Apple Developer account.
- Web preview: `npx expo export -p web` (a `vercel.json` is included).

## Try it on any phone

Anyone can use the web version on an iPhone or Android phone, with nothing to install: open https://tally-habits-delta.vercel.app in Safari or Chrome, then tap **Share > Add to Home Screen** (iPhone) or **Install app** (Android). It then opens full screen from its own icon, like an installed app.

On Android you can also install the real app: download it from https://taje-app-downloads.vercel.app, open the file and tap **Install**.

## Expo Go on your own phones, with no computer running

`.github/workflows/expo-go.yml` publishes the app to your Expo account on every push to `main`, for Android and iPhone. It needs one repository secret, `EXPO_TOKEN`, an access token made at expo.dev under **Account settings > Access tokens**. Until that secret exists, the workflow does nothing.

After a run, open its summary on the **Actions** tab and scan the code for your phone with Expo Go (Android) or the Camera app (iPhone). Expo Go has to be signed in to the same Expo account, because since May 2026 it only opens your own projects.

## On an iPhone

The app is built for iOS as well as Android (bundle id in `app.json`). There is no Mac needed for either route.

**1. Free, for trying it out: Expo Go**

1. Install **Expo Go** from the App Store on the iPhone.
2. On a computer with Node.js, on the same Wi-Fi as the phone:
   ```bash
   npm ci
   npx expo start
   ```
3. On a physical iPhone, Expo Go only opens projects from the Expo account it is signed in to. So sign in to Expo Go with your Expo account, and run `npx expo login` with the same account on the computer before `npx expo start`.
4. Scan the QR code with the iPhone camera. The app opens in Expo Go and runs while the computer is on.

Expo Go is for the developer's own testing: it can't share the app with other people.

Everything works in Expo Go except the home-screen widget, which needs a full build (route 2), because Expo Go can't add widgets.

**2. A real installable iPhone app: EAS Build**

This needs a free Expo account and an Apple Developer Program membership (US$99 a year). Expo's free plan includes 15 iOS builds a month, built in Expo's cloud.

```bash
npm install -g eas-cli
eas login
eas init
eas device:create        # register the iPhone for test installs
eas build -p ios --profile preview
```

`eas build` asks you to sign in to your Apple developer account and creates the certificates. When the build finishes, open its link on the iPhone to install. For TestFlight or the App Store, use `--profile production` and then `eas submit -p ios`.

## Checks
`npm test` runs the unit tests, `npm run lint` and `npm run format:check` run ESLint and Prettier, and `npm run typecheck` runs TypeScript.
GitHub Actions runs all four on every push to main (the CI badge above).
