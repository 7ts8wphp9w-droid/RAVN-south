# iOS-only Ravnsouth 1.0.8 build 16 release candidate

Base: previous iOS StoreKit build 14. Web assets: exact main commit
`07b771f0f34c364fc4f8c75e5f86882325cc6984` (website 1.0.8).
Bundle identifier, Supabase project, local origin/storage keys, signing team and
existing server entitlement checks are retained. No Android build, database migration,
production web deployment, customer account changes, payment setting changes or Stripe checkout.

## Regression plan and release gate

Only the signed TestFlight candidate may be uploaded by this workflow. It must not be
selected/submitted for App Review until ALL of the following checks have been recorded.

| Issue | Candidate change | Before public submission |
|---|---|---|
| Subscription routes | SPA route event refreshes native catalogue; all five plans use StoreKit; no fallback to coaches, no duplicate sign-up charge, fail closed, restore | Test actual App Store Connect products, UK Premium £19.99/month, Apple sandbox purchase, cancel, pending, restore, membership access and no repeated fee; verify production billing readiness |
| Existing sign-in | Deduplicated auth callbacks and explicit login session; optional owner/badge RPC errors no longer block member load; secure email links to website | Use dedicated existing test member, sign in/relaunch/recovery, verify that progress/messages/trophies are unchanged; do not use customers' credentials |
| Apple payment | No payment configuration modifications; provider verification remains server-side | Account Holder checks Apple Sales and Trends / Payments and Financial Reports and nominated Monzo settlement; compare privately (not in public CI logs). Stripe is separate |
| Safe areas | iOS viewport fit + safe-area CSS, responsive headers and coach target | Real iPhone: notch/status bar, keyboard, bottom home indicator, portrait and landscape, small and large phone; iPad if supported |
| Outdated version | Immutable website 1.0.8; iOS marketing version 1.0.8 build 16 | Confirm signed archive and installed TestFlight app show 1.0.8, verification screen and updated owner directory |
| Notification settings | General Settings + bell, native iOS permission and per-member local preference | Real device allow/deny, on/off, iOS settings, account switch and actual local activity alert. Background push is not claimed; existing bell remains usable |
| Coach back | Visible 48px button links to coaching hub | Tap both coach back buttons on real iPhone, verify route and no overlap |
| Journal CTA | Pulled directly from 1.0.8 | Verify smoked-glass Journal opens Journal from homepage |

Offline UI and unit tests use mock identities, mock backend, mocked StoreKit and
synthetic device permission state; no customer records, real purchases or writes.
The native build is compiled/signed by GitHub Actions only. A passing automated
test is not a substitute for real iPhone/TestFlight and Apple/Monzo sign-off.

## Build 16 follow-up to real iPhone TestFlight feedback

Build 15 screenshots showed the shared Ravnsouth banner covering the page back button on Nutrition and AI coaching. Body padding already reserves the iOS safe area; the relative header applied the inset again and visually overlaid in-flow content. Keep the banner in normal flow at its natural position. Added back hit-testing and route-navigation checks across 11 routes and five phone/tablet safe-area layouts. Build 16 retains the owner's authorised encryption classification from build 15; no encryption, payment, authentication, backend, website, customer-data or Android changes. Repeat these checks on the physical iPhone before considering App Review.

## Build 17 — physical-device feedback: missing pull to refresh

Version 1.0.8, build 17. Based on the signed build 16 candidate; owner reported
the previous UI fixes looked fine but a downward pull at the top did not refresh.
The iOS bundle now recognises a deliberate vertical pull and shows a safe-area
status indicator. It reads existing feed, Journal, membership and messaging data
without reloading the WebView, restarting login, claiming daily/hidden rewards,
purchasing, restoring or submitting a form. Editing, dialogs, offline state,
scroll position, duplicate gestures and navigation/account changes guard the
refresh; chat history is refreshed without replacing the composer or sending a
read receipt. Coach chat stays intact. Static local screens remain local.
Retest on a real iPhone, including draft and scroll protection, Repbook, Journal,
Wings, membership and the existing shared-header regression. All earlier release
gates (including sandbox purchase/restore, entitlement, production readiness and
private Apple/Monzo settlement verification) remain mandatory. No App Review
selection/submission; no Android, live website, schema, auth/payment configuration
or customer-data changes.
