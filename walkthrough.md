# Security Summary

This walkthrough covers the security hardening, Supabase exposure analysis, and functional bug fixes implemented for the **Folha** productivity web application.

## Reviewed Files

- `/index.html`
- `/src/App.tsx`
- `/src/components/SplashScreen.tsx`
- `/src/components/Modals.tsx`
- `/src/components/MeuEspacoWidgets.tsx`
- `/src/components/Sidebar.tsx`
- `/src/utils/folhaHelpers.ts`
- `/src/utils/storage.ts`
- `/src/utils/alarmSound.ts`
- `/src/utils/waterDrops.ts`
- `/src/index.css`
- `/src/utils/folhaHelpers.test.ts`
- `/src/utils/storage.test.ts`
- `/package.json` / `/bun.lock` (261 dependencies audited with zero known vulnerabilities)

## Issues Resolved

| Issue | Status | Resolution |
| --- | --- | --- |
| Legacy HTML asset with hardcoded Supabase project URL, anon key, and Edge Function endpoint served in `public/` | Fixed | Deleted the static reference HTML file from `public/assets/aistudio/` so Vite never serves or bundles project endpoints or keys. |
| Unsafe external OAuth redirect and leaked token fragments in URL hash/query | Fixed | Disabled unconfigured third-party OAuth redirects in local mode (`handleGoogleLogin`), added `no-referrer` policy in `/index.html`, and implemented `scrubSensitiveUrlFragments()` on boot to strip `#access_token=`, `#refresh_token=`, `#id_token=`, and `?code=` from browser history. |
| Unvalidated `localStorage` JSON parsing vulnerable to prototype pollution and malformed record injection | Fixed | Replaced raw JSON parsing with `safeJsonParse` and `stripUnsafeKeys` to strip `__proto__`, `constructor`, and `prototype` keys, enforced collection allowlisting (`ALLOWED_COLLECTIONS`), and applied strict schema normalization (`normalizeListValue`, `normalizeNoteValue`, `normalizeMetaValue`, `normalizeHabitsState`) with field length and array bounds on every read/write. |
| Predictable ID generation and unvalidated category/control-character inputs | Fixed | Switched `generateId()` to use cryptographic randomness (`crypto.randomUUID` / `crypto.getRandomValues`) and added `sanitizeText`, `sanitizeMultilineText`, `sanitizeId`, `sanitizeCategory`, `isValidDateKey`, and `isValidTimeString`. |
| Missing Content Security Policy and Referrer Policy headers | Fixed | Added `<meta http-equiv="Content-Security-Policy">` restricting scripts/connect/forms to `'self'` and disabling `<object>` embeds, plus `<meta name="referrer" content="no-referrer">`. |
| Mutable global debug/auth hooks on `window` (`__skipGoogle`, `__folhaGoogleLogin`, `__folhaTestSound`, `WaterDrops`) | Fixed | Removed all mutable `window.*` globals and replaced them with scoped ES module exports. |
| External Supabase Edge Function `ai-lista` without JWT verification & table Row-Level Security (RLS) configuration | Needs Follow-Up | Because your original Supabase project (`dlaxpnxwigvfnkvzwkhi`) lives outside this app's local storage runtime, verify in your Supabase Dashboard: (1) delete the unused `ai-lista` Edge Function and revoke/delete `NVIDIA_API_KEY` (both in Supabase Secrets and on NVIDIA), (2) ensure every table enforces strict RLS (`auth.uid() = user_id`), and (3) restrict allowed Auth Redirect URLs to your exact production domain. |

## Safeguards Verified

| Area | Verification Result |
| --- | --- |
| Storage Integrity & Prototype Pollution | Verified by automated tests (`src/utils/storage.test.ts`) and headless Chromium runtime inspection (`({}).polluted === undefined`). |
| Cross-Site Scripting (XSS) Rendering | Verified by injecting `<img src=x onerror=window.__xss=1>` into persisted task items; rendered safely as literal escaped text with `window.__xss === undefined`. |
| URL Token Scrubbing | Verified in headless Chromium by loading `/?#access_token=...&refresh_token=...`; `window.location.hash` was immediately scrubbed to `""`. |
| Security Headers & Console Health | Verified `<meta http-equiv="Content-Security-Policy">` and `<meta name="referrer" content="no-referrer">` active with `0` browser console errors and `0` uncaught page errors. |
| Dependencies Audit | Verified `bun audit` across 261 installed packages (`No vulnerabilities found`). |

---

## PoC Verification

### 1. Automated Unit & Security Test Suite (`node:test`)
Executed `npx --yes tsx --test src/utils/*.test.ts` covering 12 assertions across `src/utils/folhaHelpers.test.ts` and `src/utils/storage.test.ts`:
- **Prototype pollution & unsafe keys**: `safeJsonParse` and `stripUnsafeKeys` stripped `__proto__`, `constructor`, and `prototype` keys cleanly without polluting `Object.prototype`.
- **Collection allowlist & malformed data rejection**: Requests targeting unknown collections (e.g., `users_secrets`) rejected with `Invalid storage collection`, empty/whitespace list records rejected with `Invalid record payload`, invalid category values coerced to `'Geral'`, and broken `localStorage` JSON recovered cleanly as `[]`.
- **URL fragment scrubbing & 2D grid drag math**: Verified `scrubSensitiveUrlFragments()` removes `#access_token=` / `?code=` fragments and `computeGridDropIndex()` resolves 2-column row/column hit-testing accurately.
- **Result**: `12 passed, 0 failed`.

### 2. Live Browser Runtime & Layout Verification (Playwright Chromium)
Tested against the live dev server (`http://localhost:3000`) at both desktop (`1440x900`) and mobile (`390x844`) viewports:
1. **OAuth URL Token Scrubbing**: Navigated to `http://localhost:3000/#access_token=leaked_token_123&refresh_token=r456`; verified `window.location.hash === ""` immediately after app mount.
2. **Malicious Storage Injection & XSS Check**: Injected a raw JSON payload into `localStorage` containing an invalid category (`"HackInvalido"`), a prototype-pollution `__proto__` object, and an XSS task string (`<img src=x onerror=window.__xss=1>`). Reloaded and entered the workspace:
   - `Object.prototype.polluted` remained `undefined`.
   - `window.__xss` remained `undefined`.
   - The list category badge rendered `"Geral"` and the task row rendered `<img src=x onerror=window.__xss=1>` harmlessly as literal text.
3. **UI Bugs & Contrast Verification**:
   - **Single header per view**: Verified `h1` count equals `1` on `Visão geral` and `Meu espaço`.
   - **Non-destructive global search**: Typing in `.search-box input` displayed matching items across workspaces and clearing restored the previous view without losing navigation state.
   - **Alarm persistence**: Toggling `.fw-switch` persisted immediately across a full page reload (`alarmPersistedAfterReload: true`).
   - **Dark mode & modal interaction**: Verified dark mode contrast on Splash, `Bloco de notas` lined paper + search bar, and `.modal-textarea`; verified `Escape` key closes open modals; verified mobile (`390x844`) modals are symmetrically centered (`leftGap: 16`, `rightGap: 16`) and stack strictly above `.mobile-nav` (`z-index: 60` > `z-index: 40`).
   - **Console & Runtime Errors**: `consoleErrorCount: 0`, `pageErrorCount: 0`.
