# Mirror-HR Android app: roadmap

Decided on 19 Dec 2026: Android only first, all roles, wrap the existing ERP with Capacitor.
Skills for this work: `.claude/skills/mirrorhr-app-ui-ux`, `.claude/skills/mirrorhr-android-developer`.

| Step | What we do | What you will see |
|---|---|---|
| 1 | Make the ERP phone-ready (install icon, offline shell, phone layout fixes) | ERP installs from Chrome to the home screen |
| 2 (done) | Capacitor shell, build the Android project | APK: https://github.com/sayedafzalali88-netizen/LV-People/releases/tag/android-latest |
| 3 | Camera, GPS, push notifications, biometric, PDF download | Selfie punch, notifications, fingerprint |
| 3b | **Employee tracking (GPS)**: Admin On/Off per person, route kept offline, live map, day report, guard rounds (`docs/discussion/mockup-tracking.html`, `pending-work.md` A1) | Route, km, steps, stops per day |
| 4 | Phone screens: bottom bar, Home, offline queue | Mockups first, then the app |
| 5 | Security review | Checklist signed off |
| 6 | Play Store: account, signing, listing, testing track | App in internal testing, then live |
| 7 | After launch: crashes, updates | Monthly check |

You approve a mockup before every screen, and every server (SQL) change before it goes live.
