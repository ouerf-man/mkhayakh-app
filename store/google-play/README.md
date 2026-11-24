# Google Play release — owner steps (D-050)

Everything in this folder is ready except what needs your accounts and keys. Darija in `*/listing.md` and the new Android copy are drafts for your approval.

| File | Use |
|---|---|
| `ar/`, `fr/`, `en/listing.md` | Title (≤ 30), short description (≤ 80), full description (≤ 4000) |
| `<lang>/screenshots/01–06.png` | Phone screenshots, 1080 × 1920 (9:16), real Android emulator captures (`npm run store:play`) |
| `icon-512.png` | Hi-res icon (`npm run store:logo`) |
| `feature-graphic-1024x500.png` | Feature graphic (`npm run store:images`) |
| `data-safety.md` | Data safety answers and the sensitive permissions |
| `fgs-declaration.md` | Foreground service (special use) declaration and the video to record |

1. **Upload key (once):** `keytool -genkeypair -v -storetype PKCS12 -keystore ~/keys/mkhayakh-upload.p12 -alias upload -keyalg RSA -keysize 2048 -validity 10000`. Keep it outside the repo; back it up (password manager + an offline copy). With Play App Signing a lost upload key can be reset, but it takes days.
2. **`~/.gradle/gradle.properties`** (never in the repo):
   ```
   MKHAYAKH_UPLOAD_STORE_FILE=/Users/<you>/keys/mkhayakh-upload.p12
   MKHAYAKH_UPLOAD_STORE_PASSWORD=…
   MKHAYAKH_UPLOAD_KEY_ALIAS=upload
   MKHAYAKH_UPLOAD_KEY_PASSWORD=…
   ```
   `plugins/withAndroidSigning.js` signs release builds with it; without it the `.aab` is debug-signed and Play refuses it.
3. **Build:** `npx expo prebuild --platform android --clean && cd android && ./gradlew bundleRelease` → `android/app/build/outputs/bundle/release/app-release.aab`. Check the signer: `keytool -printcert -jarfile android/app/build/outputs/bundle/release/app-release.aab` must show your upload key, not `CN=Android Debug`. Each new upload needs a higher `android.versionCode` in `app.json`.
4. **Play Console:** create the app (default language Arabic `ar`, app, free), enable Play App Signing (default), upload the `.aab` to **Closed testing**.
5. **Store listing:** texts from `<lang>/listing.md` (add French `fr-FR` and English `en-US` translations), `icon-512.png`, `feature-graphic-1024x500.png`, phone screenshots from `<lang>/screenshots/`. Category: Health & Fitness (or Productivity). Contact email: contact@ouerfelli-raed.com. Privacy policy: https://ouerf-man.github.io/mkhayakh/privacy/.
6. **App content:** privacy policy, ads = no, app access = all features available without login, content rating questionnaire (no violence, no user content, no purchases), target audience 13+, data safety from `data-safety.md`, foreground service declaration from `fgs-declaration.md` + video link, government app = no, financial features = none, health = not a medical app.
7. **Closed test:** a personal developer account created after November 2023 must run a closed test with **at least 12 testers opted in for 14 days in a row** before you can apply for production. Add testers by email list or Google Group, share the opt-in link, keep the build installed; then Dashboard → Apply for production.
8. **Production review:** answer the production questions (how testers were recruited, feedback, what changed), then roll out.
