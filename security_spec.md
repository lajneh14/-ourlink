# Security Specification (Phase 0)

## 1. Data Invariants
1. Default-deny catch-all (`match /{document=**} { allow read, write: if false; }`) rejects any unlisted path.
2. Public anonymous visitors may ONLY read `/portal_state/live` (`allow get: if true; allow list: if false`) and `/test/connection`, and submit bounded, monotonic non-resetting telemetry increments on `/portal_state/analytics`.
3. Every admin-sensitive path (`/portal_admin/accounts`, `/portal_state/draft`, `/portal_state/analytics` reads, `/portal_snapshots/{snapId}`, `/portal_logs/{logId}`) requires verified Firebase authentication (`request.auth != null && request.auth.token.email_verified == true`) plus explicit admin identity verification (`isCloudAdmin()`).
4. `/admins/{adminId}` RBAC grant documents are strictly owner-only (`isOwnerEmail()` checking both verified email and `email_verified == true`) with self-read for verified users on their own `/admins/{uid}` document.
5. Document IDs for `/admins/{adminId}`, `/portal_snapshots/{snapId}`, and `/portal_logs/{logId}` must match `^[a-zA-Z0-9_\-]+$` with max length 128.
6. Every write must satisfy strict `keys().hasAll(...)` and `keys().hasOnly(...)` schema validation and bounded `.size()` constraints to reject shadow fields (`isAdmin`, `bypass`, `hacked`) and resource bloat payloads.
7. Audit logs are append-only (`create` allowed only to verified cloud admins; `update` and `delete` permanently denied).

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. Unauthenticated `get` on `/portal_admin/accounts` -> DENIED (`isCloudAdmin()`).
2. Unauthenticated `get` on `/portal_state/draft` -> DENIED (`isCloudAdmin()`).
3. Email spoofing with owner email and `email_verified: false` -> DENIED (`isVerifiedUser()` requires `email_verified == true`).
4. Unauthenticated write to `/portal_state/live` -> DENIED (`isCloudAdmin()`).
5. Non-owner write to `/admins/attackerUid` with `{ role: "master_owner" }` -> DENIED (`isOwnerEmail()`).
6. Write to `/portal_state/live` with extra shadow key `hacked: true` -> DENIED (`hasOnly`).
7. Reset `/portal_state/analytics` `totalVisits` downward (`totalVisits: 0`) by unauthenticated user -> DENIED (`isBoundedAnalyticsIncrement`).
8. Write to `/portal_state/analytics` with `downloadsCount: -5` -> DENIED (`>= 0`).
9. Write to `/portal_admin/accounts` with `users` size > 50 or shadow field `bypass: true` -> DENIED (`.size()` / `hasOnly`).
10. Create `/portal_snapshots/bad$id!` with invalid ID characters -> DENIED (`isValidId`).
11. Update existing `/portal_logs/log1` -> DENIED (`allow update: if false`).
12. Delete `/portal_state/live` or read unknown path `/secret/leak` -> DENIED (`allow delete: if false` / catch-all deny).
