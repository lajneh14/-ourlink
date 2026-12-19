# Security Summary

**Reviewed Files**: 24
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Open Database Rules | `firestore.rules` | 107–148 | Unauthenticated visitors could read admin account records, unpublished drafts, snapshots, and audit logs, or write to live portal content. | High | Fixed | Restricted all admin collections, draft edits, analytics, snapshots, logs, and live-content writes to verified Firebase Auth admins via `isCloudAdmin()` and `isOwnerEmail()` with verified email enforcement. |
| Hardcoded & Plaintext Passwords | `src/data/initialData.ts`, `src/types.ts`, `src/services/db.ts` | 1–42 | Default admin credentials were shipped in source code and synced in plaintext (`plainPassword`) in Firestore and `localStorage`. | High | Fixed | Removed hardcoded passwords and `plainPassword`, enforced per-user salted `PBKDF2-SHA256` (120,000 iterations) hashing via Web Crypto API, and encrypted sensitive local cache records with `AES-256-GCM`. |
| Unencrypted Admin Cache & UI Exposure | `src/components/AdminDashboard.tsx` | 2980–3086 | Stored credentials could be toggled visible in plain text and exported in backups; random password generation used `Math.random()`. | High | Fixed | Removed password-hash disclosure, added hashed password-reset inputs with an 8-character minimum, replaced `Math.random()` with `crypto.getRandomValues` rejection sampling, and redacted hashes from general exports. |
| Unsafe Dynamic Links & SVG Uploads | `src/utils/sanitizeUrl.ts`, UI components | 1–48 | Dynamic resource links, image sources, and attachment downloads did not block script/SVG URI schemes (`javascript:`, `data:image/svg+xml`). | Medium | Fixed | Added `sanitizeExternalUrl`, `sanitizeImageUrl`, and `sanitizeDownloadDataUrl` across all link and image sinks and blocked SVG uploads in the admin file picker. |
| Prototype-Key Injection & Rate Limiting | `src/utils/cryptoSecurity.ts`, `src/components/AdminLoginModal.tsx`, `src/components/MasterLoginModal.tsx` | 1–95 | JSON imports parsed untrusted files without size limits or key filtering, and login modals had no progressive brute-force cooldown. | Medium | Fixed | Added `safeJsonParse` + `stripDangerousKeys`, a 5MB JSON import limit, progressive login lockout cooldowns, verified Google admin login, and 30-minute idle auto-logout. |
| Dependency Advisories & Production Build Exposure | `package.json`, `vite.config.ts`, `index.html`, `vercel.json` | 1–50 | `vite` and `esbuild` had known advisories (`bun audit`), and production builds did not explicitly disable sourcemaps or strip comments. | Medium | Fixed | Upgraded `vite` (`^6`) and `esbuild` (`^0.25.0`) to 0 vulnerabilities across 462 packages, disabled production sourcemaps, hashed bundle names, and enforced security/referrer headers. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Cloud Access Control | `firestore.rules` | Uses a default-deny catch-all, requires verified email (`email_verified == true`) and explicit admin allowlisting for all writes and private reads, and validates exact field schemas (`hasAll`/`hasOnly`) and size bounds. |
| Password Storage & Verification | `src/utils/cryptoSecurity.ts`, `src/services/db.ts` | Derives 256-bit hashes with `PBKDF2-SHA256` (120,000 iterations) and random 16-byte salts, verifying with constant-time XOR byte comparison. |
| Browser Local Storage Encryption | `src/utils/cryptoSecurity.ts`, `src/services/db.ts` | Encrypts sensitive account, backup, draft, snapshot, and audit-log payloads in `localStorage` using `AES-256-GCM` with random 12-byte IVs. |
| Session & Brute-Force Protection | `src/services/securityGuard.ts`, `src/App.tsx` | Enforces progressive temporary lockouts after repeated failed admin logins and signs out inactive admin sessions after 30 minutes. |
| Build & Transport Hardening | `vite.config.ts`, `vercel.json`, `index.html` | Disables sourcemaps, removes debug statements and comments, sets `no-referrer`, `nosniff`, `Permissions-Policy`, `Strict-Transport-Security`, and `same-origin-allow-popups`. |

## PoC Verification

### Unauthenticated Access to Admin Accounts & Drafts
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Cloud Authorization |
| Impact | High |
| Affected File | `firestore.rules:188-198` |
| Test Scenario | Unauthenticated `get` request to `/portal_admin/accounts` or `email_verified: false` write to `/portal_state/live` |

#### How It Was Fixed
Locked all sensitive admin, draft, analytics, snapshot, and audit log paths behind `isCloudAdmin()`, which requires a non-null Firebase session, verified email (`email_verified == true`), and owner email or `/admins/{uid}` allowlist entry.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request targets `/portal_admin/accounts` without verified Firebase Auth | Evaluated by `match /portal_admin/accounts` |
| 2 | `isCloudAdmin()` evaluates `isOwnerEmail() \|\| (isVerifiedUser() && exists(...))` | Evaluates to `false` |
| 3 | Catch-all default deny applies | **Blocked (`PERMISSION_DENIED`)** |

#### Conclusion
**Fix Verified** - Neither anonymous visitors nor unverified email tokens can read admin credentials or alter published portal content.

### Script URI Injection in Portal Links & Images
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe Link / URI Handling |
| Impact | Medium |
| Affected File | `src/utils/sanitizeUrl.ts:12-30` |
| Test Scenario | Malicious resource URL `javascript:alert(document.domain)` or image `data:image/svg+xml,<svg onload=alert(1)>` |

#### How It Was Fixed
Every dynamic anchor `href` and image `src` passes through `sanitizeExternalUrl`, `sanitizeImageUrl`, or `sanitizeDownloadDataUrl`, rejecting unsafe schemes before React binds DOM attributes.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Payload `javascript:alert(document.domain)` enters link rendering in `CategoryDetailView.tsx` or `App.tsx` | Passed into `sanitizeExternalUrl` |
| 2 | Protocol whitelist allows only `https:`, `http:`, `mailto:`, `tel:`, or safe `/` paths | Rejects `javascript:` and falls back to `#` |
| 3 | React binds safe fallback `#` instead of script scheme | **Handled Safely** |

#### Conclusion
**Fix Verified** - Executable URI schemes cannot reach rendered links, images, or file downloads.

### Plaintext Credential & Prototype Key Poisoning on Import
#### Summary
| Field | Value |
|---|---|
| Issue Type | Plaintext Credential Storage / Unsafe JSON Parsing |
| Impact | High |
| Affected File | `src/utils/cryptoSecurity.ts:103-140`, `src/services/db.ts:972-1017` |
| Test Scenario | Malicious JSON import containing `{"__proto__": {"isAdmin": true}}` or plaintext passwords |

#### How It Was Fixed
`safeJsonParse` recursively strips `__proto__`, `constructor`, and `prototype` keys before processing, `AdminDashboard.tsx` rejects files over 5MB, and `db.importUserAccounts` hashes non-hashed passwords with `PBKDF2-SHA256` while excluding any plaintext password field.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Imported JSON arrives in `AdminDashboard.tsx` `onChange` handler | Checked against 5MB size cap and parsed via `safeJsonParse` |
| 2 | `stripDangerousKeys` drops `__proto__`, `constructor`, and `prototype` | Prototype keys removed |
| 3 | `db.importUserAccounts` validates roles and hashes credentials via `hashPassword` before `AES-256-GCM` encryption | **Handled Safely** |

#### Conclusion
**Fix Verified** - Untrusted JSON imports cannot pollute object prototypes or store unencrypted plaintext credentials.
