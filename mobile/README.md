# Ravnsouth mobile — 1.0.2 (build 11)

This dedicated mobile preparation branch is based on the exact website release commit `11333db3574a0e5f661f0e84e1e7bb1edf95cb6b`. It does not change the production Render website. Android and iOS share the app identifier `com.ravnsouth.repbook`; keep it unless an existing Apple App Store Connect record has a different confirmed identifier. Build 11 advances Android versionCode 10; verify the latest uploaded build before signing.

## Reproducible builds
Use Node 24, JDK 21, Android Studio with SDK 36/build-tools 36.0.0, and Xcode 26+ on macOS. From this branch:
```sh
cd mobile
python3 -m venv .venv
. .venv/bin/activate
pip install Pillow==13.0.0
npm ci
python stage-web.py
npx cap add android
npx cap add ios --packagemanager SPM
python prepare-native.py
npx cap sync
```
Run on an ungenerated directory; generated android/ios/www are not checked into Git.
Android: `cd android && ./gradlew :app:assembleDebug :app:bundleRelease`. The debug APK is for device tests; the release AAB must be signed with the registered upload key. Never commit the key or passphrase.
iOS: open `ios/App/App.xcodeproj` in Xcode 26+, select the company's Apple team and signing provisioning, archive for generic iOS device, then distribute to TestFlight. The unsigned CI archive is not an installable IPA. No signing credentials or store submissions are part of this branch.

## Scope
- Compact People directory with followers/following, member search, quick follow, profile links and privacy-aware online status. Soft-faded AI coach banner. Website release 1.0.2.
- Bundled local website assets (not a remote home-page iframe), paid programmes still locked, shared Supabase backend.
- All 65 custom emojis, transparent artwork, standalone enlargement and latest Wings design/toolbar.
- Native account emails and share links use https://ravnsouth.com/ instead of the app's local URL.
- Owner-only Stripe test checkout disabled in native builds. Update the outdated messaging disclaimer in this native snapshot.
- Native launcher retained from the earlier Android build; iOS uses the same emblem. Dark splash and existing purple glass site.
- Android target SDK 36, min API 24; iOS marketing version 1.0.2 and deployment target 15. Build number 11.

## Release gates (do not submit publicly yet)
- Apple TestFlight and Google Play testing first. Test the complete user experience on real devices (including iOS/Android photo/video picker, sign-in and email reset, messaging/delivery, all emojis, feed/comments, profile, account deletion, offline/reconnect, keyboard, permissions and safe-area layout).
- Social safety: Wings has direct-message reporting and blocking; the feed's existing age-concern action is not comprehensive public UGC reporting/moderation. Add in-app reporting for posts, comments, profiles and media, user-level blocking across community surfaces, objectionable-content filtering and an operational review/removal process. Agree community terms on registration; publish child safety standards and designate the safety contact. Verify implementation with test accounts. Do not certify these items before they are operational.
- Provide public privacy/support and account-deletion request URLs (the website currently provides profile deletion; verify the public request flow). Update privacy notices to cover private messages, message reports, media/identity, fitness journal, analytics and third-party processors. Complete Apple privacy questionnaire and Google Data safety + health apps/child safety declarations based on actual verified data flows, not guessing.
- Do not advertise locked subscriptions or AI as live. Use the stores' applicable billing rules if paid digital access launches. No actual payment link inside these beta builds.
- Apple rejects beta-only public submissions; submit public release only once placeholders/demo routes and safety issues are resolved. Native interface is a packaged Capacitor app; actual user utility and device experience must meet minimum-functionality review, not just a website wrapper.
- Set up organizational developer accounts as appropriate, sign with the correct team/upload key, prepare real screenshots, review/test credentials, target audience/age rating(s), listing, and contact. The app presently requires members to declare age 16+. Answer rating questions accurately; store ratings may differ. For newer Google personal accounts the 12 testers/14 days closed testing requirement may apply.
- No store approval is guaranteed.

## Store listing draft
Name: ravnsouth
Short description: Your fitness community, challenges and progress journal.
Description: Connect with a supportive fitness community through Repbook. Share posts, stories and reels, take part in Arena challenges, track progress in your Journal, celebrate your achievements and chat privately in Wings Messenger. Explore the Five Steps to Mentality and general fitness and nutrition information. Registration is free during beta. The planned public launch includes a one-time £4.99 UK registration fee for new accounts only. Existing accounts are exempt. Paid training and nutrition subscriptions are not yet available. Membership is intended for people aged 16 and over.
Suggested public privacy URL: https://ravnsouth.com/#/privacy (verify/update before submission).
Support URL: https://ravnsouth.com/#/contact.
Review credentials: create dedicated non-owner test accounts separately; never put real credentials in source.

This build uses member-billing for existing memberships. New purchases and Stripe redirects are disabled in the native package. Store billing and release signing are outstanding. The site snapshot is staged from the pinned commit, not the branch root.
