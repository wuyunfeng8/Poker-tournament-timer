# Poker Tournament Timer TV

Android TV APK shell for the React poker tournament timer.

This project packages the built web app into a native Android TV WebView. The TV app is landscape, fullscreen, keeps the screen awake, and loads the TV-specific React entry at `?platform=tv`.

The TV UI is a separate remote-first flow, not a scaled copy of the desktop web UI. It includes setup, live timer, blind structure, and race control screens.

## Remote Keys

- Direction keys: move the visible focus between buttons and list rows
- OK / Enter / Play-Pause: activate the selected control
- Back / Escape: return to the previous TV screen, or pause from the live screen

TV screens:

- Setup: choose preset structure, start level, level duration, break interval, break duration, and sound
- Live timer: large clock, current blind, next blind, primary controls
- Blind structure: scrollable level list, current level highlight, direct jump to a selected level
- Race control: pause or resume, skip level, add or subtract time, open structure, reset

## Build

Prerequisites:

- Android Studio
- JDK 17
- Android SDK with API 35 or newer

From the repository root:

```bash
bash tv-android/scripts/sync-web.sh
```

Then open `tv-android` in Android Studio and build:

```bash
gradle :app:assembleDebug
```

If you do not have system Gradle installed, use Android Studio:

```text
Build > Build Bundle(s) / APK(s) > Build APK(s)
```

The debug APK will be generated at:

```text
tv-android/app/build/outputs/apk/debug/app-debug.apk
```

The repository workflow can also copy the installable debug APK to:

```text
tv-android/apk/PokerTimerTV-debug.apk
```

Install it on an Android TV or TV box:

```bash
adb install -r tv-android/apk/PokerTimerTV-debug.apk
```

## Notes

- The web bundle is copied into `app/src/main/assets/web`.
- `vite.config.ts` uses `base: "./"` so local Android assets load correctly.
- The APK currently runs fully local on the TV. Phone-to-TV control can be added later with WebSocket or realtime room sync.
