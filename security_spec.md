# Security Specification (Phase 0)

## 1. Data Invariants
1. Document IDs for `/portal_snapshots/{snapId}` and `/portal_logs/{logId}` must match `^[a-zA-Z0-9_\\-]+$` with max length 128.
2. Live, Draft, Analytics, and Accounts documents live at exact singleton document paths (`/portal_state/live`, `/portal_state/draft`, `/portal_state/analytics`, `/portal_admin/accounts`) with collection listing forbidden (`allow list: if false`).
3. Every write must satisfy strict `keys().hasAll(...)` and `keys().hasOnly(...)` checks to block shadow fields (`isAdmin`, `evilField`, etc.).
4. Every string and list property enforces bounded `.size()` limits to prevent document bloat / denial-of-wallet payloads.
5. Audit logs are append-only (`create` allowed, `update` and `delete` denied).

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. Write to `/portal_state/live` with extra shadow key `hacked: true` -> DENIED (`hasOnly`).
2. Write to `/portal_state/live` missing required `config` -> DENIED (`hasAll`).
3. Write to `/portal_state/live` with `updatedBy` length > 100 -> DENIED (`.size()`).
4. Write to `/portal_state/live` with `categories` size > 100 -> DENIED (`.size()`).
5. Write to `/portal_state/analytics` with negative `totalVisits: -5` -> DENIED (`>= 0`).
6. Write to `/portal_admin/accounts` with `users` size > 50 -> DENIED (`.size()`).
7. Write to `/portal_admin/accounts` with shadow field `bypass: true` -> DENIED (`hasOnly`).
8. Create `/portal_snapshots/bad$id!` with invalid ID characters -> DENIED (`isValidId`).
9. Create `/portal_snapshots/snap1` with `label` length > 200 -> DENIED (`.size()`).
10. Update existing `/portal_logs/log1` -> DENIED (logs immutable).
11. Delete `/portal_state/live` -> DENIED (`allow delete: if false`).
12. Read/write unknown collection `/secret/leak` -> DENIED (default-deny catch-all).
