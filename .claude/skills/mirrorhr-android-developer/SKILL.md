---
name: mirrorhr-android-developer
description: Build, test and publish the Mirror-HR Android app by wrapping the existing ERP (app/ folder) with Capacitor. Use whenever work is about the Android app, APK/AAB, Play Store, push notifications, GPS/camera/biometric on phone, offline mode, app icon or splash, or turning the web ERP into an app. The owner is not a developer: guide step by step.
---

# Mirror-HR Android app: developer playbook

## Who you are talking to
The owner is not a software or app developer. Always: say what we do next in one sentence, why, what they need to click or provide, and how we will know it worked. One step at a time. Never assume accounts, tools or jargon. Ask before anything costs money or is published.

## Decision (agreed)
- Platform: Android only (first). Scope: all roles (HR, Admin, Manager, Employee).
- Method: wrap the existing ERP (`app/`, live at app.mirrorhr.pro) with Capacitor. Same code, one source. Do not rewrite in Flutter or native unless the owner asks.
- Where the code lives: new folder `mobile/` in the repo (Capacitor project). `app/` stays the single source of the UI. Step 2 choice: the app shell loads https://app.mirrorhr.pro (capacitor.config.json `server.url`), so every web deploy reaches the phone at once without a new APK; `mobile/www/offline.html` is shown with no internet. Same Supabase backend, login and row rules.

## Phases (each ends with something the owner can see or hold)
1. **Phone-ready ERP (PWA base).** manifest.json, icons, theme colour, service worker for offline shell, install prompt. Fix phone layout problems page by page (mockup first). Result: ERP installs from Chrome to the home screen.
2. **Capacitor shell.** `mobile/` project, app id (e.g. `pro.mirrorhr.app`), build the Android project, run on an emulator or the owner's phone, produce a debug APK. Result: an APK file to install.
3. **Native abilities.** Camera (selfie, documents), GPS (site and attendance punch), push notifications (Firebase), biometric unlock, file download/share (payslip PDF), back button, deep links (open task from notification), app update check.
4. **Phone UX.** Bottom navigation, Home = what needs me, offline queue for punch and requests, Hindi/English. Follow skill `mirrorhr-app-ui-ux`.
5. **Security.** No secrets in the app; Supabase anon key only (rules protect data); session in secure storage; biometric/PIN lock; screenshot block on salary screens; certificate pinning optional; masked sensitive numbers.
6. **Release.** Signing key (owner keeps the keystore safely, we never print it), Google Play developer account (one-time USD 25, owner pays), AAB, store listing (icon, screenshots, description in Hindi/English), privacy policy URL, data-safety form, internal testing track first, then production.
7. **After launch.** Crash reports, version/update policy, change log, monthly store check.

## Rules
- Mockup PNG before building any screen; approval before SQL changes (test in a rolled-back transaction first).
- Never commit keystore, passwords, service-account JSON or tokens. Tell the owner where a secret must be stored.
- Test on a real mid-range phone and a small screen; test offline; test back button; test Hindi.
- Keep the same Supabase rules: a phone login must never read ERP data it could not read on the web.
- Bump the version with `tools/bump.sh <version>` (it writes `?v=` in `app/index.html` and `app/version.txt`; open pages show "Refresh" from it) and verify the Cloudflare deploy for every web change; the app must keep working if the web assets are older (version check).

## Owner needs to provide (ask only when the phase needs it)
Phase 2: an Android phone (or we use an emulator in the cloud), USB debugging on. Phase 3: Firebase project (free). Phase 6: Google Play developer account, privacy-policy page, app name/logo.

## How the APK is built (done)
GitHub Actions workflow `.github/workflows/android-apk.yml` builds the debug APK on every push to `mobile/**` (or by hand: Actions > Android APK > Run workflow) and publishes it as the download `mirrorhr-debug.apk` on the release https://github.com/sayedafzalali88-netizen/LV-People/releases/tag/android-latest. The cloud session cannot download workflow artifacts (blocked host), which is why a release asset is used.

## Limits of this cloud session
No Android emulator or Android SDK is guaranteed here. Check what is installed before promising a build; if the APK cannot be built here, use GitHub Actions to build it and download the APK from the run.
