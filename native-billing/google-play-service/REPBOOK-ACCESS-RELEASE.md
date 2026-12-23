# Repbook one-time purchase — Android candidate only

The proposed Play product is `com.ravnsouth.repbook.access`; permanent buy option `permanent-access`. Free app download; UK price GBP 4.99 once, never consumed, not a subscription. Exact price and quantity are checked from the Google catalogue. The individual optional memberships remain separate. No new Apple or Stripe products are created or altered.

The verifier tests are **not** payment or deployment tests. This module deliberately is not wired into a public endpoint or checkout yet.

Release gates:
- Sign and upload Android AAB to internal testing. Register the permanent one-time product, disable multi-quantity, register monthly products separately.
- Provision narrowly scoped Publisher service account and secure token encryption; configure and validate signed RTDN and voided/refunded one-time notifications.
- Implement a service-only transactional checkout reservation (one per member across Stripe, Apple and Google), under the same member lock as receipt writes. Before opening Play checkout, atomically verify the authenticated account's shared access status (required, unpaid, not grandfathered, no entitlement, no other checkout). Use its unique attempt ID as Google's obfuscated profile binding. Keep uncertain attempts locked until reconciled; never silently open another checkout. Persist opaque purchase tokens encrypted, not in logs.
- Wire the native INAPP product lookup, purchase and restore into the gateway; reject unavailable prices and require server-issued reservation before any launch. Implement server handling for cancelled/refunded and consumed receipts. No activation before successful receipt persistence and acknowledgement. Keep sandbox and production separate. Test returning paid and grandfathered members, concurrent providers, interruption, pending, restore on another device, and refund.
- Do not enable production or change shared launch_at until all client, database, integration, store, account access, and policy gates are verified. Do not change existing Apple review.
