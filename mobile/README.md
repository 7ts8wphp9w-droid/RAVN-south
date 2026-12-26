# Ravnsouth Android — 1.0.8 (build 15)
This is an Android-only internal testing candidate. See [Android release notes and gate](ANDROID-1.0.8.md).
The packaged local website assets are pinned to the approved 1.0.8 commit in
`stage-web.py`. The app ID remains com.ravnsouth.repbook. It does not deploy
the website, modify the live database, publish a Google Play release or build iOS.

## Build
Node 24, JDK 21, Android SDK 36/build-tools 36.0.0. From a clean checkout
with all Git history, use:
```sh
cd mobile
python3 -m venv .venv
. .venv/bin/activate
pip install Pillow==13.0.0
npm ci
python stage-web.py
npx cap add android
python prepare-store-billing.py
node tests/android-unit.cjs
npm install --no-save --package-lock=false playwright@1.58.2
npx playwright install chromium
node tests/android-release.cjs
npx cap sync android
cd android
./gradlew :app:assembleDebug :app:bundleRelease
```
The APK is for testing and AAB is signed only by the existing owner-provided
upload key after validation (see the dedicated Android 1.0.8 CI workflow).
Never commit the upload key or passphrase.
Confirm Play Console versionCode and complete physical-device and real
Google Play license-test purchase/restore checks before public review.
