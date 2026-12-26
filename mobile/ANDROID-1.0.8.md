# Ravnsouth Android 1.0.8, build 15 — internal test candidate
This isolated Android branch starts from the signed Android build 14 source.
It stages the immutable approved website release `07b771f0f34c364fc4f8c75e5f86882325cc6984`.
Android versionCode 15 is the next known Android code following 14, independent of iOS build 17.
Existing package ID (com.ravnsouth.repbook), Supabase authentication/storage
and account data, existing Google Play billing bridge, backend verification,
one-time Repbook access policy, and owner-provided upload signing key are retained.

## Changes and checks
- Website 1.0.8: verification/resend, owner directory, compact profile layouts, Journal CTA.
- Google Play purchase buttons map to each of the five subscription products and use only the
  native Google Play adapter. Catalogue refresh works on SPA navigation; unavailable products
  are disabled with no fallback into coaches. Pending purchases block duplicate attempts,
  restore checks verified backend receipts, and no Stripe payment is called on device.
- Existing accounts: deduplicate parallel login callbacks, preserve cached member state,
  avoid optional owner/award RPC failures blocking login and send recovery links to HTTPS.
- Android-only safe-area handling for status/navigation bars, coach back target,
  responsive portrait/landscape headers and non-interfering pull-to-refresh.
  Pull reads existing data without reauth, award claims, checkout or deleting drafts.
- Account and bell notification settings, Android permission and local opt-in activity
  notification. Does not implement remote/background push notifications.
- Android-only public content rules, reporting and posting attestation retained.
- Offline unit and mocked Chromium UI regressions, Google Play receipt verification unit tests,
  compiled APK/AAB validation, and verified existing upload certificate signing.

## Release gate
Workflow publishes GitHub artifacts only; it never changes Play Console tracks, moves a release,
charges a user or submits an app for review. No iOS, web or database modification.
Before any store release, confirm versionCode 15 is unused in Play Console, install the APK
or use the signed AAB in internal testing, and run physical Android phone/tablet checks for
system bars, back, keyboard and permission allow/deny. Test all five actual products,
£19.99 Premium UK monthly price, existing/grandfathered access and one-time £4.99 Repbook access,
cancelled/pending/restored/verified purchases and server entitlement status with a Google license
tester. No production billing change or real customer purchase is authorized by build preparation.
