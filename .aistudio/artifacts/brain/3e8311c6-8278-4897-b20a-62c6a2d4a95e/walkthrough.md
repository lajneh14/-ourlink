# Security Summary

**Reviewed Files**: 12 (`src/utils/cryptoSecurity.ts`, `src/services/firebase.ts`, `src/services/db.ts`, `src/services/securityGuard.ts`, `src/utils/sanitizeUrl.ts`, `src/components/AdminLoginModal.tsx`, `src/components/MasterLoginModal.tsx`, `src/components/AdminDashboard.tsx`, `src/App.tsx`, `index.html`, `vite.config.ts`, `firestore.rules`)
**Issues Resolved**: 7

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Google & Email Admin Login | `src/components/AdminLoginModal.tsx`, `src/components/MasterLoginModal.tsx`, `src/components/AdminDashboard.tsx`, `src/services/firebase.ts`, `src/services/db.ts` | Multiple | Admin login modals, dashboard banner, and client bundle referenced Google Sign-In and an owner email address. | Medium | Fixed | Removed all Google Sign-In buttons, providers, email references, and `OWNER_ADMIN_EMAIL` from the client bundle; admins now authenticate exclusively with username and password. |
| Raw Encryption Key Storage | `src/utils/cryptoSecurity.ts` | 110–156 | The browser AES-256-GCM key was stored as base64 in `localStorage` and failed open to plaintext if encryption errored. | High | Fixed | Moved the AES-256-GCM key to a non-extractable `CryptoKey` inside IndexedDB (`extractable: false`), bound ciphertexts to each storage slot with AAD (`enc_v2$`), failed closed without writing plaintext, encrypted analytics, and removed the legacy raw key after migration. |
| Password Hash Strength & Timing | `src/utils/cryptoSecurity.ts`, `src/services/db.ts` | 17, 704 | Password hashing used 120,000 PBKDF2 iterations and exited early when a username did not match. | Medium | Fixed | Upgraded new hashes to `pbkdf2_v2$` (310,000 iterations, OWASP recommendation) with automatic upgrade on login while preserving `pbkdf2_v1$` compatibility, constant-time username equality, length caps, and dummy derivation on failed lookups. |
| Master Setup Re-Entry | `src/services/db.ts`, `src/components/MasterLoginModal.tsx` | 1244, 102 | Calling `setupMasterAccount` could overwrite an already configured `master_owner` account. | High | Fixed | Added a hard lock in `setupMasterAccount` rejecting setup whenever `isMasterConfigured()` is already `true`, and enforced password validation (`validateAdminPassword`). |
| Brute-Force Counter Reset | `src/services/securityGuard.ts` | 43–68 | Failed-login lockouts existed only in memory and cleared on modal/page reload. | Medium | Fixed | Persisted escalating lockout counters (30s / 120s / 300s / 600s) in `sessionStorage` per portal scope and anonymized failed-login audit logs. |
| Error Metadata Exposure & Unauth Writes | `src/services/firebase.ts`, `src/services/db.ts` | 63, 1464 | Thrown Firestore errors included user email/UID/provider info, and analytics attempted unauthenticated Firestore writes. | Medium | Fixed | Stripped all identity/email fields from thrown error payloads and gated analytics Firestore writes behind verified cloud admin sessions. |
| Browser Policy & Download Hardening | `index.html`, `src/utils/sanitizeUrl.ts` | 28, 75 | `index.html` lacked a Content-Security-Policy meta tag, and base64 download payloads were not strictly checked for valid characters/SVG rejection. | Medium | Fixed | Added a strict CSP (`script-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`) and enforced base64 character validation plus explicit `image/svg` blocking in `sanitizeDownloadDataUrl`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Database Access Rules | `firestore.rules` | Default-deny catch-all, strict field allowlists, size/type bounds, immutable append-only audit logs, and zero lint errors from `@firebase/eslint-plugin-security-rules`. |
| Dependency Security | `package.json`, `bun.lock` | `bun audit` checked all 462 packages with zero vulnerabilities reported. |
| Safe Rendering & Links | `src/**/*.tsx` | Zero `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function` usages; every `target="_blank"` anchor includes `rel="noopener noreferrer"`. |
| Prototype Pollution Protection | `src/utils/cryptoSecurity.ts` | `stripDangerousKeys` blocks `__proto__`, `constructor`, and `prototype` with a recursion depth cap of 64. |
| Production Build | `vite.config.ts` | Sourcemaps disabled (`sourcemap: false`), hashed filenames, `debugger` dropped, legal comments stripped. |

## PoC Verification

### 1. Re-running Master Account Setup After Configuration
#### Summary
| Field | Value |
|---|---|
| Issue Type | Privilege Takeover / Unprotected Setup |
| Impact | High |
| Affected File | `src/services/db.ts:1244` |
| Test Scenario | Attempt to invoke `setupMasterAccount('attacker', 'NewPass123!')` while a `master_owner` account is already configured. |

#### How It Was Fixed
Added an early guard checking `db.isMasterConfigured()` inside `setupMasterAccount` and updated `MasterLoginModal` to handle a `false` return by switching back to the sign-in screen.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Caller invokes `db.setupMasterAccount(username, password)` | Enters setup handler |
| 2 | Guard executes `if (db.isMasterConfigured()) return false;` | Existing configured owner detected |
| 3 | Account storage is left untouched and `MasterLoginModal` enforces login view | **Handled Safely** |

#### Conclusion
**Fix Verified** - Once the primary admin account is initialized, it cannot be overwritten via the setup flow.

### 2. Cross-Key Ciphertext Swap in Browser Storage
#### Summary
| Field | Value |
|---|---|
| Issue Type | Ciphertext Replay / Exposed Raw Key |
| Impact | High |
| Affected File | `src/utils/cryptoSecurity.ts:242` |
| Test Scenario | Copy an encrypted `enc_v2$` value from `eng_comm_logs_v1` into `eng_comm_users_v1` in `localStorage`. |

#### How It Was Fixed
Switched encryption to a non-extractable IndexedDB `CryptoKey` and passed the exact storage key name as AES-GCM Additional Authenticated Data (`additionalData`) on both encrypt and decrypt.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `initSecureCache` reads the swapped `enc_v2$` blob under `STORAGE_KEYS.USERS` | Passes `eng_comm_users_v1` as `aadContext` |
| 2 | `crypto.subtle.decrypt` verifies the GCM authentication tag against `eng_portal_aad_v2:eng_comm_users_v1` | Tag verification fails |
| 3 | Function catches authentication failure and returns `null` without accepting tampered data | **Handled Safely** |

#### Conclusion
**Fix Verified** - Encrypted records cannot be swapped across storage keys and raw key material is no longer stored in `localStorage`.

### 3. Malformed or SVG Download Data URI Injection
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe Data URI / Potential Script Execution |
| Impact | Medium |
| Affected File | `src/utils/sanitizeUrl.ts:77` |
| Test Scenario | Supply `data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+` or a corrupted base64 download link. |

#### How It Was Fixed
Explicitly rejected `data:image/svg` prefixes and verified that allowed `data:` download bodies match strict base64 characters (`^[A-Za-z0-9+/=\s]+$`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Untrusted link enters `sanitizeDownloadDataUrl` | Control characters stripped |
| 2 | Lowercased prefix matches `data:image/svg` (or body fails `BASE64_BODY_RE`) | Rejected immediately |
| 3 | Returns `null`, hiding the unsafe download action | **Handled Safely** |

#### Conclusion
**Fix Verified** - Unsafe SVG and malformed data URIs are blocked before reaching any anchor element.
