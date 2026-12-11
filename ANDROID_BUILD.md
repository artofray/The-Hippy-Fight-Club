# Hippy Fight Club — Android Build Guide (Capacitor)

Hippy Fight Club ships as a Capacitor 7 Android wrapper around the Vite + React web bundle (`dist/`), while keeping the desktop browser and Studio modes fully operational.

## What Is Included in the Android Release

- **Offline 1 vs CPU gameplay**: All 8 fighters (4 Hippies + 4 Villains), arena artwork, combat engine, and Web Audio procedural SFX are bundled locally inside the APK — no network connection or API key required.
- **Portrait & landscape support**: `android:screenOrientation="fullUser"` + `configChanges` prevent WebView reloads on rotation; the WarRoom HUD adapts automatically between portrait phones and landscape screens.
- **Immersive fullscreen**: Edge-to-edge cutout layout and sticky transient system bars (`MainActivity.java` + `@capacitor/status-bar`), toggleable in the Pause/Settings menu.
- **Optional haptics**: `@capacitor/haptics` (with `navigator.vibrate` browser fallback) triggers on punches, heavy kicks, blocks, finisher beats, and KOs. Toggleable in Pause/Settings.
- **Independent volume controls**: Master, Combat Hits, Bell & Crowd, and Finisher volume sliders plus Mute, persisted in `localStorage`.
- **Pause menu & Android Back button**: Hardware back opens/closes the Pause menu during matches (Resume, Rematch, Fighter Select, Settings) instead of abruptly closing the app.

---

## Option 1: Download Automated Debug APK from GitHub Actions (No Local SDK Needed)

Every push or PR triggers [.github/workflows/android-debug-apk.yml](.github/workflows/android-debug-apk.yml):

1. Open the repository's **Actions** tab on GitHub and click the latest **Android Debug APK** run.
2. Download the **`hippy-fight-club-debug-apk`** artifact (`hippy-fight-club-debug.apk`).
3. Transfer the APK to your Android phone (or install via USB with `adb install -r hippy-fight-club-debug.apk`) and allow installation from unknown sources if prompted.

---

## Option 2: Build the Debug APK Locally

### Prerequisites

- **Node.js 22+** (LTS) and **Bun** (or `npm`)
- **JDK 21** (e.g., Eclipse Temurin 21 or OpenJDK 21)
- **Android SDK** (API Level 35 / Build-Tools 35) with `ANDROID_HOME` (or `ANDROID_SDK_ROOT`) set

### One-Command Debug APK Build

```bash
bun install --ignore-scripts
npm run android:apk:debug
```

This runs:
1. `vite build` (bundles offline assets into `dist/`)
2. `npx cap sync android` (copies `dist/` and syncs `@capacitor/app`, `@capacitor/haptics`, `@capacitor/status-bar`)
3. `cd android && ./gradlew assembleDebug`

Output APK path:
```text
android/app/build/outputs/apk/debug/app-debug.apk
```

### Install to a Connected Android Device

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

### Open in Android Studio

```bash
npm run android:sync
npm run android:open
```

---

## Browser & Studio Mode (Unchanged)

```bash
npm run dev    # Runs Express + Vite dev server (Fight Mode + Roster Studio)
npm run lint   # TypeScript typecheck
npm run test   # Unit tests (combat engine + audio/settings mixer)
npm run build  # Production web bundle
```
