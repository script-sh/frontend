# Spec: basic-auth — script.sh web client, stages ① ② ③

Spec version: 5
Date: 2026-09-07
Status of review: **v4 APPROVED** (round 4, zero blocking). v5 applies the two remaining
non-blocking advisories and changes nothing else.
Supersedes: v4 · v3 (r3: 1 blocking, 3 advisory) · v2 (r2: 1 blocking, 5 advisory) · v1 (r1: 6 blocking, 12 advisory)
Branch: `feature/basic-auth` · worktree `frontend/.worktrees/basic-auth`
Task id: `basic-auth` (no tracker key exists; slug used deliberately)

## Summary

| | |
|---|---|
| Status | COMPLETE — approved at v4; v5 is the final advisory pass |
| Open questions | 3 (blocking: 0) |
| Contract changes | NO — frontend-only; no monolith code change is proposed or permitted |
| Cross-module impact | YES — the monolith dev `.env` (§20.2, configured and running); docs-only writes to `../monolith/docs/BACKEND_ISSUES.md` (§22.2) and this repo's `CLAUDE.md` (§3.4) |
| Recommended next step | Begin stage ①. Its first task is fixed by the review's watch list: **write the `refreshOnce()` state tests (§23.1) before anything calls it** |

Covers the whole of stages ① ② ③ (`PLANNING.md` §3.3). Sections are tagged ①②③ so the three
review gates have clean boundaries.

**Reading order, no chat history:** §0 → §1 → §3 → §6 → §7 → §9 → §10.

**Five things that will be got wrong if this is skimmed:**

1. **Two tabs must issue two refreshes, not one.** They are two JS realms; the in-page promise
   cannot dedupe across them and the "someone refreshed recently, skip" shortcut is forbidden.
   The lock **serialises**; it does not deduplicate (§6.6, §23.4).
2. **The uncertainty window is measured from when the failed refresh was *issued*, never from when
   it failed, and it is `ROTATION_GRACE_MS − REFRESH_TIMEOUT_MS`, not the full grace** (§6.6.3).
3. **A successful refresh clears every terminal state**, not just the clock. `refreshOnce()` has
   three interacting pieces of state and the transitions between them are the whole hazard
   (§6.6.3).
4. **`shared/` may never import `features/`.** `refreshOnce()` reaches the token store through a
   registered sink (§6.6).
5. Each `?token=` page issues **exactly one automatic POST per token**. A reproduced bug, not a
   precaution: `CONTRACT_PROBES.md` §10 shows 204 then 401 on the same token (§10.6).

---

## 0. Changelog

### 0.1 Rounds 1–3, condensed

**r1** raised 6 blocking + 12 advisory findings against v1; **r2** verified all eighteen closed in
the body and **upheld v2's §0.3 dispute** — the reviewer withdrew its claim that a 5xx is provably
non-consuming for the token routes. **r3** verified all six r2 findings closed, re-resolved every
citation as exact, and independently confirmed §23.4's route premise. **r4 approved v4**, upholding
both of v4's challenges: that r3's own proposed fix was insufficient because it omitted the retry's
own upstream latency `d_retry` (with `Δ_measured = 9.9 s` and 0.3 s of retry latency the server
sees ≈10.2 s and reaches `:83`), and that the 5xx class is in-doubt rather than provably
non-rotating. It verified `revoked_at=func.now()` at `refresh_token_repository.py:47` and that
`revoke` is the first DB statement in the request path, and it added a point in v4's favour that
v4 did not make: PostgreSQL's `now()` being *transaction* time rather than statement time is
conservative **in the safe direction**, so §6.6.3's derivation does not depend on which it is.

Where the fixes live: F-r1-1 §6.6/§1.2/§21/§23.4 · F-r1-2 §9.3 · F-r1-3 §6.6/§15 · F-r1-4 §6.6 ·
F-r1-5 §10.6 · F-r1-6 §9.1/§10.3 · F-r2-1 §23.4 · F-r2-2 §7.8 · F-r2-3 §6.6.3 · F-r2-4
§1.2/§21/§22 · F-r2-5 §6.6.5/§10.2 · F-r2-6 §14.1/§9.3/§7.8/§10.8 · F-r3-1 §6.6.3 · F-r3-2
§6.6.3/§17.8 · F-r3-3 §23.4 · F-r3-4 §6.6.5 · A-1…A-12 across §6.7, §12, §4.1, §6.2, §9.2, §9.4,
§14.3, §3.4, §22.2, §2.1.

Round-5 decisions (`PLANNING.md` §3.6) stand unchanged: S-3 whole app behind login · S-2
client-fetched profile · S-1 signup → `/` · S-5 preferences footer · S-4 placeholder wordmark ·
S-Q1 refetch `/auth/session` · S-Q4 `--borderColor-neutral-emphasis` · S-Q6 ship the degraded path.

### 0.2 r4 → v5 — the final two advisories

| ID | Finding | v5 |
|---|---|---|
| **F-r4-1** | **An ordering defect on the critical path, worth more than its advisory label.** `evaluateTerminalStates()` ran before the `inFlight` check, so it could promote the clock to `refreshBlocked` while an attempt started by that same clock was still in flight. v4's success row then cleared only `transientStartedAt`, so the block survived a refresh that had just succeeded — and every later call rejected `refresh_abandoned` while the client held a fresh token and a valid cookie | Two changes in §6.6.2/§6.6.3, both making the state machine coherent rather than adding machinery. (a) **`inFlight` is checked first**: a caller arriving while an attempt is running joins that attempt instead of being judged against a clock the attempt itself started. (b) **Success clears every terminal state**, not just the clock — `doRefresh()`'s success path calls `noteAuthenticated()`. A successful refresh is the most direct instance of the evidence `noteAuthenticated()` already accepts: a new cookie was just issued and a new access token stored. New §23.1 row pins it, and §21 #2 carries the invariant |
| **F-r4-2** | §6.6.3's derivation writes `t_rot` and `t_check` as one clock; they are PostgreSQL's (`func.now()`, `refresh_token_repository.py:47`) and the API process's (`datetime.now(UTC)`, `refresh_session.py:79`) respectively | One sentence added beside the derivation and a new assumption A-9. Irrelevant at the sub-millisecond skew of a co-located database against a 5 s margin, but it enters the inequality as an additive term if the database ever moves off-host |

Nothing else changed. No section approved in rounds 1–4 is reopened.

---

## 1. Baseline Assessment ①

### 1.1 Landscape

| Dimension | Assessment |
|---|---|
| Modules touched | `frontend/` only. Greenfield: the worktree holds `README.md`, `.gitignore`, uncommitted `CLAUDE.md` and `docs/`; `src/**` does not exist. Consumes the monolith API read-only |
| Contracts affected | None owned here. **Depends on** 19 backend routes, the `{error:{code,message,fields?}}` envelope, the refresh-cookie shape, the 10-second rotation grace and the `ROTATED` precondition, and three emailed-link paths. Drift risks in §22.1 |
| Persistent data | None server-side. Client persistence is exactly three keys: `sh:theme` (localStorage), `NEXT_LOCALE` (cookie), and the backend-owned `refresh_token` cookie. **No access token is ever persisted** |
| External dependencies | The monolith API; the npm registry at build time. No runtime third party, no analytics, no font CDN, no error reporter |

| Factor | Level | Rationale |
|---|---|---|
| Component count | MED (3–5) | transport+session, design system, i18n, route surface, e2e harness |
| Interface changes | NONE | the frontend publishes no interface |
| Data migration | NONE | |
| Performance-critical | INDIRECT | the cold-load path (`GET /auth/session` → lazy `refreshOnce()`) runs on every page view and, after S-3, precedes the gate everywhere but six routes. Correctness-sensitive rather than latency-sensitive |

### 1.2 Risk check

1. **Re-presenting a token this client rotated.** `refresh_session.py:29` sets
   `ROTATION_GRACE = timedelta(seconds=10)`; `_reject_unrevocable` (`:68-88`) revokes every session
   only when the row was rotated more than ten seconds ago — inside the window the loser is
   rejected alone (`:79-81`).
   **The precondition is narrow.** Line `:77` bails with a plain `InvalidRefreshTokenError` unless
   `stored.revoked_reason is RevocationReason.ROTATED`, and `ROTATED` is written in exactly one
   place in the codebase: `refresh_session.py:57`, the rotation itself. Every other kill path
   writes `LOGOUT` — `logout.py:43`, `logout_everywhere.py:30`, `change_password.py:64`,
   `account_lifecycle.py:63`, `reset_password.py:84`, `manage_sessions.py:67`. A cookie killed by
   sign-out-everywhere, a password change, a deactivation, a reset or a revoked device row can be
   re-presented indefinitely and can **never** mass-revoke.
   The only frontend-reachable trigger is a cookie **this client rotated and still holds** — a lost
   `Set-Cookie` after a successful rotation (§6.6.3), or a token copied out of the jar. It is real:
   `CONTRACT_PROBES.md` §9 observed it live (`WARNING refresh_session: Refresh token replay
   detected; revoked 1 session(s) for user 1`). Mitigations: §6.6's terminal states, §21 #1–#2,
   §23.1, §23.4.
2. **Enumeration leak.** Copy that distinguishes "unknown address" from "wrong password", or hints
   at deactivation, silently undoes a deliberate backend property that no backend test protects.
   Mitigation: §12.
3. **Dead controls.** The API is auth-only; a button with no endpoint is a lie in the UI.
   Mitigation: §18 enumerates the entire built surface.

The tab race v1 ranked first is not the danger: the backend tolerates it, and the degraded
no-Web-Locks path is defensible on the merits (S-Q6, §6.6.5).

**Rollback.** All on `feature/basic-auth`; nothing merges to `main`. Revert = delete the branch. No
migration, no server state, no flags. One `git` command, which the agent proposes and the human
runs (`CLAUDE.md`, Git). Each stage is a checkpoint (§23.5).

**Prior art.** `ARCHITECTURE.md` §2, §4.4, §4.5, §5, §7, §9 remain valid and are extended here. Its
§4.1–§4.3 are cancelled by R2-6, and its §4.4 opening carries the same stale revoke-everything
claim v1 did — when it is edited under R2-1, that paragraph is corrected.
`DESIGN_SYSTEM.md`/`COMPONENTS.md` are superseded by §4/§5.

### 1.3 Exit condition

**Proceed.** Too large for one commit; correctly sized for one spec with three gates (R4-3).

---

## 2. Stack and toolchain ①

### 2.1 Runtime and package manager

Verified (`PLANNING.md` §1): Node **22.22.1**, npm **9.2.0**, pnpm **10.34.5**, already installed
on this machine by:

```
corepack enable --install-directory ~/.local/bin
corepack install -g pnpm@10
```

Plain `corepack enable` fails here with `EACCES` (it writes to `/usr/bin`). Put these two lines in
the README, not the bare command, and keep `~/.local/bin` on `PATH`.

`package.json`: `"packageManager": "pnpm@10.34.5"`, `"engines": {"node": ">=22.11"}`.
`.npmrc`: `engine-strict=true`, `save-exact=true`. **`npm install` is not supported** — a second
lockfile is a defect.

### 2.2 Dependencies

Versions from `PLANNING.md` §3.5 (`npm view`, 2026-09-06). Pin exactly.

| Package | Version | Why |
|---|---|---|
| `next` | 16.3.4 | App Router |
| `react`, `react-dom` | 19.2.8 | `ref` as a prop; no `forwardRef` |
| `typescript` | 5.x | strict, plus §2.5 |
| `tailwindcss`, `@tailwindcss/postcss` | 4.3.3 | theme comes from CSS; the tokens *are* the config |
| `@tanstack/react-query` | 5.102.8 | owns all server state (§8) |
| `react-hook-form` | 7.87.0 | forms |
| `zod` | 4.5.4 | schemas (§9) |
| `@hookform/resolvers` | latest major compatible with zod 4 | **The known silent breakage.** zod 4 needs `zodResolver` from resolvers v5+, or `standardSchemaResolver`. Verify at install |
| `next-intl` | 4.14.2 | i18n, no prefix, cookie (§11) |
| `@radix-ui/react-dropdown-menu` | 2.x | account menu, theme/locale radio groups |
| `@radix-ui/react-alert-dialog` | 1.x | destructive confirmations |
| `lucide-react` | 0.x | icons — imported only by `shared/ui/icon.tsx` |

Dev: `@biomejs/biome` 2.5.12 · `vitest` **5.0.0** · `@vitest/coverage-v8` 5.x (same major — a
mismatch fails silently) · `jsdom` · `@testing-library/{react 16,user-event 14,jest-dom 6}` ·
`@playwright/test` 1.63.0 · `lefthook` 1.x · `@types/{node 22,react 19,react-dom 19}`.

Not installed, deliberately: any font package (§4.2), any state library beyond React, any date
library (`Intl` suffices), any toast library, any HTTP library.

### 2.3 Scripts

```
dev/build/start   next dev | next build | next start
lint              biome check . && pnpm lint:tokens
lint:fix          biome check --write .
typecheck         tsc --noEmit
test              vitest run
test:e2e          playwright test
format            biome format --write .
```

`lint:tokens` is a ~10-line Node script failing on any colour literal (`#rgb`, `#rrggbb`,
`#rrggbbaa`, `rgb(`, `rgba(`, `hsl(`, `oklch(`) under `src/` outside `src/shared/styles/`. Biome
cannot express it; the `CLAUDE.md` rule is real, so it gets a real check.

Pre-commit (lefthook): `biome check --staged`, `tsc --noEmit`, `vitest run --changed`.
**Playwright is not in the gate** (R2-5), so §23.4 — the only automated guard on Critical Paths 1
and 2 — runs only when someone runs it. §23.5 makes running it an explicit item of each stage gate.

### 2.4 Biome configuration intent

Root config. Formatter: 2-space indent, width 100 (matching the monolith's ruff), single quotes,
semicolons as needed, trailing commas everywhere.

| Rule | Setting | Encodes |
|---|---|---|
| `noDefaultExport` | error + override below | named exports only |
| `useFilenamingConvention` | kebab-case | filename rule |
| `noExplicitAny` | error | no `any` |
| `noNonNullAssertion` | error | `!` needs a justifying `biome-ignore` |
| `noRestrictedImports` | per-directory overrides, §3.3 | layer boundaries |
| restricted global `fetch` | denied outside `src/shared/lib/http/**` | no `fetch` elsewhere |
| `useExhaustiveDependencies` | error | the token-route effects depend on it |
| unused function parameters | error | the rule that would have caught F-r2-6 (iii) |

**Default-export carve-out, mandatory and framework-imposed:**
`app/**/{page,layout,error,not-found,global-error,template}.tsx`, `next.config.ts`,
`instrumentation.ts`, `src/shared/i18n/request.ts`, `vitest.config.ts`, `playwright.config.ts`.
Everything else in `src/` is named-export only. Listed so nobody "fixes" it later. If a rule name
does not exist in Biome 2.5.12, wire the nearest equivalent and record the substitution in a
comment. Do not drop the rule.

### 2.5 TypeScript

`strict`, plus `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`,
`noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, `moduleResolution: "bundler"`,
`target: "ES2022"`. Alias `@/*` → `src/*`, mirrored in `vitest.config.ts`.
`noUncheckedIndexedAccess` earns its keep: the error normaliser indexes `fields[]` and the i18n
table indexes by a string arriving from the network.

### 2.6 Vitest

`environment: 'jsdom'`, globals off, setup file registering `@testing-library/jest-dom` and
resetting the access-token store, `__resetRefreshLockForTests()` and the `QueryClient` between
tests. **`navigator.locks` does not exist in jsdom**, so unit tests exercise the *degraded* branch
of §6.6; the locked branch is covered only by Playwright (§23.4). State this in a comment so nobody
concludes the lock is unit-tested. Tests that exercise §6.6.3 must be able to advance the monotonic
clock — inject the time source rather than reading `performance.now()` directly inside
`refreshOnce()`.

### 2.7 Playwright

`e2e/`, one `chromium` project, `webServer` running `next dev` on 3000. Precondition: the monolith
is up per §20.2. The context sets a recognisable `userAgent` so the device-list test can assert on
it. Traces on first retry.

---

## 3. Folder structure ①

### 3.1 Tree

```
frontend/
├── biome.json  lefthook.yml  next.config.ts  playwright.config.ts
├── vitest.config.ts  vitest.setup.ts  tsconfig.json  package.json  .env.example
├── CLAUDE.md                       # REWRITTEN on this branch — §3.4
├── docs/
│   ├── ARCHITECTURE.md             # kept; §4.1–§4.3 struck (R2-6); §4.4 ¶1 corrected
│   ├── DESIGN_SYSTEM.md            # rewritten from §4
│   ├── COMPONENTS.md               # rewritten from §5
│   ├── ROADMAP.md                  # rewritten from §23.5
│   └── planning/                   # PLANNING · STATE · SPEC · SPEC_REVIEW · CONTRACT_PROBES · CODE_REVIEW
├── e2e/
│   ├── fixtures/api.ts             # health-check the monolith; fail fast with a clear message
│   ├── fixtures/account.ts         # registers a throwaway account per test
│   ├── auth.spec.ts  guard.spec.ts  settings.spec.ts  concurrent-refresh.spec.ts
├── public/favicon.svg
└── src/
    ├── app/                                  # ── ROUTING ONLY ──
    │   ├── layout.tsx                        # <html lang>, theme script, providers
    │   ├── globals.css  not-found.tsx  error.tsx
    │   ├── (app)/                            # EVERYTHING HERE IS GATED (S-3)
    │   │   ├── layout.tsx                    # <RequireSession> + <AppHeader> + <main id="content">
    │   │   ├── not-found.tsx                 # in-app 404, with chrome
    │   │   ├── page.tsx                      # `/` — empty (R3-2)
    │   │   ├── u/[username]/page.tsx
    │   │   └── settings/
    │   │       ├── layout.tsx                # <SettingsNav> only; the guard is one level up
    │   │       ├── page.tsx
    │   │       └── security/page.tsx
    │   └── (auth)/                           # the six open routes
    │       ├── layout.tsx                    # centred column, wordmark, <PreferencesFooter>
    │       ├── login/page.tsx     signup/page.tsx     forgot-password/page.tsx
    │       └── reset-password/page.tsx  verify-email/page.tsx  reactivate/page.tsx
    │
    ├── features/
    │   ├── auth/
    │   │   ├── api/       login.ts register.ts logout.ts check-email.ts forgot-password.ts
    │   │   │              reset-password.ts confirm-verification.ts confirm-reactivation.ts
    │   │   ├── model/     schemas.ts field-errors.ts error-copy.ts use-login.ts use-signup.ts
    │   │   │              use-token-confirmation.ts
    │   │   ├── ui/        auth-card.tsx login-form.tsx signup-form.tsx
    │   │   │              forgot-password-form.tsx reset-password-form.tsx token-result.tsx
    │   │   └── index.ts
    │   ├── session/                          # bootstrap + guard + sign-out
    │   │   ├── model/     access-token-store.ts session-query.ts use-session.ts sign-out.ts
    │   │   ├── ui/        require-session.tsx session-skeleton.tsx
    │   │   └── index.ts
    │   ├── preferences/                      # theme + locale; header AND auth layout
    │   │   ├── model/     use-theme.ts use-locale.ts
    │   │   ├── ui/        theme-radio-group.tsx locale-radio-group.tsx preferences-footer.tsx
    │   │   └── index.ts
    │   ├── account/
    │   │   ├── api/       request-verification.ts change-password.ts deactivate.ts
    │   │   ├── model/     schemas.ts use-request-verification.ts use-change-password.ts
    │   │   │              use-deactivate.ts
    │   │   ├── ui/        account-panel.tsx verification-row.tsx danger-zone.tsx
    │   │   │              change-password-form.tsx
    │   │   └── index.ts
    │   ├── device-sessions/
    │   │   ├── api/       list-sessions.ts revoke-session.ts logout-all.ts
    │   │   ├── model/     use-device-sessions.ts describe-user-agent.ts
    │   │   ├── ui/        device-session-list.tsx device-session-row.tsx
    │   │   └── index.ts
    │   └── profile/
    │       ├── api/get-public-profile.ts   model/use-public-profile.ts
    │       ├── ui/profile-header.tsx profile-overview.tsx
    │       └── index.ts
    │
    ├── widgets/
    │   ├── app-header/    app-header.tsx account-menu.tsx wordmark.tsx index.ts
    │   └── settings-nav/  settings-nav.tsx index.ts
    │
    └── shared/
        ├── ui/            button.tsx link.tsx input.tsx password-input.tsx field.tsx
        │                  flash.tsx panel.tsx badge.tsx avatar.tsx menu.tsx
        │                  confirm-dialog.tsx spinner.tsx skeleton.tsx underline-nav.tsx
        │                  icon.tsx visually-hidden.tsx
        ├── lib/http/      client.ts api-error.ts normalize-error.ts refresh-lock.ts
        │                  request-id.ts retry-after.ts
        ├── lib/query/     query-client.ts query-keys.ts
        ├── lib/format/    date.ts bytes.ts
        ├── lib/           identicon.ts cn.ts assert.ts safe-next.ts
        ├── config/        env.ts routes.ts api-paths.ts constants.ts
        ├── i18n/          request.ts locales.ts navigation.ts messages/{en,ru}.json
        ├── hooks/         use-media-query.ts use-mounted.ts
        ├── providers/     providers.tsx query-provider.tsx theme-provider.tsx
        └── styles/        tokens.css typography.css primitives.css
```

Deltas from `ARCHITECTURE.md` §3, each a consequence of a settled decision:

- **No `src/middleware.ts`, no `src/app/api/**`.** R2-6 cancelled the gating cookie and with it
  Next-side auth. There are no Next route handlers on this branch.
- `widgets/sidebar`, `widgets/command-palette`, `widgets/settings-dialog` are gone (R2-2, R4-2,
  R3-4).
- `features/session` is split out of `features/auth`: the guard and the bootstrap are needed by
  `app/` and `widgets/` whether or not an auth form is on screen.
- **`features/preferences`** (S-5): theme and locale controls need two call sites —
  `widgets/app-header/account-menu` and `app/(auth)/layout.tsx`. A widget may not import another
  widget and `app/` may import features, so a feature is the only placement satisfying §3.3. The
  theme *provider* stays in `shared/providers`; the *controls* and their hooks live in the feature.
- `widgets/app-header/anonymous-actions.tsx` from v1 is deleted: after S-3 an anonymous visitor
  never reaches a route that renders the header.

### 3.2 Route groups after S-3

`(app)` = gated, guard in its layout so every page inherits it — `/`, `/u/[username]`,
`/settings`, `/settings/security`. `(auth)` = the six open routes: no header, centred column,
preferences footer.

`app/not-found.tsx` (root) renders **without** chrome — wordmark, message, link to `/` — because an
unmatched URL has no session context. `app/(app)/not-found.tsx` renders **with** chrome and is what
`notFound()` resolves to from inside a gated page (§10.8).

### 3.3 Import rules (from `ARCHITECTURE.md` §2, enforced by Biome)

```
app/       → widgets, features, shared.   No business logic, no useState, no fetch.
widgets/   → features, shared.            Never another widget.
features/  → shared; another feature only through its index.ts.
shared/    → nothing above it. Ever.
```

A `page.tsx` is expected under ~30 lines. A page that grows logic has a feature hiding in it.

### 3.4 `CLAUDE.md` is rewritten on this branch (A-10)

Four corrections; nothing else changes.

| # | Current text | Correction |
|---|---|---|
| 1 | Environment prescribes `SESSION_COOKIE_NAME`, `NEXT_PUBLIC_FEATURE_CHECK_EMAIL`, `NEXT_PUBLIC_FEATURE_OAUTH` | All three deleted (§6.1, §20.1); one variable remains, `NEXT_PUBLIC_API_URL`. Replace `npm i -g pnpm` with §2.1's corepack lines |
| 2 | "Read first" calls `docs/DESIGN_SYSTEM.md` "Notion tokens" | GitHub Primer tokens (§4). Add `docs/planning/{PLANNING,STATE,SPEC,CONTRACT_PROBES}.md` |
| 3 | Links `.claude/docs/BACKEND_ISSUES.md` | Does not exist in this worktree. Point at `../monolith/docs/BACKEND_ISSUES.md`, which `CLAUDE.md` already calls the preferred copy |
| 4 | Hazard #1: the monolith "revokes *every* session when it sees a rotated refresh token again. Two tabs cold-loading will trigger it." Hazard #3: the API "has no verification, reset, or account-write endpoints" | Hazard #1: state `ROTATION_GRACE = 10s`, that a tab race rejects the loser alone, and that mass revocation additionally requires `revoked_reason is ROTATED` — reachable in practice only by re-presenting a token this client rotated (§1.2). Hazard #3: `PATCH /users/me` and `POST /users/me/username` do not exist; verification, reset, change-password, deactivate and session revocation all do |

Hazard #2 (`unknown` ≠ `anonymous`) is correct and stays verbatim.

---

## 4. Design tokens ① — GitHub Primer

Cancels the Notion palette (R1-3, R3-5). All values live in `src/shared/styles/tokens.css`: light
on `:root`, dark under `.dark`. **No colour literal exists anywhere else in `src/`**, and
`pnpm lint:tokens` fails the build if one appears. Naming follows Primer's functional convention.

### 4.1 The light/dark pairs we commit to

Contrast figures are computed, not guessed.

**Canvas and surfaces**

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--bgColor-default` | `#ffffff` | `#0d1117` | page canvas |
| `--bgColor-muted` | `#f6f8fa` | `#151b23` | panel headers, inset rows |
| `--bgColor-inset` | `#f6f8fa` | `#010409` | code, recessed areas |
| `--overlay-bgColor` | `#ffffff` | `#151b23` | menu and dialog surface |
| `--overlay-backdrop-bgColor` | `rgba(140,149,159,0.20)` | `rgba(1,4,9,0.80)` | dialog scrim |
| `--bgColor-neutral-muted` | `rgba(129,139,152,0.12)` | `rgba(101,108,118,0.20)` | row / ghost hover |
| `--skeleton-bgColor` | `#eff2f5` | `#21262d` | Skeleton |

**Foreground**

| Token | Light | Dark | Contrast on canvas | Used for |
|---|---|---|---|---|
| `--fgColor-default` | `#1f2328` | `#e6edf3` | 15.9:1 / 14.7:1 | body, headings |
| `--fgColor-muted` | `#59636e` | `#9198a1` | 6.1:1 / 6.5:1 | metadata, help text |
| `--fgColor-onEmphasis` | `#ffffff` | `#ffffff` | — | text on a filled button |
| `--fgColor-accent` | `#0969da` | `#4493f8` | 5.2:1 / 6.1:1 | links |
| `--fgColor-success` | `#1a7f37` | `#3fb950` | 5.1:1 / 7.5:1 | verified state |
| `--fgColor-attention` | `#9a6700` | `#d29922` | 4.9:1 / 7.5:1 | unverified state, warnings |
| `--fgColor-danger` | `#d1242f` | `#f85149` | 5.2:1 / 5.7:1 | errors, destructive text |
| `--fgColor-disabled` | `#818b98` | `#656c76` | — | disabled label |

All clear WCAG AA on their own canvas. `--fgColor-attention` in light is tightest at 4.87:1 — do
not place it on `--bgColor-muted` below 14px without re-checking.

**Borders**

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--borderColor-default` | `#d1d9e0` | `#3d444d` | panels, dividers |
| `--borderColor-muted` | `rgba(209,217,224,0.70)` | `rgba(61,68,77,0.70)` | dividers inside a panel |
| `--borderColor-neutral-emphasis` | `#6e7781` | `#6e7681` | **every form-control boundary** (S-Q4) |
| `--borderColor-accent-emphasis` | `#0969da` | `#1f6feb` | focused input |
| `--borderColor-danger-emphasis` | `#cf222e` | `#da3633` | invalid input |
| `--borderColor-disabled` | `rgba(31,35,40,0.15)` | `rgba(61,68,77,0.60)` | disabled control |
| `--borderColor-accent-muted` | `rgba(84,174,255,0.40)` | `rgba(56,139,253,0.40)` | info Flash |
| `--borderColor-success-muted` | `rgba(74,194,107,0.40)` | `rgba(46,160,67,0.40)` | success Flash |
| `--borderColor-attention-muted` | `rgba(212,167,44,0.40)` | `rgba(187,128,9,0.40)` | warning Flash |
| `--borderColor-danger-muted` | `rgba(255,129,130,0.40)` | `rgba(248,81,73,0.40)` | danger Flash |
| `--underlineNav-borderColor-active` | `#fd8c73` | `#f78166` | selected tab underline |

**S-Q4:** inputs use `--borderColor-neutral-emphasis` (4.6:1 light, 4.4:1 dark), not Primer's
`#d1d9e0` (1.4:1). WCAG 1.4.11 asks 3:1 of a control boundary; GitHub fails it and copying that bug
is not fidelity. `--borderColor-default` keeps Primer's value because it separates *surfaces*,
which the rule does not cover.

**Emphasis and buttons** (derived, so Button needs no conditionals)

| Token | Light | Dark |
|---|---|---|
| `--bgColor-accent-emphasis` | `#0969da` | `#1f6feb` |
| `--bgColor-accent-muted` | `#ddf4ff` | `rgba(56,139,253,0.15)` |
| `--bgColor-success-muted` | `#dafbe1` | `rgba(46,160,67,0.15)` |
| `--bgColor-attention-muted` | `#fff8c5` | `rgba(187,128,9,0.15)` |
| `--bgColor-danger-muted` | `#ffebe9` | `rgba(248,81,73,0.15)` |
| `--button-primary-bgColor-rest/hover/active` | `#1f883d` / `#1a7f37` / `#197935` | `#238636` / `#29903b` / `#1f7a32` |
| `--button-danger-bgColor-rest/hover/active` | `#cf222e` / `#a40e26` / `#8c0d1f` | `#da3633` / `#b62324` / `#9e1c1c` |
| `--button-default-bgColor-rest/hover/active` | `#f6f8fa` / `#eff2f5` / `#e6eaef` | `#21262d` / `#30363d` / `#282e33` |
| `--button-invisible-bgColor-hover/active` | `rgba(129,139,152,0.12)` / `rgba(129,139,152,0.20)` | `rgba(101,108,118,0.20)` / `rgba(101,108,118,0.32)` |
| `--control-bgColor-disabled` | `#eff2f5` | `#21262d` |

GitHub's primary action is **green**; blue is links and selection.

**Avatar palette** — the identicon may not invent colours. `--avatar-1…--avatar-8`:

```
light: #0969da #1a7f37 #9a6700 #cf222e #8250df #bf3989 #1b7c83 #6e7781
dark:  #4493f8 #3fb950 #d29922 #f85149 #a371f7 #db61a2 #39c5cf #9198a1
```

### 4.2 Type scale

System stack, no webfont:

```css
--fontStack-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans",
                  Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
--fontStack-mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas,
                  "Liberation Mono", monospace;
```

**Supersedes `ARCHITECTURE.md` D-07** (Inter via `next/font`), which existed to imitate
Notion-on-macOS; R1-3 cancelled Notion. GitHub uses the system stack; adopting it removes ~40 KB
and makes CLS structurally impossible. The wordmark (S-4) renders in `--fontStack-mono`.

| Token | Size | Line height | Weight | Where |
|---|---|---|---|---|
| `--text-title-large` | 32px | 1.25 | 600 | profile display name, auth heading |
| `--text-title-medium` | 20px | 1.3 | 600 | page and panel headings |
| `--text-title-small` | 16px | 1.5 | 600 | subsection headings |
| `--text-body-large` | 16px | 1.5 | 400 | **every form input** |
| `--text-body-medium` | 14px | 1.4286 | 400 | default for all chrome |
| `--text-body-small` | 12px | 1.3333 | 400 | metadata, field help, errors |
| `--text-weight-medium` / `-semibold` | — | — | 500 / 600 | buttons, nav / headings |

Inputs are 16px regardless of density: iOS Safari zooms the viewport on focus of anything smaller.
No negative tracking anywhere.

### 4.3 Spacing, radius, motion, focus, elevation

```
--base-size-4/8/12/16/24/32/40/48        4px base; these steps only
--borderRadius-small/medium/large/full   4px / 6px / 12px / 9999px    (6px default, R3-3)
--control-small/medium/large-size        28px / 32px / 40px           (large = auth, primary CTAs)
--header-height 64px · --container-md 768px · --container-lg 1012px
--auth-card-width 340px · --settings-nav-width 256px · --profile-aside-width 296px
--duration-fast 80ms (R3-3) · --duration-medium 160ms (menu/dialog enter only)
--easing cubic-bezier(0.33, 1, 0.68, 1)
--focus-outlineColor: var(--bgColor-accent-emphasis)
--focus-ringColor: rgba(9,105,218,0.30) light · rgba(31,111,235,0.40) dark
--shadow-resting-small:  0 1px 0 rgba(31,35,40,0.04) light · 0 0 0 1px #3d444d dark
--shadow-floating-small: 0 6px 12px -3px rgba(31,35,40,0.12), 0 6px 18px 0 rgba(31,35,40,0.12) light
                         0 0 0 1px #3d444d, 0 8px 16px rgba(1,4,9,0.85) dark
```

Focus is `:focus-visible` only: `outline: 2px solid var(--focus-outlineColor);
outline-offset: -2px`. Inputs additionally take `border-color:
var(--borderColor-accent-emphasis)` plus `box-shadow: 0 0 0 3px var(--focus-ringColor)`.
`outline: none` without a `:focus-visible` replacement is a defect.

Surfaces separate by **border**, not tint (R3-3). Under `prefers-reduced-motion: reduce` durations
collapse to `0.01ms` and transforms are dropped; opacity fades are kept.

### 4.4 Theme

Tri-state `system | light | dark`, default `system`, persisted at `localStorage['sh:theme']`
(R3-5). `.dark` on `<html>` plus `document.documentElement.style.colorScheme`. `system` tracks
`prefers-color-scheme` live.

The no-flash script is inline and synchronous in `<head>` — moving it into React costs one frame of
white on every dark-mode load:

```html
<script>
  try {
    var s = localStorage.getItem('sh:theme') || 'system'
    var d = s === 'dark' || (s === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
    document.documentElement.classList.toggle('dark', d)
    document.documentElement.style.colorScheme = d ? 'dark' : 'light'
  } catch (e) {}
</script>
```

Controls: the account menu for signed-in users, the auth-layout footer for everyone else (S-5).
Both render the same `ThemeRadioGroup` from `features/preferences`.

### 4.5 Tailwind wiring

`globals.css` imports Tailwind then the three token files and re-exports the tokens through
`@theme inline`, so utilities exist (`bg-default`, not `bg-[--bgColor-default]`).
`@custom-variant dark (&:where(.dark, .dark *))` binds `dark:` to the class rather than the media
query — required for the tri-state toggle. Because colour is entirely variable-driven, `dark:`
should appear **only** where a structural property differs (the shadow ring).

---

## 5. `shared/ui` primitive inventory ①

Only primitives the specified screens use. Zero domain knowledge. Props extend the underlying
element's props; `className` is forwarded through `cn()` so the caller wins; `ref` is a normal
prop; Server Component unless marked *(client)*.

**Button**

```ts
type ButtonProps = React.ComponentProps<'button'> & {
  variant?: 'primary' | 'default' | 'danger' | 'invisible'   // default 'default'
  size?: 'small' | 'medium' | 'large'                        // default 'medium'
  loading?: boolean
  leadingIcon?: React.ReactNode
  fullWidth?: boolean
}
```
States rest·hover·active·focus-visible·disabled·loading, each with a §4.1 token. `loading` implies
`disabled`, sets `aria-busy`, and swaps the label for a `Spinner` **without changing width**.
`disabled` keeps `pointer-events` so a wrapping tooltip fires. Icon-only requires `aria-label`; a
dev assertion warns when there is no accessible name.

**Link** *(client)*

```ts
type LinkProps = Omit<React.ComponentProps<'a'>, 'href'> & {
  href: Href; variant?: 'accent' | 'muted' | 'plain'; external?: boolean
}
```
`href` is the branded type of §6.2 — a raw string does not type-check, which is how "no path string
literals" becomes mechanical.

**Input**

```ts
type InputProps = Omit<React.ComponentProps<'input'>, 'size'> & {
  size?: 'medium' | 'large'   // default 'large' — 16px everywhere on this branch
  invalid?: boolean
  leadingVisual?: React.ReactNode
  trailingAction?: React.ReactNode
}
```
Rest border `--borderColor-neutral-emphasis`. `invalid` drives the visual state and `aria-invalid`,
and is set by `Field`, not by the call site.

**PasswordInput** *(client)*

```ts
type PasswordInputProps = Omit<InputProps, 'type' | 'trailingAction'> & {
  showByteCount?: boolean   // renders "N / 72 bytes" once N > 64
}
```
Reveal toggle is `Button variant="invisible" size="small"` with `aria-pressed` and a label
switching between `common.showPassword` / `common.hidePassword`. Toggling must preserve value and
caret.

**Field** *(client)* — the a11y wrapper; owns every id relationship so no call site can get it
wrong.

```ts
type FieldProps = {
  label: string; htmlFor?: string; description?: string
  error?: string; required?: boolean; children: React.ReactNode
}
```

| Concern | Implementation |
|---|---|
| Label | `<label htmlFor={id}>`, id from `useId()` when omitted |
| Description | `aria-describedby={descId}` |
| Error | `aria-errormessage={errId}` + `aria-invalid="true"`, node is `role="alert"` |
| Required | visual marker **and** `required` on the control |
| No layout shift | the error line's height is reserved at all times |

Without the reserved line every failed submit shifts the form and the user loses their place.

**Flash**

```ts
type FlashProps = { tone?: 'info'|'success'|'warning'|'danger'; icon?: React.ReactNode; title?: string; children: React.ReactNode }
```
Tinted background + a `--borderColor-*-muted` border. `tone="danger"` renders `role="alert"`; other
tones are plain regions. The **only** page-level message surface: there is no toast system (§18).

**Panel**

```ts
type PanelProps = React.ComponentProps<'section'> & { as?: 'section'|'div'; tone?: 'default'|'danger' }
type PanelHeaderProps = { title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode }
type PanelRowProps = React.ComponentProps<'div'> & { align?: 'start'|'center' }
```

**Badge** — `{ tone?: 'neutral'|'success'|'attention'|'accent'; children }`. Text-only, bordered,
`--borderRadius-full`. Colour is never the sole carrier of meaning.

**Avatar** — `{ seed: string; size?: 20|32|48|96; alt?: string }`. Renders the deterministic
identicon (§15). `alt` defaults to `''` because the handle is always rendered beside it.

**Menu** *(client)* — Radix `DropdownMenu` wrapper exporting `Menu`, `MenuTrigger`, `MenuContent`,
`MenuItem`, `MenuSeparator`, `MenuLabel`, `MenuRadioGroup`, `MenuRadioItem`. Wrapped so focus
trapping, typeahead, `Escape` and collision-aware positioning are solved once. `MenuItem` accepts
`asChild` so an entry can be a real anchor.

**ConfirmDialog** *(client)* — Radix `AlertDialog`, not `Dialog`: every use here is destructive.

```ts
type ConfirmDialogProps = {
  open: boolean; onOpenChange(open: boolean): void
  title: string; description: React.ReactNode
  confirmLabel: string; cancelLabel: string
  tone?: 'danger' | 'default'          // default 'danger'
  busy?: boolean; error?: React.ReactNode
  children?: React.ReactNode           // extra controls, e.g. the password field
  onConfirm(): void
}
```
Initial focus goes to the first interactive child if there is one, otherwise to Cancel — never to
the destructive button.

**Spinner / Skeleton / VisuallyHidden**

```ts
type SpinnerProps = { size?: 16|24|32; label?: string }
type SkeletonProps = { width?: number|string; height?: number|string; radius?: 'small'|'medium'|'full' }
```
`Spinner` inherits `currentColor`, is `role="status"`, and is `aria-hidden` inside an `aria-busy`
parent that already announces; under reduced motion the rotation becomes an opacity pulse.
`Skeleton` uses `--skeleton-bgColor` and is `aria-hidden`.

**UnderlineNav**

```ts
type UnderlineNavProps = { 'aria-label': string; children: React.ReactNode }
type UnderlineNavItemProps = { href: Href; selected?: boolean; counter?: number; children: React.ReactNode }
```
`<nav>` + `<ul>`; the selected item carries `aria-current="page"` and the
`--underlineNav-borderColor-active` underline. Used by `/u/[username]` with one item (R3-3).

**Icon** — thin `lucide-react` wrapper, size 16 (24 for empty-state glyphs), stroke 2. Exports only
the icons used, named semantically: `IconCheck`, `IconAlert`, `IconDevice`, `IconChevronDown`,
`IconSignOut`, `IconGear`, `IconPerson`, `IconEye`, `IconEyeOff`, `IconSun`, `IconMoon`,
`IconDeviceDesktop`, `IconGlobe`. **The only file allowed to import `lucide-react`.** Decorative
icons are `aria-hidden`.

---

## 6. Transport layer ①

`src/shared/lib/http/` is the only place that may call `fetch`. Nothing downstream sees a
`Response`.

### 6.1 Environment

`shared/config/env.ts` parses `process.env` through Zod at module load and **throws on a missing or
malformed value**.

```
NEXT_PUBLIC_API_URL=http://localhost:8000     # FastAPI origin, no trailing slash, no /api/v1
export const env: { readonly apiUrl: string; readonly apiBase: string }   // apiBase = `${apiUrl}/api/v1`
```

The entire client env surface. `SESSION_COOKIE_NAME`, `NEXT_PUBLIC_FEATURE_CHECK_EMAIL` and
`NEXT_PUBLIC_FEATURE_OAUTH` are deleted. No server-only variable exists — S-2 removed the last
candidate.

### 6.2 Typed paths

```ts
// shared/config/routes.ts
export type Href = string & { readonly __brand: 'Href' }
export type LoginNotice = 'password-changed' | 'deactivated' | 'session-ended'
export const routes: {
  home(): Href
  login(q?: { next?: string; notice?: LoginNotice }): Href
  signup(): Href
  forgotPassword(): Href
  resetPassword(q: { token: string }): Href
  verifyEmail(q: { token: string }): Href
  reactivate(q: { token: string }): Href
  profile(username: string): Href           // `/u/${encodeURIComponent(username)}`
  settings(): Href
  settingsSecurity(): Href
}

// shared/config/api-paths.ts
export type ApiPath = string & { readonly __brand: 'ApiPath' }
export const apiPaths: {
  checkEmail: ApiPath; session: ApiPath; register: ApiPath; login: ApiPath
  refresh: ApiPath; logout: ApiPath; logoutAll: ApiPath
  passwordForgot: ApiPath; passwordReset: ApiPath; passwordChange: ApiPath
  verifyEmailRequest: ApiPath; verifyEmailConfirm: ApiPath; reactivateConfirm: ApiPath
  sessions: ApiPath
  sessionById(jti: string): ApiPath          // A-4: `session` is GET /auth/session
  deactivate: ApiPath
  publicProfile(username: string): ApiPath
}
```

`me` is **not** declared: `GET /users/me` is never called (§8), and a declared-but-dead path invites
someone to call it.

### 6.3 `ApiError`

```ts
export type FieldIssue = { field: string; code: string; message: string }
export type ApiErrorInit = {
  status: number                  // 0 for a transport failure
  code: string
  message: string                 // the server's message; NOT rendered for a mapped code (§14.0)
  fields?: FieldIssue[]
  retryAfterSeconds?: number | null
  requestId?: string | null
}
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fields: readonly FieldIssue[]
  readonly retryAfterSeconds: number | null
  readonly requestId: string | null
  constructor(init: ApiErrorInit)
  fieldMap(): Readonly<Record<string, FieldIssue>>
  static is(value: unknown): value is ApiError
}
```

`ApiError.is` is a static brand check, not `instanceof`: `instanceof` across module realms (jsdom,
the Next server/client boundary) is unreliable, and a mis-narrowed error in the 401 path is exactly
the bug class this spec exists to prevent.

### 6.4 `normalizeError`

```ts
export function normalizeError(response: Response): Promise<ApiError>
export function normalizeThrown(cause: unknown): ApiError
```

`normalizeError` reads the body once and handles four shapes in order:

1. `{"error":{code,message,fields?}}` — the monolith's envelope, produced by `handlers.py` for
   **every** failure it handles, including 422 and the 413 from `BodySizeLimitMiddleware`. `fields`
   is absent, not empty, when no single input is at fault.
2. `{"detail":[{loc,msg,type},…]}` — raw FastAPI validation. `code = 'validation_error'`;
   `field = loc.slice(1).join('.')`. **The running monolith does not emit this** — its handler
   rewrites it into shape 1 — but it is one un-registered exception handler away from doing so and
   `FRONTEND_INTEGRATION.md` §3 still describes it. Flag C-3.
3. `{"detail":"…"}` — a bare Starlette `HTTPException` escaping above the app handlers.
4. Unparseable or empty body → `code = 'malformed_response'`, status preserved.

`normalizeThrown`: a `TypeError` from `fetch` → `{status: 0, code: 'network'}`; an `AbortError` →
`{status: 0, code: 'timeout'}`. Telling a user their password is wrong when the API is down is the
worst possible message. Both attach `retryAfterSeconds` and `requestId` when readable. Six paths,
six unit tests (§23.1).

### 6.5 Headers, request id, Retry-After

**`Authorization`** — attached by the client only, per the request's `auth` mode.

**`User-Agent`** — set by the browser; **JavaScript cannot override it**, so any code that tries is
dead code. The backend records it (truncated to 400 chars) and it is the only handle a user has on
"which one is my phone" in the device list. Playwright sets it at browser level (§2.7).

**`X-Request-ID`** — `crypto.randomUUID()`, satisfying the echo filter
`^[A-Za-z0-9._-]{1,128}$` (`request_id.py:13`).

> **Sent only when the API is same-origin with the page.** The preflight advertises `Accept,
> Accept-Language, Authorization, Content-Language, Content-Type` — broader than the configured
> `["Authorization","Content-Type"]` (`bootstrap.py:44`) because Starlette adds the safelisted
> names — and `x-request-id` is not among them. A preflight carrying
> `Access-Control-Request-Headers: x-request-id` answers **400 Bad Request**
> (`CONTRACT_PROBES.md` §3), so the request never leaves the browser. Guard:
> `new URL(env.apiUrl).origin === window.location.origin`, false on the server. Flag C-1.

**Reading headers back.** `access-control-expose-headers` is absent from every response
(`CONTRACT_PROBES.md` §4), so cross-origin JS can read neither `X-Request-ID` nor `Retry-After`.
`readRetryAfter(response): number | null` returns `null` in dev, and copy degrades:

```
seconds known → errors.too_many_requests_in    "Too many attempts. Try again in {duration}."
seconds null  → errors.too_many_requests       "Too many attempts. Try again in a few minutes."
```

Never retry a 429 automatically — the per-account penalty is `base << overshoot`
(`auth_throttle.py:143-150`). Flag C-2.

### 6.6 `refreshOnce()` — the load-bearing 20 lines

#### 6.6.1 The premise

`POST /auth/refresh` rotates the refresh token. Presenting an already-rotated one is not
unconditionally theft: `refresh_session.py:29` defines `ROTATION_GRACE = timedelta(seconds=10)` and
`_reject_unrevocable` (`:68-88`) revokes every session only when the row was rotated more than ten
seconds ago **and** its `revoked_reason is RevocationReason.ROTATED` (`:77`) — a reason written at
exactly one site, `:57`, the rotation itself. B-01 has shipped. What remains reachable from this
client is a cookie **we** rotated and still hold, presented more than ten seconds later; it fires a
real mass revocation, observed live (`CONTRACT_PROBES.md` §9).

```ts
// shared/lib/http/refresh-lock.ts
export type AccessToken = { value: string; expiresAt: number }   // epoch ms — declared HERE, once
export type AccessTokenStore = {
  get(): AccessToken | null
  set(response: { access_token: string; expires_in: number }): void
  clear(): void
}
export function registerAccessTokenStore(store: AccessTokenStore): void   // F-r1-3
export function refreshOnce(): Promise<AccessToken>
export function noteAuthenticated(): void        // clears EVERY terminal state
export function __resetRefreshLockForTests(now?: () => number): void
```

**F-r1-3 — layering.** `shared/` may never import `features/`. `doRefresh()` writes and clears the
access token **only** through the registered `AccessTokenStore`; it never imports
`features/session`. `AccessToken` is declared here and *re-exported* by `features/session`, so the
type exists once. `Providers` registers the store at boot; an unregistered client throws a clear
error rather than silently sending unauthenticated requests.

#### 6.6.2 Single-flight, and the order of the two checks

```ts
let inFlight: Promise<AccessToken> | null = null
let refreshBlocked: ApiError | null = null       // terminal state 1 — sticky, 401 only
let transientStartedAt: number | null = null     // terminal state 2 — monotonic, see 6.6.3

export function refreshOnce(): Promise<AccessToken> {
  if (inFlight) return inFlight                  // FIRST — see the ordering note below
  const blocked = evaluateTerminalStates()       // may promote the transient clock to a block
  if (blocked) return Promise.reject(blocked)
  inFlight = (async () => {
    // Layer 2 — across tabs in this browser profile. Serialises; does NOT deduplicate.
    // The waiter's request carries the ROTATED cookie, so it is not a replay.
    if (typeof navigator !== 'undefined' && 'locks' in navigator) {
      return navigator.locks.request('sh:auth-refresh', doRefresh)
    }
    return doRefresh()   // degraded: no Web Locks (insecure origin, old webview)
  })().finally(() => { inFlight = null })
  return inFlight
}
```

> **Ordering matters (F-r4-1).** `inFlight` is checked **before** the terminal states. The clock in
> §6.6.3 is started by an attempt at the moment it is *issued*, so evaluating it while that same
> attempt is still running can promote it to a hard block on the basis of an outcome that has not
> happened yet. Checking `inFlight` first makes a caller arriving mid-flight join that attempt and
> receive its real outcome. The invariant to hold onto: **no terminal state is ever evaluated
> against a clock started by an attempt that is still running.**

**Layer 1 is per-document by construction.** Two tabs, two Playwright pages, or a tab and an iframe
are separate JS realms; `inFlight` cannot and must not dedupe across them. **Two tabs cold-loading
correctly issue two refreshes**, serialised by the lock so they do not overlap. Anything asserting
"exactly one refresh across two tabs" is wrong, including the parenthetical in
`CONTRACT_PROBES.md` §9 — see §23.4.

#### 6.6.3 Terminal states, and the uncertainty window (F-r2-3, corrected by F-r3-1 and F-r4-1)

**State 1 — sticky block on 401.**

| | |
|---|---|
| Set when | `doRefresh()` rejects with **status 401** — the cookie is dead, gone, or revoked |
| While set | `refreshOnce()` rejects immediately with the stored `ApiError`, **no network call** — this is what stops N callers making N serial presentations |
| Cleared by | a successful refresh, a successful `POST /auth/login` or `/auth/register`, or `GET /auth/session` answering `authenticated: true`. All four go through `noteAuthenticated()`. Nothing else |

Those are exactly the ways a *new, valid* refresh cookie is known to be in the jar. One refresh per
**authentication epoch**, per document (§21 #1).

**State 2 — the uncertainty window.** A rejection that is not a 401 does not prove the cookie is
dead, so it must not sign anyone out; but it cannot be ignored either, because the most dangerous
shape on this branch hides inside it: the server rotated successfully and the response was lost, so
the browser holds a `ROTATED` cookie and does not know it. An aborted `fetch` discards the
response, so **the lost-`Set-Cookie` case is the timeout case** — this is the rule's designed
scenario, not a tail case.

*Why the window starts at issue, not at failure.* Write, for the attempt that failed:

```
t_req    the client issues the request                     (client monotonic clock)
t_rot    the server executes revoke(jti, ROTATED) and stamps revoked_at
t_fail   the client observes the failure
t_retry  the client issues the retry
t_check  the server evaluates `now() - revoked_at <= ROTATION_GRACE` at :79
```

The server's condition is `t_check − t_rot ≤ G`, `G = 10 s`. Two facts constrain us: `t_rot ≥
t_req` — the transaction cannot begin before the request arrives — and `t_check ≥ t_retry`.
Decomposing:

```
t_check − t_rot = (t_retry − t_req) + (t_check − t_retry) − (t_rot − t_req)
                = Δ_measured        + d_retry             − d_rot
```

`Δ_measured` is the only term the client can observe. `d_rot ≥ 0`, so the worst case is `d_rot = 0`
(the rotation happened the instant the request landed), and safety then requires
`Δ_measured + d_retry ≤ G`. Bounding `d_retry` — the retry's own request-to-`:79` latency — by the
timeout we give the refresh call, `T`, yields the client-side rule:

> **Permit a retry only while `0 ≤ Δ_measured ≤ G − T`.**
> Then any retry that reaches `:79` before its own timeout fires satisfies
> `t_check − t_rot ≤ (G − T) + T = G`. ∎

Dropping `d_retry` — as an earlier draft of this rule did — is not conservative: with
`Δ_measured = 9.9 s` and 0.3 s of retry latency the server sees ≈10.2 s and reaches `:83`.
Measuring from the failure rather than the issue is worse still, weaker by the whole of
`t_fail − t_req`. Measuring from issue also has the right emergent behaviour: **a failure that took
longer than `G − T` to observe leaves no window at all.**

*Clock domains (F-r4-2).* `t_rot` is stamped by PostgreSQL (`func.now()`,
`refresh_token_repository.py:47`) while `t_check` is read in the API process
(`datetime.now(UTC)`, `refresh_session.py:79`). With a co-located database the skew is
sub-millisecond and vanishes against a 5 s margin, but it enters the inequality as an additive term
if the database ever moves off-host: the safe form is `Δ_measured ≤ G − T − skew_max`. Note also
that PostgreSQL's `now()` is *transaction* time, not statement time — which is conservative in the
safe direction (an earlier `revoked_at` only shrinks the server's remaining grace), so the
derivation does not depend on which it is. See A-9.

Concretely, with `ROTATION_GRACE_MS = 10_000` and `REFRESH_TIMEOUT_MS = 5_000` (§6.6.4), the window
is **5 s from issue**, and a timed-out attempt leaves exactly zero.

```
on issuing an attempt:      transientStartedAt ??= monotonicNow()        // FIRST failure's issue
                                                                        // time wins; later
                                                                        // attempts never extend it
on success:                 noteAuthenticated()                          // clears BOTH states
noteAuthenticated():        transientStartedAt = null; refreshBlocked = null
on a 401 rejection:         refreshBlocked = <the ApiError>              // state 1 takes over
on a 429 rejection:         leave the clock untouched                    // F-r3-2, below
on network/timeout/5xx:     keep the clock running
evaluateTerminalStates():   if refreshBlocked -> reject
                            if transientStartedAt !== null and
                               (monotonicNow() - transientStartedAt) is negative
                               or > (ROTATION_GRACE_MS - REFRESH_TIMEOUT_MS):
                                 refreshBlocked = ApiError { status: 0, code: 'refresh_abandoned' }
```

> **Success clears both states (F-r4-1).** v4 cleared only the clock, so a block promoted while an
> attempt was in flight survived that attempt succeeding, and every later call rejected
> `refresh_abandoned` while the client held a fresh token and a valid cookie. A successful refresh
> is the most direct instance of the evidence `noteAuthenticated()` already accepts — the server
> just issued a new cookie and we just stored a new access token — so the success path calls
> `noteAuthenticated()` rather than reimplementing part of it. Combined with §6.6.2's ordering, the
> promotion is now both rarer and harmless.

`refresh_abandoned` maps to `errors.session_ended` (§14.2) and travels the ordinary ladder to
`/login`. Stopping is cheap; the alternative is the one action that can end every session.

**Which outcomes start the clock.**

| Outcome | Clock | Why |
|---|---|---|
| `network`, `timeout` | **starts** | Genuinely uncertain: the request may have rotated and the response been lost |
| 5xx | **starts** | Checked, not assumed. The rotation is an `UPDATE` in the request's transaction, committed at `refresh_session.py:65`; a rollback normally undoes it. But a connection lost after the server received `COMMIT` leaves the rotation durable while the client sees a 500 — an in-doubt transaction. Not provably non-rotating, so it stays uncertain |
| **429** | **does not start** (F-r3-2) | Provably non-rotating: `check_refresh` runs at `refresh_session.py:54`, before `decode_refresh` `:55` and before `revoke(…, ROTATED)` `:57`, so the request never reached the rotation. It also fails **open** on limiter outage (`auth_throttle.py:116-117`), so a 429 is always a real rejection, never a degraded one. Starting the clock here would hard-block a merely rate-limited user and sign them out for nothing |
| 401 | n/a | State 1 takes over |

**The clock is monotonic.** Use `performance.now()`, not `Date.now()`: wall clock jumps backwards on
NTP correction, on a user changing the clock, and around resume from suspend — and "a suspended tab
past ten seconds" is one of the triggers §22 C-13 names. A negative delta is treated as expired,
never as a fresh window. The time source is injected so §23.1 can advance it.

#### 6.6.4 Hard rules

- `doRefresh()` issues `POST /auth/refresh` with `credentials: 'include'`, **no** `Authorization`,
  **no** body, and is the only place in the codebase touching that path.
- **`doRefresh()` sets its own timeout, `REFRESH_TIMEOUT_MS = 5_000`** — it does **not** inherit
  `ApiRequest.timeoutMs`'s 15 s default. The value is load-bearing twice: it is the `T` in
  §6.6.3's inequality, and it must stay materially below `ROTATION_GRACE_MS` or the retry window is
  empty. The cost is that a legitimate refresh on a very slow network times out and, past the
  window, becomes a local sign-out; 5 s is far above the real cost of the operation (a JWT decode
  and two indexed writes), so this trades a rare inconvenience for the elimination of a mass
  logout. Raising it above 10 s is not a tuning decision — it silently disables the retry window.
- `inFlight` clears in `finally`; the two terminal states, not the promise, prevent storms.
- **No second code path may call `/auth/refresh`.** Not a retry helper, not a "warm the session"
  effect, not a test utility. `apiPaths.refresh` is referenced by exactly one module.
- No "someone refreshed recently, skip" shortcut. Tab B needs its own access token; tab A's is not
  shareable.

#### 6.6.5 The degraded path without Web Locks (S-Q6)

Two tabs may overlap; one is rejected 401 inside the grace. **Nothing retries it** — the hard rules
above forbid a retry helper and the 401 sets the sticky block — so the ladder calls
`unauthorizedHandler()` → `hardSignOut()` → `/login`. Recovery happens there: the session probe
runs `auth: 'optional'`, the jar now holds tab A's freshly rotated valid cookie, the probe answers
`authenticated: true`, `noteAuthenticated()` clears both terminal states, and §7.6's inverse
redirect replaces back to the target. The user is bounced through the login screen and lands back
where they were.

That bounce is the accepted cost of S-Q6. The false-message part is **not** accepted and is fixed
in §10.2: the `notice` Flash renders only while `status === 'anonymous'`, so a visitor whose probe
immediately resolves `authenticated` never sees "Your session has ended" for a session that did not
end. We still do not substitute a `localStorage` mutex — a non-atomic mutex that sometimes works
hides the failure — and refusing to refresh without a lock would convert a rare, now-bounded
problem into a common hard failure.

### 6.7 The client and the 401 interceptor

```ts
export type AuthMode = 'none' | 'optional' | 'required'
export type ApiRequest = {
  path: ApiPath
  method?: 'GET' | 'POST' | 'DELETE'
  body?: unknown
  auth?: AuthMode                 // default 'none'
  signal?: AbortSignal
  retryOn401?: boolean            // default: true when auth === 'required'
  timeoutMs?: number              // default 15_000 — NOT used by doRefresh(), see §6.6.4
}
export function apiJson<T>(req: ApiRequest): Promise<T>
export function apiVoid(req: ApiRequest): Promise<void>      // 202/204 endpoints
export function registerUnauthorizedHandler(fn: () => void): void
```

1. URL = `env.apiBase + path`. Always `credentials: 'include'` — the refresh cookie is
   `Path=/api/v1/auth`, verified on the wire (`CONTRACT_PROBES.md` §5).
2. `Content-Type: application/json` and a serialised body only when `body !== undefined`. Never a
   body on GET/DELETE. `Accept: application/json`. `X-Request-ID` per §6.5.
3. **Auth modes.** `none`: no token, no refresh, no retry. `optional`: attach the token if one is
   in memory, never refresh to obtain one, never retry — used by `GET /auth/session` and
   `POST /auth/logout`, both of which work from the cookie alone. `required`: if there is no token,
   or it is within 30 s of `expiresAt`, `await refreshOnce()` **before** sending.

   **When step 3's `refreshOnce()` rejects:** the request is **not** sent and the rejection
   propagates to the caller unchanged. A `network`/`timeout`/5xx/429 rejection renders as
   `errors.network` / `errors.timeout` / `errors.unknown` / `errors.too_many_requests*` and **does
   not sign anyone out**. A 401 rejection, or a `refresh_abandoned` rejection produced by §6.6.3,
   calls `unauthorizedHandler()` and renders as `errors.session_ended`. The rate at which transient
   rejections can repeat is bounded by §6.6.3, not by the caller.
4. `AbortSignal.timeout(timeoutMs)` merged with the caller's signal.
5. Non-2xx → `throw await normalizeError(response)`; 2xx → `response.json()` for `apiJson`.
6. **401 ladder** (only for `auth: 'required'` with `retryOn401 !== false`):

```
401 ─┬─ already retried once? ─▶ unauthorizedHandler(); rethrow
     └─ no ─▶ await refreshOnce()
                ├─ ok    ─▶ replay the original request exactly once
                └─ fail  ─▶ unauthorizedHandler() if the rejection is 401 or refresh_abandoned;
                            rethrow the ORIGINAL error
```

Exactly one retry. `apiPaths.refresh` and `apiPaths.login` are excluded from the interceptor
entirely: retrying a failed refresh through the refresh interceptor is an infinite loop, and the
login form owns its own 401 as a form error. `unauthorizedHandler` takes no argument — A-5 asked
for a `reason` so the interceptor could tell the session layer which case applied, v2 plumbed it and
then discarded it, and both branches redirect identically, so the honest fix is to delete it.

> ### The 401 ambiguity — both directions (C-4, A-1)
>
> `POST /auth/password/change` and `POST /users/me/deactivate` answer **401
> `invalid_credentials`** when the *password* is wrong (`change_password.py:58-60`,
> `account_lifecycle.py:52-59`) — the same status, code **and message** as an expired or revoked
> access token (`jwt_provider.py:56`, `dependencies/auth.py:34,42,49`). Observed live: the message
> is literally "Invalid email or password." on a screen with no email (`CONTRACT_PROBES.md` §6).
>
> **Direction 1.** Both requests set `retryOn401: false` and rely on step 3's proactive refresh, so
> the token was provably fresh when the request was sent. Otherwise a typo would refresh, re-POST
> the wrong password, spend another bcrypt verification and another throttle slot, and then sign
> out a user who merely mistyped.
>
> **Direction 2 (A-1).** A token revoked *server-side* does not move `expiresAt`, so the proactive
> refresh never fires and the 401 would be rendered as "wrong password" to a user whose session is
> dead. **Fix:** on a 401 from a request with `retryOn401: false`, issue one `GET /auth/session`
> (`auth: 'optional'`, which never refreshes). `authenticated: false` → `unauthorizedHandler()`;
> otherwise render `errors.wrong_password`. One extra round trip, on the error path only.

7. **429** — never retried; `retryAfterSeconds` attached; the form renders a countdown or the
   generic variant.
8. **503 `service_unavailable`** — "try again shortly", never "bad credentials". The monolith
   returns it from `login`, `register`, `check-email` and the mail endpoints when Redis is down
   (`auth_throttle.py:67,78,91,104`). `refresh` fails **open** (`:116-117`), so an existing session
   survives a cache blip.
9. **5xx** — generic copy; the monolith's 500 message is generic by design.

`unauthorizedHandler` is registered by `Providers` (`shared/` may not import `features/`).

---

## 7. Session model ① — R2-6, after S-3

Cancels `ARCHITECTURE.md` §4.1–§4.3 and D-02 in full. **No gating cookie, no Next-minted cookie, no
`middleware.ts`, no `/api/session` route handler.**

**Revised justification (S-3).** The "mostly public app" argument is dead — every route but six is
gated. What survives is sufficient: Next cannot mint a *truthful* cookie, because
`password/change`, `logout-all`, `deactivate` and reuse detection all kill sessions server-side with
nothing to notify the frontend, so any gate is re-checked on the client anyway. And it could not be
minted from server state in the first place: the refresh cookie is `Path=/api/v1/auth` on the API
origin (`CONTRACT_PROBES.md` §5) and never reaches the Next server. Accepted cost: an anonymous
visitor on a deep link sees a skeleton ~100 ms before redirecting to `/login`. No private data
flashes — none has been fetched.

### 7.1 Who holds what

| Secret | Where | Readable by |
|---|---|---|
| Refresh token | `HttpOnly; SameSite=Strict; Path=/api/v1/auth` cookie set by FastAPI (`Secure` in production; `REFRESH_COOKIE_SECURE=false` in dev) | nobody in JS; sent only to `/api/v1/auth/*` |
| Access token | **JS memory only**, module-level store, never persisted | this document only |

```ts
// features/session/model/access-token-store.ts
export type { AccessToken } from '@/shared/lib/http/refresh-lock'   // re-export, F-r1-3
export const accessTokenStore: AccessTokenStore & { subscribe(l: () => void): () => void }
```

Module-level with `useSyncExternalStore`; no Zustand, no context. `set()` computes
`expiresAt = Date.now() + (expires_in - 30) * 1000`; that skew is what §6.7 step 3 compares against.
`localStorage`/`sessionStorage` are forbidden for this value.

### 7.2 Three states — collapsing two of them is a bug

```ts
export type SessionStatus = 'unknown' | 'anonymous' | 'authenticated'
export type SessionState =
  | { status: 'unknown';       user: null }
  | { status: 'anonymous';     user: null }
  | { status: 'authenticated'; user: UserResponse | null }
export function useSession(): SessionState
```

`unknown` is the state before `GET /auth/session` has answered. Treating it as `anonymous` now
bounces **every** route to `/login` on every cold load, not merely `/settings` — S-3 made this
hazard worse. Every consumer handles all three. `CLAUDE.md` hazard #2.

> **Why `user` is nullable on the authenticated branch (F-5, 2026-10-12).** This line said
> `user: UserResponse` until C-3 was settled the other way. `SessionStatusResponse.user` is
> `UserResponse | null` and **not required** (`openapi.json`, `auth_schemas.py:59-63`), while the
> endpoint never actually answers `authenticated: true` without a user (`routers/auth.py:344-346`).
> The correlation the server honours is one the schema does not express, so C-3 decided the client
> treats a live session with no user as a **data defect and still renders what needs no handle**,
> rather than collapsing it to `anonymous` and throwing a signed-in person at `/login`. A
> non-nullable type here would force that collapse back. Consumers therefore handle three statuses
> **and** a null user on the third.

### 7.3 Bootstrap

`GET /api/v1/auth/session` — always 200, never rotates, answers `{authenticated, user?}`
(`CONTRACT_PROBES.md` §1). Cookie first, bearer second (`get_session.py:54-60`), so it works on a
cold load with no access token.

```ts
export const sessionQueryOptions: {
  queryKey: readonly ['session']
  queryFn: () => Promise<SessionStatusResponse>    // auth: 'optional'
  staleTime: 30_000
  retry: false
}
```

Fired once from `Providers` on every route including the six open ones — `/login` needs it to know
whether to redirect an already-signed-in visitor away, and it is the mechanism by which the
degraded path recovers (§6.6.5). On `authenticated: true` it calls `noteAuthenticated()`.

The probe accepts **either** credential, so it can answer `authenticated: true` from a bearer token
while the cookie is dead. Clearing the terminal states on that basis is benign rather than a hole:
per §1.2 the only reachable mass revocation needs a `ROTATED` cookie, so the worst case is pointless
round trips, not lost sessions.

Mapping: query pending → `unknown`; `data.authenticated === true` → `authenticated` with
`data.user`; anything else, **including a query error** → `anonymous`. A network failure resolving
to `anonymous` is deliberate: the alternative is an app stuck in `unknown` rendering skeletons
forever. The cost — an offline user bounced to `/login` — is the honest state.

`UserResponse.username` is typed `string | null` even though registration requires it (flag C-5).
Treat `null` as a data defect: render account areas that do not need a handle and hide the "your
profile" link rather than linking to `/u/null`. Do **not** add a "claim your username" control —
`POST /users/me/username` does not exist.

### 7.4 Lazy access-token acquisition

No access token is fetched at boot. The first `auth: 'required'` call triggers `refreshOnce()`.
After `login`/`register` the token comes straight from the response body.

### 7.5 Post-authentication sequence (S-Q1)

```
POST /auth/login → 200 {access_token, expires_in}
  accessTokenStore.set(response)
  noteAuthenticated()                                       // clears every terminal state
  await queryClient.invalidateQueries({ queryKey: queryKeys.session })   // → the user object
  router.replace(target)
```

The refetch is how `user` arrives; the login response does not carry it. `GET /users/me` would cost
the same round trip and create a second source of truth for the same object.

### 7.6 Route gating

Client-side only, and after S-3 it covers the whole `(app)` group.

```ts
export function RequireSession(props: { children: React.ReactNode }): React.ReactNode
```

| Status | Behaviour |
|---|---|
| `unknown` | render `<SessionSkeleton />` — header silhouette plus a content-shaped block |
| `anonymous` | `router.replace(routes.login({ next: currentPath }))` in an effect, and keep rendering the skeleton until the navigation happens. **Never** render gated content for one frame |
| `authenticated` | render children |

Placed in `app/(app)/layout.tsx`, so all four gated routes inherit it and `settings/layout.tsx`
carries only the nav. `currentPath` comes from `usePathname()` and passes through `safeNext()`
before becoming a query parameter.

`/login` and `/signup` do the inverse: when `authenticated`, `router.replace()` to the validated
`next` or `/`. The three `?token=` routes and `/forgot-password` do **not** redirect an
authenticated visitor — a signed-in user must still be able to use a reset link.

### 7.7 The `next` parameter

```ts
export function safeNext(raw: string | null | undefined): Href | null
```

Accepts only a value starting with exactly one `/`, not `//` or `/\`, containing no `\`, no scheme
(`:`) and no control characters; otherwise `null`, and the caller falls back to `routes.home()`. An
unvalidated `next` is an open redirect, and after S-3 **every** deep link by an anonymous visitor
round-trips through it. Unit-tested with the standard bypass corpus (`//evil.com`, `/\evil.com`,
`https://evil.com`, `/%2f%2fevil.com`, `javascript:`).

### 7.8 Sign-out, and every path that ends a session

```ts
export async function signOut(options?: { notice?: LoginNotice; callApi?: boolean }): Promise<void>
export function hardSignOut(): void   // sync, no network — no parameter
```

`signOut()` — every step runs even if an earlier one fails:

```
1  POST /auth/logout           auth:'optional'   (backend clears the cookie and revokes the
                                                  access token that called it)
2  accessTokenStore.clear()
3  queryClient.clear()         ← not optional
4  router.replace(routes.login({ notice }))
```

Step 3 is mandatory and separately called out because omitting it is invisible in manual testing:
without it the next user to sign in on this browser sees the previous user's cached session for one
frame. `clear()`, not `invalidateQueries`.

Logout is best-effort on the network: if step 1 fails, local state is cleared anyway.

`hardSignOut()` is the interceptor's path: steps 2 and 3, then
`router.replace(routes.login({ notice: 'session-ended' }))`.

**The redirect is unconditional (F-r2-2, corrected premise).** v1 redirected only on protected
routes. v2 removed that carve-out with the justification that the six open routes never make an
`auth: 'required'` call — **which is false**: `/verify-email`'s Resend button calls
`POST /auth/verify-email/request`, guarded by `CurrentUser` (`routers/auth.py:188-197`). The
conclusion still stands, on its real footing: the consequence is that a signed-in visitor whose
session dies while pressing Resend on `/verify-email` is redirected to `/login?notice=session-ended`
and loses the confirmation panel they were reading. **Accept it.** The session really is gone,
Resend really cannot work, and the alternative — leaving them on a page whose only control is dead —
is worse. Stated explicitly so the carve-out is not reinstated later by someone who notices the
bounce and assumes it is a bug.

Four server-side events end every session; the UI obligation is identical (§13):

| Event | Endpoint | Backend clears cookie |
|---|---|---|
| Change password | `POST /auth/password/change` | yes (`routers/auth.py:270`) |
| Deactivate | `POST /users/me/deactivate` | yes (`routers/users.py:55`) |
| Sign out everywhere | `POST /auth/logout-all` | yes (`routers/auth.py:179`) |
| Reset password via link | `POST /auth/password/reset` | yes (`routers/auth.py:247`) |

All four write `RevocationReason.LOGOUT`, so a cookie killed by any of them can be re-presented
without ever triggering a mass revocation (§1.2).

---

## 8. Data layer ①

TanStack Query owns everything the server owns. No server data in `useState`, none in a module
store. Client-owned state: the access token, the theme, the locale, per-form UI state.

```ts
export function createQueryClient(): QueryClient
// defaults:
queries:   { staleTime: 30_000, gcTime: 300_000, refetchOnWindowFocus: false,
             retry: (count, error) => ApiError.is(error) && error.status >= 500 && count < 2 }
mutations: { retry: false }
```

`retry: false` on 4xx is deliberate: retrying a 401 fights the refresh interceptor and retrying a
409 on register is pointless. Every mutation here has a side effect, so none is silently repeated.

```ts
export const queryKeys = {
  session: ['session'] as const,
  deviceSessions: ['device-sessions'] as const,
  publicProfile: (username: string) => ['public-profile', username] as const,
}
```

No `me` key: `/auth/session` already carries the same `UserResponse` (S-Q1). `GET /users/me` is
**not called on this branch**.

Forms: React Hook Form + `zodResolver`, `mode: 'onSubmit'`, `reValidateMode: 'onBlur'`.

```ts
export function applyFieldErrors<T extends FieldValues>(
  error: ApiError, setError: UseFormSetError<T>, allowed: readonly Path<T>[],
): { handled: boolean }
```

`allowed` whitelists the fields this form owns; an issue naming anything else falls through to the
form-level Flash, so a server that names an unknown field never leaves the user with an invisible
error.

---

## 9. Validation schemas ①

Transcribed from the monolith's **value objects and request schemas** — not from `openapi.json`,
whose `RegisterRequest.username` pattern permits `---`, `12345` and `admin`, all of which the domain
rejects. Type *generation* from `openapi.json` is a separate branch (§18). Every bound carries a
comment naming its source, and a unit test asserts it (§23.1).

### 9.1 Email — two layers, not one (F-r1-6)

| Layer | Where | Rule |
|---|---|---|
| Domain `Email` | everywhere | trim → lowercase (whole address) → `/^[^@\s]+@[^@\s]+\.[^@\s]+$/` → ≤70 chars after the transform (`email.py:7,9,20-28`) |
| Pydantic `EmailStr` | **`POST /auth/register` only** | a full RFC-grade validator on top (`user_schemas.py:18`). `LoginRequest.email` (`:32`) and `EmailSubmission.email` (`auth_schemas.py:34`) are bare `str` |

**Decision:** `signupSchema.email` keeps the loose structural rule. The client is therefore *looser*
than `/auth/register` for a handful of addresses (`a@b..c`, `a@-b.c`, quoted local parts), which
costs one round trip and never rejects a valid address. The compensating rule is in §10.3: a
`422 validation_error` whose `fields[]` names `email` renders **`errors.invalid_email`**, never the
raw pydantic string. Flag C-11.

Do not tighten the structural regex anywhere else: on `login` and `password/forgot` a client rule
stricter than the server rejects input the server accepts, and on `login` it also re-opens the
enumeration oracle (§9.4).

### 9.2 Username

Source `username.py`. Transform: **trim, then lowercase**; then

```
length 3–50 after the transform
/^[a-z0-9](?:[a-z0-9]|[_-](?![_-]))*[a-z0-9]$/    lowercase, digits, _ and -; starts and ends
                                                   alphanumeric; no repeated separator
not all digits (/^\d+$/ rejected)
not a reserved word (78 entries, below)
```

Uppercase is **lowercased, not rejected** — the server casefolds too. The field shows the
transformed value as the user types.

**A-7:** the server uses Python `str.casefold()`, the client JS `toLowerCase()`. They differ for a
few non-ASCII inputs — `straße` casefolds to `strasse` (8 chars, passes, registers fine) while
`toLowerCase()` leaves `straße`, which the client's pattern rejects. The client is marginally
stricter for those inputs. Accepted, not overlooked.

Reserved words — complete, from `RESERVED_USERNAMES` (`username.py:23-103`), stored as a
`readonly Set<string>` in `shared/config/constants.ts`:

```
about account admin administrator api assets auth billing blog callback cdn create css
delete docs edit explore favicon feed forbidden health healthz help images img invite js
legal login logout me messages mod moderator new news notifications null oauth official
openapi playbook playbooks pricing privacy public pull redoc register robots root
script-sh scriptsh search security self settings signin signup sitemap staff static
status step steps support system terms true false undefined user users u webhook webhooks
well-known
```

> **Client validation provably cannot catch two of the four rejections.** A handle that merely
> *looks like* an existing one answers **409 `username_already_taken`**, deliberately
> indistinguishable from a plain collision — confirmed live: `pr0beuser` against an existing
> `probeuser` → 409, no hint (`CONTRACT_PROBES.md` §7). A retired handle answers **409
> `username_retired`**. Neither is computable from the input, so the signup form validates shape and
> **must still handle a 409 on submit** (§10.3). The reserved list *is* catchable — `admin` → 422
> `invalid_username`, "This username is reserved." — so catching it client-side saves a round trip.

### 9.3 Password — a conjunction of two units (F-r1-2)

| Layer | Unit | Bound | Source |
|---|---|---|---|
| Pydantic request schema | **characters** | `min_length=8`, `max_length=72` | `user_schemas.py:19`, `auth_schemas.py:38,43`; `:12-14` concedes the mismatch |
| Domain `RawPassword` | **bytes (UTF-8)** | 8–72, plus no NUL | `password.py:6-7,17-23` |

Observed live: `"пароль1"` (7 chars, 13 bytes) → **422**, `fields[0] = {field:"password",
code:"string_too_short", message:"String should have at least 8 characters"}`
(`CONTRACT_PROBES.md` §2).

Because `bytes ≥ chars` in UTF-8, the two bounds collapse to **two binding checks**:

- `chars ≥ 8` implies `bytes ≥ 8` → the **character minimum** is the binding lower bound;
- `bytes ≤ 72` implies `chars ≤ 72` → the **byte maximum** is the binding upper bound.

The schema declares exactly these two, in this order, each with its own key:

| Check | Key | en | ru |
|---|---|---|---|
| `value.length >= 8` | `validation.password_too_short` | Use at least 8 characters. | Не менее 8 символов. |
| `byteLength(value) <= 72` | `validation.password_too_long_bytes` | Too long — at most 72 bytes. Accented and non-Latin characters count as more than one. | Слишком длинный — не более 72 байт. Буквы с диакритикой и нелатинские символы считаются за несколько. |

`byteLength(v) = new TextEncoder().encode(v).length`. `PasswordInput`'s counter surfaces the number
once it exceeds 64.

Applies to `signupSchema.password`, `changePasswordSchema.newPassword` and
`resetPasswordSchema.newPassword`. **Not to `loginSchema`** — §9.4.

No confirm-password field; no strength meter. Both would add UI making a claim the server does not
back.

### 9.4 Per-form schemas

| Schema | Fields | Rules |
|---|---|---|
| `loginSchema` | email, password | **presence only**, plus `email ≤ 320` / `password ≤ 1024` |
| `signupSchema` | email, username, password | §9.1 loose + §9.2 + §9.3 |
| `forgotPasswordSchema` | email | §9.1 loose (see §10.4) |
| `resetPasswordSchema` | token, newPassword | token per `tokenSchema`; newPassword §9.3 |
| `changePasswordSchema` | currentPassword, newPassword | current: presence + `≤1024`; new: §9.3; plus `new !== current` |
| `deactivateSchema` | password | presence + `≤1024` |
| `tokenSchema` | token | 1–512 chars, `/^[A-Za-z0-9_-]+$/` |

> **`loginSchema` is presence-only on purpose.** `authenticate_user.py:63-70` catches
> `InvalidEmailError` and `WeakPasswordError` and re-raises the blind `InvalidCredentialsError`,
> precisely so a 422 cannot reveal which inputs are worth trying — and `LoginRequest` is
> deliberately shape-free, with a comment saying so (`user_schemas.py:30-31`). A client that
> enforces the email shape or *any* password length on the login form re-creates that oracle.

`tokenSchema`'s pattern is **stricter than the server**, which caps length only
(`auth_schemas.py:28`). Safe today — a live link is 43 characters of url-safe base64, i.e.
`secrets.token_urlsafe(32)` (`CONTRACT_PROBES.md` §10, `redis_one_time_token.py:32`) — but it
depends on the issuer's alphabet: if that changed, a valid link would render the invalid-link panel
with no request ever sent. Kept, recorded as flag C-10.

---

## 10. Routes ② ③

| Open — by necessity | Gated by `RequireSession` |
|---|---|
| `/login`, `/signup`, `/forgot-password` | `/` |
| `/reset-password?token=` | `/u/[username]` |
| `/verify-email?token=` | `/settings` |
| `/reactivate?token=` | `/settings/security` |

The three `?token=` routes are open because a password-reset link is opened by someone who by
definition cannot sign in, and a verification link by someone who may not have.

Universal rules: pages are Server Components rendering a client feature component unless they need
`useSearchParams` at the top level; anything reading `useSearchParams` is wrapped in `<Suspense>`
with that page's skeleton; every page is dynamically rendered because the locale comes from a cookie
(§11); no page renders a control whose endpoint does not exist.

### 10.1 `/` — home ③

> **SUPERSEDED by D2.** `PLAYBOOKS_SPEC.md` §5.1 replaces this section in full: `/` is the signed-in
> user's playbook list, with data, a loading state, an error state, an empty state, pagination and
> `GET /api/v1/playbooks` under `auth: 'required'` on mount. Shipped on `feature/playbooks`.
>
> **Two consequences.** (1) §23.4 below justifies choosing `/settings/security` for the
> concurrent-refresh E2E because `/` "has no data of its own". The *setup check* is unaffected and
> still correct, but that stated reason is now false — all five `(app)` routes refresh on load, so
> the test may use `/`. (2) Sign-in lands on `/` (S-1), which now performs a real fetch.

The original text, kept for the reasoning: gated; renders the `(app)` layout — header and an empty
`<main>`. No data of its own, no loading state, no error state, and therefore no `auth: 'required'`
call on mount. Deliberately, literally empty (R3-2). Its job is to prove the chrome renders and to be
a safe landing target after signup (S-1).

### 10.2 `/login` ②

Open. `authenticated` → `router.replace(safeNext(next) ?? routes.home())`. Renders `(auth)` layout ·
`AuthCard` · `LoginForm` · links to `/forgot-password` and `/signup` · `PreferencesFooter`. Calls
`POST /auth/login` (`auth: 'none'`).

Fields: `email` (`autocomplete="email"`, `inputMode="email"`, `autoFocus`), `password`
(`autocomplete="current-password"`, reveal toggle). Real `<form>`, submits on Enter. Success → §7.5
→ replace to the validated `next` or `/`.

Query params: `next` (validated, §7.7) and `notice`:

| `notice` | tone | key |
|---|---|---|
| `password-changed` | success | `auth.notice.passwordChanged` |
| `deactivated` | info | `auth.notice.deactivated` |
| `session-ended` | warning | `auth.notice.sessionEnded` |

> **The notice renders only while `status === 'anonymous'`** (F-r2-5). On the degraded-refresh
> bounce (§6.6.5) the visitor arrives at `/login?notice=session-ended` holding a perfectly valid
> cookie; the probe resolves `authenticated` and §7.6 replaces straight back to the target. Gating
> the Flash on `anonymous` means they never see "Your session has ended" for a session that did not
> end. While `status === 'unknown'` it is not rendered either — one frame of nothing is better than
> a message that may be false.

An unrecognised `notice` renders nothing. **A-6:** these values are self-asserted by the URL and
carry no account information, so rendering them on an open route leaks nothing (§12 E-5).

Errors:

| Case | Rendering |
|---|---|
| 401, any code | **one** form-level `Flash tone="danger"`, `errors.invalid_credentials`. Never field-scoped, never "no account with that email", never a hint of deactivation |
| 429 | form-level Flash, Retry-After variant per §6.5; submit disabled while a countdown runs (only when the header was readable) |
| 503 | form-level Flash `errors.service_unavailable`. **Never** rendered as a credential problem |
| 422 | unreachable with a presence-only schema; map `fields` if it happens, else the generic Flash |
| network / timeout | `errors.network` / `errors.timeout` |

Edge cases: double submit prevented by `loading`; a password manager filling both fields and
submitting immediately must work, so the submit button is never gated on `onChange`; a deactivated
account's attempt is an ordinary 401 that also mails a restore link, and the UI says nothing about
it (§12 E-5). After S-3 this page is the funnel for every deep link.

### 10.3 `/signup` ②

Open. `authenticated` → replace to `/`. Renders `(auth)` layout · `SignupForm` · link to `/login`.
Calls `POST /auth/check-email` (inline) and `POST /auth/register`.

Field order, matching GitHub: `email` → `password` → `username`, with `autocomplete` `email` /
`new-password` / `username`.

**Inline email check.** On blur of a valid, changed email, `POST /auth/check-email`.
`{exists: true}` → a field-level notice plus a `Sign in` link. Non-negotiable: on blur only, never
per keystroke or on a debounce timer (30 / 15 min / IP); once per distinct value, memoised for the
life of the form; **every failure swallowed silently** — 429, 503, network, and 422 (the endpoint
constructs `Email(email)`, `check_email.py:28`); never blocks submit. The 409 on submit is
authoritative.

**Username availability is not pre-checked** — no endpoint exists.

Success: 201 with a session → §7.5 → `router.replace(routes.home())` (**S-1**). The account is
usable immediately; `email_verified_at` stays null and the verification row lives in `/settings`. Do
not gate the app on verification — the backend does not.

Errors:

| Case | Rendering |
|---|---|
| 409 `email_already_taken` | field error on `email` + inline `Sign in` link |
| 409 `username_already_taken` | field error on `username`. **Must not** speculate about look-alikes |
| 409 `username_retired` | field error on `username`, `errors.username_retired` |
| 409 `conflict` + `fields[]` | both fields at once. The envelope code is `conflict` (`base.py:39-50`), so branch on `fields[].code`, not the envelope |
| 422 `invalid_email` / `invalid_username` / `weak_password` | field error from `fields[0]`, our own copy |
| 422 `validation_error` | `fields[].field` is the bare body field name (`handlers.py:85`). Map through `applyFieldErrors`; **field copy comes from our keys, never from `fields[].message`** — untranslated English pydantic strings (`CONTRACT_PROBES.md` §2). `field: 'email'` → `errors.invalid_email`; `field: 'password'` → `validation.password_too_short`; anything else → `errors.validation_error_field` (§14.3) |
| 429 | form-level Flash; register is 5/hour/IP |
| 503 | form-level Flash `errors.service_unavailable` |

Edge cases: both email and handle taken → one round trip, both fields marked; registration succeeds
even if the verification mail fails to send, so the UI must not claim a mail arrived — the Settings
row says "Confirm your email address", not "we sent you an email"; typing `Marat` shows `marat`,
with `selectionStart` preserved.

### 10.4 `/forgot-password` ②

Open, and **does not redirect an authenticated visitor**. Renders `(auth)` layout · one `email`
field · Send · back-link to `/login`. Calls `POST /auth/password/forgot`.

Always **202**, for any address including a malformed one (`reset_password.py:41-45` returns
silently on `InvalidEmailError`). On 202 the form is **replaced** by a confirmation panel:

> `auth.forgot.sent` — "If that address is registered, a link is on its way. The link is valid for
> one hour."

The panel offers "Try a different address" and a link to `/login`.

**A-2.** The client keeps §9.1's shape check, so a malformed address never submits and shows a field
error instead of the confirmation. Not a leak — shape is not existence — and E-3 is worded "for any
*submitted* address" accordingly (§12).

A ~15-minute per-address cooldown means a second request inside it sends nothing and still answers
202. The UI must not distinguish, and must **not** offer a resend countdown — that would advertise a
cooldown which only exists for registered addresses.

Errors: 429 (10/hour/IP) → Flash; 503 → Flash (fails **closed**); network → Flash.

### 10.5 `/reset-password?token=` ②

Open, no redirect for authenticated visitors. Token TTL **1 hour**
(`PASSWORD_RESET_TTL_SECONDS=3600`), single use, purpose-bound.

| State | Behaviour |
|---|---|
| No `token`, or it fails `tokenSchema` | invalid-link panel immediately. **Do not render the form** |
| Form | new-password field (reveal toggle, byte counter); submit with the token from the URL |
| 204 | success panel: "Your password has been changed. All devices have been signed out." + primary link to `/login`. The page **must** run `accessTokenStore.clear()` and `queryClient.clear()` even for a signed-in visitor |
| 401 `invalid_reset_token` | invalid-link panel + primary link to `/forgot-password` |
| 422 | field error, form stays. **The token is still good**: `reset_password.py:72-73` constructs `RawPassword` *before* consuming it. Say so — `auth.reset.retrySameLink` |

A token in the URL is in the browser history and in the referrer of any outbound link, so this page
contains no external links. The success panel does not auto-redirect.

### 10.6 `/verify-email?token=` ② — and the one-shot guard (F-r1-5)

Open. Token TTL **24 hours**, single use, purpose-bound. Calls
`POST /auth/verify-email/confirm {token}` automatically on mount. No form.

```ts
export type TokenConfirmationState =
  | { phase: 'idle' } | { phase: 'submitting' } | { phase: 'success' }
  | { phase: 'invalid'; error: ApiError } | { phase: 'error'; error: ApiError }

export function useTokenConfirmation(args: {
  token: string | null
  submit: (token: string) => Promise<void>
}): TokenConfirmationState & { retry(): void }
```

**A reproduced bug, not a precaution.** `CONTRACT_PROBES.md` §10 shows the sequence end to end:
confirm → **204**, then the same token → **401 `invalid_verification_token`**. React StrictMode
double-invokes effects in development, so a naive `useEffect` spends the token on the first
invocation and shows "no longer valid" on the second — a bug that appears only in dev and looks like
a backend problem.

- The guard is a **module-level `Set<string>`**, not a `useRef` — a ref is per-mount and StrictMode
  remounts.
- A token enters the set when a request is **issued**.
- It **stays** on **204** or **401** — the outcomes that consume it (`verify_email.py:50`,
  `account_lifecycle.py:83`: consume is the first thing either use case does).
- It is **removed** on **status 0** (network/timeout), **429** or **≥500**, releasing `retry()`.
- Automatic submission happens at most **once per token per document**; `retry()` is user-initiated
  and permitted only from the `error` phase.

A 5xx is not *provably* non-consuming — Redis down raises before `consume`
(`redis_one_time_token.py:48-49` → `handlers.py:109-115`), a database failure raises after it — so
the justification is: a retry cannot make things worse. The token is either still valid, in which
case the retry succeeds, or already spent, in which case the retry returns 401 and renders the same
invalid-link panel the user would be stuck on anyway.

| State | Rendering |
|---|---|
| No/malformed token | invalid panel, no request issued |
| `success` | "Your email address is confirmed." If `authenticated`: invalidate `queryKeys.session` so the Settings badge flips, and link to `/settings`. If `anonymous`: link to `/login` |
| 401 | "This confirmation link is no longer valid or has already been used." If `authenticated`, a **working** Resend button (`POST /auth/verify-email/request`, `auth: 'required'` — `CurrentUser`-guarded, `routers/auth.py:188-197`; see §7.8 for what happens if the session dies mid-press). If `anonymous`, "Sign in and request a new link from Settings" + link to `/login` — **no Resend button**, because the control could not work |
| status 0 / 429 / 5xx | error panel with `retry()` |

Edge case: a signed-in user opening a *different* account's token succeeds for that other account
(the endpoint is unauthenticated and the token carries its own subject), so the copy is neutral and
the session cache is invalidated.

### 10.7 `/reactivate?token=` ②

Open. Token TTL **24 hours** (`REACTIVATION_TTL_SECONDS=86400` — flag C-7). Single use,
purpose-bound, same hook and guard semantics as §10.6. Confirming restores the account and issues
**no session**.

| State | Rendering |
|---|---|
| `success` | "Your account has been restored. Sign in to continue." + primary link to `/login`. No auto-sign-in, no session, no token stored |
| 401 | "This restore link is no longer valid." + link to `/login`. Do **not** explain how to get another: the link is only mailed in response to a login attempt on a deactivated address (§12 E-6) |
| status 0 / 429 / 5xx | retryable error panel |

There is no "Reactivate my account" button anywhere, and there must never be one.

### 10.8 `/u/[username]` — profile ③

**Gated** (S-3). Two columns: aside (`--profile-aside-width`) with a 96px identicon, `@handle` and
`Joined <Month YYYY>`; main column with an `UnderlineNav` of one item, `Overview` (R3-3). Calls
`GET /api/v1/users/{username}` **with `auth: 'none'`** — the endpoint is public
(`CONTRACT_PROBES.md` §8), so stating the mode explicitly stops anyone "fixing" it to `'required'`
and adding a refresh to a call that never needed one. This is the one route where the *page* is
gated and the *data* is not.

No Edit button, no followers, no repositories, no activity graph — no data exists. `Overview`
renders an empty region.

**Client-side fetch with a skeleton (S-2).** SSR is impossible: the refresh cookie is
`Path=/api/v1/auth` on the API origin (`CONTRACT_PROBES.md` §5), so the Next server can neither
authenticate a call nor determine whether the viewer is signed in; server-rendering and gating on
the client would ship the HTML to an anonymous reader. `generateMetadata` sets the title from the
route param without a fetch.

| State | Rendering |
|---|---|
| Loading | skeleton in the loaded layout's exact shape |
| 404 `user_not_found` | `notFound()` → `app/(app)/not-found.tsx`. Status is 200 because the fetch is client-side; accepted, since the page is gated and has no SEO role |
| 5xx / network | inline error panel with Retry. **Not** `notFound()` |

Edge cases: handles resolve case-insensitively, so when `data.username !== param`,
`router.replace(routes.profile(data.username))`; a malformed handle answers 404, not 422
(`get_public_profile.py:31-34`); a deactivated account's profile 404s immediately; a link shared
with a signed-out reader lands on `/login?next=/u/<handle>`.

### 10.9 `/settings` — Account + Danger zone ③

Gated. `SettingsNav` (Account · Security) · Account panel · Danger-zone panel. The user object comes
from the already-cached session query, so **this route issues no `auth: 'required'` call on mount** —
which is why §23.4 does not use it.

| Row | Content |
|---|---|
| Email | the address as text. No edit control — `PATCH /users/me` will not be built |
| Username | `@handle` as text, with "Your username is permanent and cannot be changed." A frozen field explained is fine; a disabled input is not |
| Email verification | non-null → `Badge tone="success"` "Verified" + the date. Null → `Badge tone="attention"` "Unverified" + a **working** `Resend confirmation email` button |

Resend: 202 → the button is replaced by an inline "Sent. Check your inbox." for the life of the
page. 429 → inline `errors.too_many_requests*`. 503 → inline `errors.service_unavailable`. A
~15-minute per-address cooldown silently sends nothing while still answering 202, and the endpoint
is also silent when the address is already verified (`verify_email.py:29-34`); the UI does not
second-guess either.

**Danger zone** — `Panel tone="danger"`, one action: `Deactivate account` (§13.2).

Loading: `SessionSkeleton` while `unknown`. A 401 surviving the interceptor → `hardSignOut()`.

### 10.10 `/settings/security` — password + devices ③

Gated. `SettingsNav` · Change-password panel · Device-sessions panel.

**`GET /auth/sessions` is `auth: 'required'` and runs on mount** — it is `CurrentUser`-guarded
(`routers/auth.py:287-292`) — which makes this the only gated route that acquires an access token as
part of loading. §23.4 depends on that fact.

**Change password** — `currentPassword` and `newPassword` (reveal toggle, byte counter). A permanent
`Flash tone="warning"` sits above the submit button **from first render**:

> `settings.security.changePasswordWarning` — "Changing your password signs you out on every
> device, including this one. You will need to sign in again."

Errors: 401 → the A-1 session probe of §6.7, then either `errors.wrong_password` on
`currentPassword` (session alive) or `hardSignOut()` (session dead); 422 → field error on
`newPassword` from our own keys; 5xx/network → panel-level Flash. Full flow in §13.1.

**Device sessions** — newest first (`refresh_token_repository.py:60`).

| Column | Source | Notes |
|---|---|---|
| Device | `user_agent` → `describeUserAgent()` | a deliberately dumb parser: browser + OS family, falling back to the raw string truncated to 60 chars with the full value in `title`. A **hint**, never authority |
| IP | `created_ip` | verbatim; `null` → `—` |
| Last used | `last_used_at ?? issued_at` | `Intl.RelativeTimeFormat`, absolute in `title` |
| Expires | `expires_at` | absolute date |
| — | `is_current` | `Badge tone="success"` "Current session" |

The current row has **no Revoke button**: revoking there would end the refresh chain while the access
token kept working for up to 15 more minutes (`manage_sessions.py:62-65`) — a confusing half-state.
Other rows get `Revoke` behind a `ConfirmDialog`.

Revoke → 204 → invalidate `queryKeys.deviceSessions`. **404 `session_not_found`** means the row was
stale, or belonged to another account — the backend answers 404 identically on purpose. Refetch and
show a neutral `Flash tone="info"`; not a failure.

Below the list: `Sign out everywhere`, `Button variant="danger"`, behind a `ConfirmDialog` (§13.3).

Loading: three skeleton rows. An empty list is impossible while authenticated, so there is no empty
state; if it happens, render the error panel, because the response is wrong.

### 10.11 `not-found` and `error` ③

**`app/not-found.tsx`** (root) — no chrome: wordmark, "There isn't a page here.", link to `/`.

**`app/(app)/not-found.tsx`** — the same content inside the gated layout.

**`app/error.tsx`** — client error boundary: "Something went wrong.", `Try again` wired to `reset()`,
a link to `/`. When the caught error is an `ApiError` carrying a `requestId`, render it as small
muted monospace text labelled `errors.requestIdLabel`; `requestId` is `null` cross-origin, so the
line is conditional. Never a stack trace; never the server `message` for a mapped code.

No `global-error.tsx`: it replaces the root layout, so it can use neither the token stylesheet nor
i18n.

---

## 11. Internationalisation ①

`next-intl`, no locale prefix, locale in a cookie (R2-4).

```ts
export const locales = ['en', 'ru'] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = 'en'
export const LOCALE_COOKIE = 'NEXT_LOCALE'
```

**Resolution** (`shared/i18n/request.ts`): the `NEXT_LOCALE` cookie if it parses → otherwise
negotiate from `Accept-Language` → otherwise `en`. `<html lang>` is set from the resolved value.

**The control (S-5).** A compact theme + language control in the **footer of the `(auth)` layout**,
plus radio groups in the account menu for signed-in users. Both render the same components from
`features/preferences`. Load-bearing: after S-3 the first screen anyone sees is `/login`, and
Russian must be reachable there by hand. Writing the cookie (`Max-Age` 1 year, `SameSite=Lax`,
`Path=/`, **not** `HttpOnly`) is followed by `router.refresh()`.

**Message files** `src/shared/i18n/messages/{en,ru}.json`. Namespaces: `common` · `nav` · `auth`
(`auth.login.*`, `auth.signup.*`, `auth.forgot.*`, `auth.reset.*`, `auth.verify.*`,
`auth.reactivate.*`, `auth.notice.*`) · `profile` · `settings` · `preferences` · `errors` (§14) ·
`validation` (§9).

`en.json` is the source of truth for the shape: `type Messages = typeof en` is declared to
next-intl's `IntlMessages` and `ru.json` is typed `Messages`, so a missing or extra Russian key
fails `tsc`. Both locales are complete; a missing key is a build error, not a runtime fallback.

```ts
export type ErrorContext = 'credentials' | 'password-confirmation' | 'generic'
export function errorCopyKey(error: ApiError, context: ErrorContext): string
```

`errors.unknown` is the fallback for any code not in §14. The server's `message` is rendered **only**
when the envelope code is unknown *and* the message is non-empty, never for a field (§14.3).

**The consequence, stated.** Reading a cookie in `getRequestConfig` makes every page dynamically
rendered: no static export, no ISR, no full-route cache. The accepted price of R2-4; it costs
nothing in practice, since every page bootstraps a session anyway.

---

## 12. Enumeration-blindness obligations ②

| # | Obligation | Backend fact |
|---|---|---|
| E-1 | `/login` renders **one** message for every 401, scoped to the form, never to a field | `authenticate_user.py` returns the same 401 for an unknown address, a malformed address, a wrong password, and an account with no password |
| E-2 | Never render "this email is not registered" or any variant, anywhere | the backend refuses to tell us |
| E-3 | For any **submitted** address, `/forgot-password` renders one identical confirmation (A-2) | always 202, including for a malformed address |
| E-4 | `/forgot-password` shows no cooldown, no countdown, no "already sent" state | the cooldown exists only for real addresses |
| E-5 | The UI never mentions deactivation **in response to, or in the vicinity of, an address the visitor supplied** (A-6). The self-asserted `notice=deactivated` on `/login` carries no account information and is exempt | `_offer_reactivation` mails a restore link and still raises the blind 401 |
| E-6 | `/reactivate`'s failure copy does not explain how to obtain a new link | explaining it would state that the address is deactivated |
| E-7 | Signup's 409 on a handle never speculates about look-alikes | `UsernamePolicy` reports a confusable as `username_already_taken` (`CONTRACT_PROBES.md` §7) |
| E-8 | `check-email` is used **only** on `/signup`, never on `/login` | on login it is an oracle |
| E-9 | 503 is never rendered as a credential failure on any screen | Redis-down answers 503 on login/register/check-email/mail |

E-1, E-2 and E-5 are what a well-meaning "improve the error message" commit will break; covered by
component tests (§23.2).

---

## 13. Destructive flows and the header ③

### 13.1 Change password — `POST /auth/password/change`

**Before submit:** the permanent warning Flash of §10.10, visible from first render.

**On 204,** in order, every step running even if one fails:

```
accessTokenStore.clear() → queryClient.clear() → router.replace(routes.login({ notice: 'password-changed' }))
```

Do not try to keep the user signed in: the access token that made the call is already revoked
(`change_password.py:62-67`) and the cookie is cleared. `/login` renders
`auth.notice.passwordChanged`.

**On 401:** the §6.7 A-1 probe first — session alive → the form stays and the field is marked;
session dead → `hardSignOut()`.

### 13.2 Deactivate — `POST /users/me/deactivate`

`Button variant="danger"` in the danger zone opens a `ConfirmDialog` containing a **password
field** — the endpoint requires it even though the caller is authenticated, so a stolen token cannot
lose somebody their account. The body lists all four consequences before the confirm button:

1. every session ends immediately, on every device;
2. the public profile stops resolving **immediately**;
3. the account can be restored for **30 days** (`ACCOUNT_GRACE_PERIOD_DAYS=30`) by trying to sign
   in — a restore link is mailed to the address on file;
4. after that it is deleted permanently and **the username is never reissued**.

Point 3 is told to the account's own authenticated owner about their own address, so it is not an
enumeration leak — but it must not appear anywhere an unauthenticated visitor can read it (E-5).
Confirm label: "Deactivate my account", not "OK". Initial focus is the password field.

**204** → the §13.1 clearing sequence with `notice: 'deactivated'`.
**401** → the A-1 probe, then the wrong-password error inside the dialog; the dialog stays open.

### 13.3 Sign out everywhere — `POST /auth/logout-all`

`Button variant="danger"` under the device list, behind a `ConfirmDialog` with no password: "This
ends every session, including this one." **204** → the same clearing sequence, redirect to
`routes.login()` with **no** notice — the user just asked for it. Do not offer this from the account
menu: one destructive control, one place.

### 13.4 The header (`widgets/app-header`) ③

Renders only inside `(app)`, therefore **only for authenticated users**. Left: the `script.sh` text
wordmark in `--fontStack-mono`, linking to `/` (S-4 — the SVG swap is one line, confined to
`wordmark.tsx`). Right: the account menu, triggered by a 20px `Avatar`:

```
Signed in as @handle          (MenuLabel, not actionable)
─
Your profile        → routes.profile(handle)    (hidden when username is null, §7.3)
Settings            → routes.settings()
─
Theme      ▸ System · Light · Dark      (MenuRadioGroup)
Language   ▸ English · Русский          (MenuRadioGroup)
─
Sign out            → signOut()
```

**No search box** (R4-1 — no endpoint), **no ⌘K** (R4-2). **No anonymous state**: after S-3 an
anonymous visitor never reaches a route that renders this widget.

---

## 14. Error contract ①②③

### 14.0 Never render the server's `message` for a mapped code

The worked example, from a live probe: a wrong `current_password` on `POST /auth/password/change`
answers

```json
{"error":{"code":"invalid_credentials","message":"Invalid email or password."}}
```

on a screen where **no email is involved at all** (`CONTRACT_PROBES.md` §6). The server string is not
merely off-tone — it is factually wrong, and rendering it would send the user hunting for an email
field that does not exist. `normalizeError` yields a `code`; the code selects a key in `errors.*`;
the key resolves in both locales. The server `message` is a diagnostic, not copy.

### 14.1 Codes the backend can emit

| `code` | Status | Key | en | ru |
|---|---|---|---|---|
| `invalid_credentials` (login) | 401 | `errors.invalid_credentials` | Incorrect email or password. | Неверная почта или пароль. |
| `invalid_credentials` (password re-check) | 401 | `errors.wrong_password` | That password is not correct. | Неверный пароль. |
| `invalid_refresh_token`, `unauthorized` | 401 | `errors.session_ended` | Your session has ended. Sign in again. | Сессия завершена. Войдите снова. |
| `invalid_verification_token` | 401 | `errors.invalid_verification_token` | This confirmation link is no longer valid or has already been used. | Ссылка подтверждения недействительна или уже использована. |
| `invalid_reset_token` | 401 | `errors.invalid_reset_token` | This password reset link is no longer valid. Request a new one. | Ссылка для сброса пароля недействительна. Запросите новую. |
| `invalid_reactivation_token` | 401 | `errors.invalid_reactivation_token` | This restore link is no longer valid. | Ссылка восстановления недействительна. |
| `email_already_taken` | 409 | `errors.email_already_taken` | An account with this email already exists. | Аккаунт с этой почтой уже существует. |
| `username_already_taken` | 409 | `errors.username_already_taken` | This username is taken. Try another. | Это имя пользователя занято. Выберите другое. |
| `username_retired` | 409 | `errors.username_retired` | This username is not available. | Это имя пользователя недоступно. |
| `conflict` | 409 | `errors.conflict` | Some of these details are already taken. | Некоторые из этих данных уже заняты. |
| `invalid_email` | 422 | `errors.invalid_email` | Enter a valid email address (70 characters maximum). | Введите корректный адрес почты (не более 70 символов). |
| `invalid_username` | 422 | `errors.invalid_username` | 3–50 characters: lowercase letters, digits, hyphen and underscore, starting and ending with a letter or digit. | 3–50 символов: строчные латинские буквы, цифры, дефис и подчёркивание; начинается и заканчивается буквой или цифрой. |
| `weak_password` | 422 | `errors.weak_password` | That password is too long — 72 bytes maximum. Accented and non-Latin characters count as more than one. | Пароль слишком длинный — максимум 72 байта. Буквы с диакритикой и нелатинские символы считаются за несколько. |
| `validation_error` | 422 | `errors.validation_error` | Check the highlighted fields. | Проверьте выделенные поля. |
| `too_many_requests` (seconds known) | 429 | `errors.too_many_requests_in` | Too many attempts. Try again in {duration}. | Слишком много попыток. Повторите через {duration}. |
| `too_many_requests` (seconds unknown) | 429 | `errors.too_many_requests` | Too many attempts. Try again in a few minutes. | Слишком много попыток. Повторите через несколько минут. |
| `service_unavailable` | 503 | `errors.service_unavailable` | This is temporarily unavailable. Try again in a moment. | Временно недоступно. Попробуйте через минуту. |
| `payload_too_large` | 413 | `errors.payload_too_large` | That request was too large. | Запрос слишком большой. |
| `session_not_found` | 404 | `errors.session_not_found` | That session has already ended. | Эта сессия уже завершена. |
| `user_not_found`, `not_found` | 404 | `errors.not_found` | Not found. | Не найдено. |
| `forbidden` | 403 | `errors.forbidden` | You do not have access to that. | Нет доступа. |
| `method_not_allowed`, `internal_error`, `bad_request` | 4xx/5xx | `errors.unknown` | Something went wrong. Try again. | Что-то пошло не так. Попробуйте снова. |

**`weak_password` says only what the code can mean.** It is the *domain* code
(`user_errors.py:19-21`), raised only by `RawPassword` (`password.py:17-23`) on bytes and NUL. By
§9.3's implication analysis, a `weak_password` reaching the UI means bytes > 72 or a NUL — never the
character minimum, which arrives as `validation_error` / `string_too_short`.

`invalid_credentials` maps to two keys by **caller-supplied context**, never by inspecting the URL —
the one context-dependent row, and it exists because the backend reuses one code for "who are you"
and "prove it is you".

### 14.2 Client-synthesised codes

| `code` | Key | en | ru |
|---|---|---|---|
| `network` | `errors.network` | Can't reach the server. Check your connection and try again. | Не удаётся связаться с сервером. Проверьте соединение и попробуйте снова. |
| `timeout` | `errors.timeout` | The server took too long to respond. Try again. | Сервер не ответил вовремя. Попробуйте снова. |
| `refresh_abandoned` (§6.6.3) | `errors.session_ended` | Your session has ended. Sign in again. | Сессия завершена. Войдите снова. |
| `malformed_response`, anything unmapped | `errors.unknown` | Something went wrong. Try again. | Что-то пошло не так. Попробуйте снова. |

### 14.3 Field-scoped errors (A-9 of round 1)

Field copy is chosen by `fields[].code`, **never** by `fields[].message`: the request-validation
handler emits pydantic types as codes and pydantic strings as messages (`handlers.py:85-88`), so
`fields[0]` on a short password is `{code: "string_too_short", message: "String should have at least
8 characters"}` — untranslated English (`CONTRACT_PROBES.md` §2).

Resolution order:

1. a domain code we map — `invalid_email`, `invalid_username`, `weak_password`,
   `email_already_taken`, `username_already_taken`, `username_retired` → its §14.1 key;
2. a pydantic code on a field we own → our own `validation.*` key for that field and rule
   (`string_too_short` on `password` → `validation.password_too_short`; anything on `email` →
   `errors.invalid_email`);
3. anything else → **`errors.validation_error_field`** — en "Check this field." / ru "Проверьте это
   поле."

`fields[].field` is already the bare body field name (`handlers.py:85`), so it maps directly onto the
RHF field name.

---

## 15. Function signatures — the load-bearing surface

```ts
// shared/config
export const env: { readonly apiUrl: string; readonly apiBase: string }
export type Href = string & { readonly __brand: 'Href' }
export type ApiPath = string & { readonly __brand: 'ApiPath' }
export type LoginNotice = 'password-changed' | 'deactivated' | 'session-ended'
export const routes: { /* §6.2 */ };  export const apiPaths: { /* §6.2 */ }
export const RESERVED_USERNAMES: ReadonlySet<string>
export const REFRESH_LOCK_NAME: string
export const ROTATION_GRACE_MS: number       // 10_000 — mirrors refresh_session.py:29 (C-13)
export const REFRESH_TIMEOUT_MS: number      // 5_000  — doRefresh()'s own timeout (§6.6.4)
export const REFRESH_RETRY_WINDOW_MS: number // ROTATION_GRACE_MS - REFRESH_TIMEOUT_MS (§6.6.3)

// shared/lib/http
export type FieldIssue = { field: string; code: string; message: string }
export class ApiError extends Error { /* §6.3 */ }
export function normalizeError(response: Response): Promise<ApiError>
export function normalizeThrown(cause: unknown): ApiError
export function readRetryAfter(response: Response): number | null
export function newRequestId(): string
export function canSendRequestId(): boolean
export type AuthMode = 'none' | 'optional' | 'required'
export type ApiRequest = { /* §6.7 */ }
export function apiJson<T>(req: ApiRequest): Promise<T>
export function apiVoid(req: ApiRequest): Promise<void>
export function registerUnauthorizedHandler(fn: () => void): void
export type AccessToken = { value: string; expiresAt: number }             // declared once
export type AccessTokenStore = {
  get(): AccessToken | null
  set(response: { access_token: string; expires_in: number }): void
  clear(): void
}
export function registerAccessTokenStore(store: AccessTokenStore): void    // F-r1-3
export function refreshOnce(): Promise<AccessToken>
export function noteAuthenticated(): void                 // clears BOTH terminal states (F-r4-1)
export function __resetRefreshLockForTests(now?: () => number): void       // injects the clock

// shared/lib
export function safeNext(raw: string | null | undefined): Href | null
export function byteLength(value: string): number
export function formatJoinedAt(iso: string, locale: Locale): string     // "Joined August 2026"
export function formatAbsolute(iso: string, locale: Locale): string
export function formatRelative(iso: string, locale: Locale, now?: Date): string
export function identiconCells(seed: string): { cells: readonly boolean[]; colorIndex: number }

// features/session
export function useSession(): SessionState
export const accessTokenStore: AccessTokenStore & { subscribe(l: () => void): () => void }
export type { AccessToken }                                                // re-export
export function signOut(options?: { notice?: LoginNotice; callApi?: boolean }): Promise<void>
export function hardSignOut(): void
export function RequireSession(props: { children: React.ReactNode }): React.ReactNode

// features/auth
export function useTokenConfirmation(args: {
  token: string | null; submit: (token: string) => Promise<void>
}): TokenConfirmationState & { retry(): void }
export function applyFieldErrors<T extends FieldValues>(
  error: ApiError, setError: UseFormSetError<T>, allowed: readonly Path<T>[],
): { handled: boolean }
export function errorCopyKey(error: ApiError, context: ErrorContext): string

// features/preferences
export function ThemeRadioGroup(props: { as: 'menu' | 'inline' }): React.ReactNode
export function LocaleRadioGroup(props: { as: 'menu' | 'inline' }): React.ReactNode
export function PreferencesFooter(): React.ReactNode
```

`identiconCells` uses a synchronous FNV-1a hash — not `crypto.subtle`, which is async and would
produce a hydration mismatch — and returns an index into the eight `--avatar-*` tokens.

---

## 16. Return shapes ①

Typed by hand in `features/*/api/*.ts` from `openapi.json`'s **schemas** (not its validation rules).

```ts
type AccessTokenResponse   = { access_token: string; token_type?: 'bearer'; expires_in: number }
type UserResponse          = {
  id: number
  email: string
  username: string | null
  email_verified_at: string | null
  created_at: string
}
type SessionStatusResponse = { authenticated: boolean; user?: UserResponse | null }
type EmailCheckResponse    = { exists: boolean }
type PublicProfileResponse = { username: string; joined_at: string }
type DeviceSessionResponse = {
  jti: string
  user_agent: string | null
  created_ip: string | null
  issued_at: string
  last_used_at: string | null
  expires_at: string
  is_current: boolean
}
type ErrorResponse         = { error: { code: string; message: string; fields?: FieldIssue[] } }
```

Called through `apiVoid` (no body): `logout`, `logout-all`, `password/change`, `password/reset`,
`verify-email/confirm`, `verify-email/request` (202), `password/forgot` (202), `reactivate/confirm`,
`users/me/deactivate`, `DELETE /auth/sessions/{jti}`.

All timestamps are ISO-8601 UTC and are formatted through `shared/lib/format/date.ts` with the
**app's resolved locale**. Never `toLocaleString()` at a call site.

---

## 17. Edge cases — consolidated

**Transport**

1. Two tabs cold-load together → both refresh, serialised by the lock. **Two refreshes is correct
   behaviour**, not a defect (§6.6.2, §23.4).
2. Repeated refreshes of a dead cookie → the sticky 401 block (§6.6.3).
3. A refresh that fails with `network`/`timeout`/5xx → propagates to the caller, no sign-out;
   bounded by the uncertainty window, which converts to the sticky block once
   `REFRESH_RETRY_WINDOW_MS` has passed **since the failed attempt was issued** (§6.6.3).
4. **The degraded-path bounce:** without Web Locks a loser is signed out locally, lands on `/login`,
   the probe finds the valid rotated cookie, `noteAuthenticated()` clears both states and §7.6
   replaces back to the target. The `notice` Flash is suppressed because `status !== 'anonymous'`
   (§10.2).
5. **A refresh that succeeds while the window had already been promoted to a block** — possible when
   an attempt was in flight as the clock expired — leaves **no residual block**: the success path
   calls `noteAuthenticated()` (§6.6.3, F-r4-1).
6. `navigator.locks` absent → degraded path, documented, not silently patched (S-Q6).
7. `Retry-After` unreadable cross-origin → generic copy, never a crash on `parseInt(null)`.
8. `X-Request-ID` cross-origin → not sent; the preflight would 400.
9. A 429 during a refresh (60 / 15 min / IP) → propagates as an ordinary transient rejection and
   **does not start the uncertainty clock**: `check_refresh` runs at `refresh_session.py:54`, before
   the rotation at `:57`, so nothing was rotated (F-r3-2).
10. `password/reset` clears the cookie even for an anonymous caller → a signed-in visitor using a
    reset link is signed out; the page clears local state (§10.5).
11. A 2xx with an unparseable body → `malformed_response`, not a `SyntaxError` escaping into a
    component.

**Session**

12. `unknown` is never rendered as anonymous — after S-3 this affects every route.
13. `username === null` → hide handle-dependent UI; never link to `/u/null`.
14. `GET /auth/session` fails with a network error → `anonymous`, not an infinite skeleton.
15. Another tab signs out → this tab holds an in-memory token until its next `required` call 401s.
    No cross-tab broadcast on this branch (§18).
16. A second user signs in on the same browser → `queryClient.clear()` in `signOut` prevents the
    first user's data flashing.
17. A session dying while pressing Resend on `/verify-email` → redirect to
    `/login?notice=session-ended`, losing the panel. Accepted (§7.8).

**Token routes**

18. StrictMode double-effect burning a single-use token → module-level guard; reproduced in
    `CONTRACT_PROBES.md` §10 (§10.6).
19. Absent or malformed token → invalid-link panel, **no request**.
20. A weak new password on `/reset-password` does not consume the token → say so.
21. A verification link opened by a different signed-in account → succeeds for the token's owner;
    neutral copy; session cache invalidated.

**Forms**

22. Password managers autofilling and submitting instantly → no `onChange`-gated submit.
23. `check-email` racing the submit → advisory; the 409 is authoritative.
24. Uppercase username → transformed, not rejected; caret preserved.
25. Both email and username taken → one round trip, two field errors.
26. `пароль1` (7 chars / 13 bytes) → rejected client-side by the character rule (§9.3).
27. A 20-character emoji password (80 bytes) → rejected by the byte rule, with a message that says
    *bytes*.

**Routes**

28. `/u/Marat` → canonical replace to `/u/marat`.
29. `/u/<reserved word>` → 404. A deactivated account's profile → 404 immediately.
30. `next=//evil.com` and friends → `safeNext` returns `null` (§7.7).
31. An anonymous deep link to any gated route → skeleton, then `/login?next=…`; no gated data has
    been fetched, so nothing leaks.
32. Revoking a stale session row → 404 handled as "already ended", not as a failure.

---

## 18. OUT OF SCOPE

**From `PLANNING.md` §3.4:** search box in the header · ⌘K palette · everything past identity —
playbooks, generation, CAS, `/pull`, risk banner, ToS · OAuth, MFA, PAT · profile tabs beyond
`Overview` · type generation from `openapi.json` in CI (`chore/openapi-types`).

**Added here:**

- **No Next middleware, no Next route handlers, no gating cookie** (R2-6).
- **No SSR of any gated page** — impossible, not merely undesirable (S-2, §10.8).
- **No `GET /users/me` call** — `/auth/session` carries the same object (S-Q1).
- **No account editing of any kind.** No disabled inputs standing in for it.
- **No "claim a username" flow** and **no "reactivate my account" button**.
- **No toast system.** Feedback is inline: `Flash`, field errors, panel state.
- **No password strength meter**, **no username availability check**.
- **No anonymous app chrome** — the header renders only inside `(app)` (§13.4).
- **No retry helper for `/auth/refresh`** — §6.6.3's terminal states replace it deliberately.
- **No cross-tab logout broadcast** (`BroadcastChannel`). Deferred; edge case 15.
- **No webfont**, no icon sprite, no image assets beyond `favicon.svg`.
- **No analytics, no error-reporting service, no service worker, no PWA manifest.**
- **No CSP** — the inline theme script would need a nonce.
- **No E2E in the per-commit gate** (R2-5), mitigated by §23.5.
- **No Storybook**, no visual regression tooling.
- **No changes to `../monolith/src/` or `../monolith/tests/`** (`CLAUDE.md`).

---

## 19. Contract changes

**None.** The frontend owns no schema, no API, no shared type consumed by another system, and no
persisted document. It is a pure consumer. Two writes outside `src/` are documentation, expected and
permitted: `../monolith/docs/BACKEND_ISSUES.md` (§22.2) and this repo's `CLAUDE.md` (§3.4).

---

## 20. Configuration and cross-module impact ①

### 20.1 Frontend

`.env.example` → `.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

One variable; `env.ts` throws at module load if it is missing or malformed.

### 20.2 The monolith dev stack — **already configured and running**

`monolith/.env` was created on 2026-09-07 (git-ignored) and the stack is up via
`cd monolith && make up`; secrets came from `make secrets`. This describes what exists.

| Variable | Value | Why it matters |
|---|---|---|
| `PUBLIC_BASE_URL` | `http://localhost:3000` | Default is `:8000`; left alone, emailed links point at the API and the three `?token=` routes are unreachable (`account_mailer.py:74,84,94,116`). Verified: a live link is `http://localhost:3000/verify-email?token=…` (`CONTRACT_PROBES.md` §10) |
| `REFRESH_COOKIE_SECURE` | `false` | Over http a `Secure` cookie is silently dropped and the refresh token vanishes with no error anywhere (**B-04**) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000` | Already the default; pinned explicitly |
| `ENABLE_API_DOCS` | `true` | Swagger at `/docs` |
| `EMAIL_BACKEND` | `console` | Mail is printed to the API log: `docker compose logs -f api \| grep -A6 'Email to'` — how the token links are obtained in dev and in E2E |

A probe account exists in the dev database: `probe@example.com` / `probeuser` /
`correct-horse-battery`. Use it for manual screen checks; do **not** hard-code it in tests — E2E
registers a throwaway account per test (§23.3).

**Deployment constraint (B-04).** Frontend and API must share a registrable domain in every
environment (`app.script.sh` + `api.script.sh`): the refresh cookie is `SameSite=Strict` and a
preview URL on a different site will never receive it. The monolith expects same-origin, which is
also the only configuration in which `X-Request-ID` can be sent and `Retry-After` read (§6.5).

**Deployment order:** none. The frontend deploys independently.

---

## 21. Critical paths

| # | Invariant | Blast radius if violated | Guarded by |
|---|---|---|---|
| 1 | **At most one `POST /auth/refresh` per authentication epoch, per document** — an epoch begins at a successful refresh, login, register, or a `session` probe returning `authenticated: true`, and ends when a refresh 401s or the uncertainty window expires (§6.6.3) | Serial presentations of a cookie **this client rotated** past the grace reach `refresh_session.py:83` and revoke every session. Narrower than it sounds: `:77` requires `revoked_reason is ROTATED`, written only at `:57`. But it is real and observed — `CONTRACT_PROBES.md` §9 caught `revoked 1 session(s)` in the API log | §23.1, §23.4 |
| 2 | **The uncertainty window is measured from the failed attempt's *issue* time, is `ROTATION_GRACE_MS − REFRESH_TIMEOUT_MS`, runs on a monotonic clock, is never evaluated while the attempt that started it is still in flight, and is cleared in full by any successful refresh** (§6.6.2, §6.6.3) | Measuring from the observed failure, or using the full grace, permits retries already past the server's window. Evaluating mid-flight, or clearing only the clock on success, strands a client that holds a perfectly good token behind a permanent `refresh_abandoned` | §23.1 |
| 3 | At most one replay per original request; `/auth/refresh` and `/auth/login` never enter the interceptor; `password/change` and `me/deactivate` never retry, and their 401 is disambiguated by a session probe (A-1) | A typo becomes a forced sign-out, or a dead session becomes an unfixable "wrong password" loop | §23.1, §23.2 |
| 4 | `refreshOnce()` reaches the token store **only** through the registered sink; `shared/` imports nothing from `features/` | Layer inversion; the rule stops being enforceable | Biome `noRestrictedImports`, §23.1 |
| 5 | At most one **automatic** confirm request per token per document; a user-initiated retry only after an outcome that did not consume the token | A valid link renders as dead — reproduced in `CONTRACT_PROBES.md` §10 — or a transient failure strands the user | §23.2 |
| 6 | No consumer treats `status !== 'authenticated'` as anonymous | After S-3, every route bounces to `/login` on every cold load | §23.2 |
| 7 | After any session-ending event, no cached server data from the previous session is readable | One user sees another user's data for a frame | §23.2, §23.3 |
| 8 | `safeNext()` discards anything that is not a same-site absolute path | Open redirect on the login screen — on the hot path after S-3 | §23.1 |
| 9 | No rendered string distinguishes an unknown address from a wrong password, or mentions deactivation near a supplied address | Silently undoes a deliberate backend property | §23.2 |
| 10 | The password rule enforces both binding checks (§9.3) | Untranslatable 422s on three of eleven routes | §23.1 |
| 11 | The `/login` notice Flash renders only while `status === 'anonymous'` | A user who was never signed out is told their session ended | §23.2, §23.4 companion |

---

## 22. Contract flags and the conflict log

### 22.1 Backend behaviour that can change silently

| # | Dependency | How it breaks us | Detection |
|---|---|---|---|
| C-1 | CORS request headers exclude `x-request-id`; a preflight carrying it answers 400 (`bootstrap.py:44`, `CONTRACT_PROBES.md` §3) | Our guard is an origin comparison, not a capability check | E2E in the cross-origin dev configuration |
| C-2 | No `access-control-expose-headers` on any response (`CONTRACT_PROBES.md` §4) | `Retry-After` and `X-Request-ID` unreadable cross-origin | Unit tests pin both branches |
| C-3 | `handlers.py:74-92` rewrites FastAPI's `{detail:[…]}` into the envelope, contradicting `FRONTEND_INTEGRATION.md:132` | We handle both | Unit tests for both shapes |
| C-4 | `password/change` and `me/deactivate` answer 401 `invalid_credentials` with the same code *and message* as an expired token (`CONTRACT_PROBES.md` §6) | Two meanings, one response; disambiguated by a probe, not by a server signal | Component test both directions |
| C-5 | `UserResponse.username` is nullable though registration requires it | Null branches dead in practice | Type-level |
| C-6 | Emailed link paths and the `?token=` parameter name (`account_mailer.py:74,84,94,116`) | A rename orphans three routes with no build failure | E2E follows a real link from the API log |
| C-7 | Reactivation TTL is 24 h, not 1 h (`settings.py:162`) | Only affects copy if we state a duration; we do not | — |
| C-8 | Refresh throttling fails **open** while login/register/check-email/mail fail closed (`auth_throttle.py:116` vs `:67,78,91,104`) | Our 503 copy assumes a session survives a Redis outage | — |
| C-9 | `GET /auth/session` is non-rotating and always 200 (`CONTRACT_PROBES.md` §1) | The whole R2-6 model rests on it, and the degraded path's recovery depends on it | E2E asserts the probe does not change the cookie |
| C-10 | One-time tokens are `secrets.token_urlsafe(32)` — 43 url-safe base64 chars, observed (`CONTRACT_PROBES.md` §10); our `tokenSchema` pattern depends on that alphabet, the API does not (`auth_schemas.py:28`) | A change of issuer renders valid links invalid with **no request sent** | Unit test pins the pattern |
| C-11 | `RegisterRequest.email` is `EmailStr`; `LoginRequest`/`EmailSubmission` are bare `str` | Signup accepts addresses the server refuses; the rejection is a pydantic `value_error` we map ourselves (§10.3) | Component test on the mapping |
| C-12 | Password bounds enforced twice in different units (`user_schemas.py:12-19`, `auth_schemas.py:38,43`, `password.py:6-7`) | A rule in one unit lets `пароль1` through (`CONTRACT_PROBES.md` §2) | §23.1 |
| C-13 | **Four coupled facts, one behaviour.** (a) `ROTATION_GRACE = timedelta(seconds=10)` (`refresh_session.py:29`); (b) the `revoked_reason is ROTATED` precondition at `:77`, with `ROTATED` written only at `:57`; (c) `revoked_at` is stamped `func.now()` (`refresh_token_repository.py:47`), i.e. PostgreSQL's **transaction** timestamp, read back against the API process's clock at `:79`; (d) `check_refresh` precedes the rotation at `:54` vs `:57`, which is what makes a 429 provably non-rotating | §1.2's risk posture, §6.6.3's window and its inequality, S-Q6's decision and §23.4's assertions all depend on all four. Shrinking the grace, widening the precondition to any revocation reason, moving the timestamp to `statement_timestamp()`, moving the database off-host (skew enters the inequality, A-9), or moving the throttle after the rotation each restore an earlier draft's world with no signal reaching this repo | `ROTATION_GRACE_MS` is one named constant citing its source; §23.1 pins the window arithmetic; §23.4's assertions hold either way |
| C-14 | `check-email` reports a deactivated address as `exists: true` (`check_email.py:26-28`) while `/u/<handle>` 404s immediately — a deactivation oracle | A backend property we neither create nor can fix | `BACKEND_ISSUES.md` entry only |

New flags append to `../monolith/docs/BACKEND_ISSUES.md` in that document's own format.

### 22.2 The conflict log itself must be corrected (A-11)

`../monolith/docs/BACKEND_ISSUES.md` lists nine entries as open that the monolith has since closed,
and **it is where v1's hallucinated `_handle_failed_revocation` came from**. Mark each closed entry
with the `file:line` that closed it and prune the summary table to the two still live.

| Entry | Closed by |
|---|---|
| B-01 concurrent refresh | `refresh_session.py:29,57,68-88`. **Partially closed:** the grace covers a tab race and the `ROTATED` precondition narrows the trigger to a token this client rotated — but a lost `Set-Cookie` or a suspended tab past ten seconds still revokes everything, observed live (`CONTRACT_PROBES.md` §9). The ask narrows to "make the grace explicit in the contract, or widen it" |
| B-02 no `check-email` | `check_email.py` |
| B-03 no CORS middleware | `bootstrap.py:39-46` |
| B-05 no session probe | `get_session.py` |
| B-06 three error shapes | `handlers.py:55-60` |
| B-07 no field-level errors | `handlers.py:82-89` |
| B-09 / B-10 account read-only, no reset | `change_password.py`, `reset_password.py`, `account_lifecycle.py` |
| B-12 no throttling | `auth_throttle.py` |
| **B-04** same-site cookie constraint | **live** — cited by §20.2 |
| **B-11** | **live** |

---

## 23. Testing

Coverage, not assertions. No test cases are written in this spec.

### 23.1 Unit — Vitest ①

`refreshOnce()` has three interacting states (`inFlight`, `refreshBlocked`, the transient clock) and
their transitions are the whole hazard. **These rows are stage ①'s first task — write them before
anything calls `refreshOnce()`.**

| Under test | Behaviour that matters |
|---|---|
| `normalizeError` | all six paths of §6.4, including a 2xx with an unparseable body |
| `readRetryAfter` | header present, absent (cross-origin), malformed |
| `refreshOnce` — dedupe | N concurrent callers in **one** document → exactly one network call; a rejection clears `inFlight` |
| `refreshOnce` — sticky block | a 401 rejection is cached: the second caller gets the same `ApiError` with **zero** network calls; `noteAuthenticated()` clears it; a `network`/`timeout`/5xx rejection does **not** set it |
| `refreshOnce` — uncertainty window | with an injected clock: measured from the **issue** time of the failed attempt, not its failure time — a call at `issue + REFRESH_RETRY_WINDOW_MS − ε` issues a request, a call at `+ ε` past it issues **none** and rejects `refresh_abandoned`; **a timed-out attempt (failure observed at `issue + REFRESH_TIMEOUT_MS`) leaves zero window**; a **429 does not start the clock**; a negative delta counts as expired; success and `noteAuthenticated()` reset it |
| `refreshOnce` — success clears every state (F-r4-1) | with an injected clock: start an attempt, advance past `REFRESH_RETRY_WINDOW_MS` so a concurrent caller promotes the clock to a block, then resolve the in-flight attempt successfully — **the next call issues a request rather than rejecting `refresh_abandoned`**, i.e. no residual block survives a refresh that succeeded |
| `refreshOnce` — ordering (F-r4-1) | a caller arriving while an attempt is in flight receives that attempt's outcome and does not evaluate the terminal states against the clock that attempt started |
| `registerAccessTokenStore` | an unregistered client throws a clear error rather than sending unauthenticated requests |
| http client | auth modes attach/withhold the token; the single replay; the two excluded paths; `retryOn401: false` on the two password-confirming endpoints; the A-1 probe on their 401; **step 3's rejection propagates unchanged and does not sign the user out for `network`/`timeout`/5xx/429**; `doRefresh()` uses `REFRESH_TIMEOUT_MS`, not the 15 s default |
| `safeNext` | the bypass corpus of §7.7 |
| zod schemas | every bound in §9; **`пароль1` (7 chars / 13 bytes) rejected by the character rule**; a 20-char emoji password (80 bytes) rejected by the byte rule; `loginSchema` accepts both; the complete reserved list; `tokenSchema`'s alphabet (C-10) |
| `byteLength` | ASCII, Cyrillic, emoji, combining marks |
| `errorCopyKey` | the `invalid_credentials` context split |
| field-error mapping | pydantic codes resolve to our keys, never to the server message |
| `identiconCells` | determinism across runs; the colour index is always a valid `--avatar-*` slot |
| date formatters | both locales, UTC input |

### 23.2 Component — Vitest + Testing Library ②③

| Under test | Behaviour that matters |
|---|---|
| `Field` | label association, `aria-invalid`, `aria-errormessage`, the reserved error line |
| `Button` | `loading` implies disabled and `aria-busy`; width does not change |
| `PasswordInput` | reveal toggle keeps value and caret and announces its state |
| `LoginForm` | one message for every 401 shape; 503 is not a credential error; both 429 variants; **the `notice` Flash renders while `anonymous` and is suppressed while `unknown` or `authenticated`** |
| `SignupForm` | the four 409 shapes land on the right fields; `conflict` with two `fields` marks both; a pydantic `value_error` on `email` renders `errors.invalid_email`; `check-email` failures — including 422 — are silent |
| `useTokenConfirmation` | double-mount issues exactly one request; a 401 keeps the token in the guard; a 503 releases it and `retry()` re-issues |
| `RequireSession` | skeleton for `unknown`, redirect for `anonymous`, content for `authenticated`, never content for one frame while anonymous |
| change-password / deactivate | a 401 with a live session marks the field and does **not** sign out; a 401 with a dead session signs out and does **not** say "wrong password" |
| `ChangePasswordPanel` | the warning is present before any interaction |
| `PreferencesFooter` | switching to `ru` on `/login` writes the cookie and re-renders in Russian (S-5) |

### 23.3 E2E — Playwright against the running monolith ③

- register → land on `/` (S-1) → navigate to `/settings` → the unverified row with a working Resend.
- login → header shows the account menu → sign out → back at `/login`.
- **guard (the main flow):** anonymous → `/settings` → `/login?next=/settings` → sign in → land on
  `/settings`. Repeat for `/` and `/u/<handle>`.
- token routes: read the link out of the API log fixture, follow it, assert the success panel;
  follow it again, assert the invalid-link panel (`CONTRACT_PROBES.md` §10 is the manual rehearsal).
- change password → signed out → `auth.notice.passwordChanged` on `/login` → the old password fails
  and the new one works.
- device list: a second browser context adds a row; revoking it from the first removes it.
- `/u/<handle>` renders the handle and the join month; `/u/<nonexistent>` renders not-found.

### 23.4 The two-tab concurrent-refresh regression ①

`e2e/concurrent-refresh.spec.ts`. The only automated guard on Critical Paths 1 and 2 and the only
thing exercising the Web-Locks branch at all (jsdom has no `navigator.locks`, §2.6).

**Setup.** Register a throwaway account in one browser **context** — one context = one cookie jar =
one Web Locks scope. Then open **two pages in that context** and navigate both to
**`/settings/security`** simultaneously (`Promise.all` over two `goto` calls). The route is not
incidental: it is the **only** gated route that issues an `auth: 'required'` call on load
(`GET /auth/sessions`, `CurrentUser`-guarded at `routers/auth.py:287-292`). `/` has no data of its
own (§10.1), `/settings` reads the cached session query (§10.9), and the session probe is
`auth: 'optional'` (§7.3) — navigating to any of those would record zero refreshes and pass against
an entirely broken `refreshOnce()`. Record every request to `**/api/v1/auth/refresh` across both
pages, with request and response timestamps.

**Setup check, asserted rather than assumed.** A single page loading `/settings/security` from cold
must issue **exactly one** refresh. If a future page gains an `auth: 'required'` call on mount, or
`/settings/security` loses its, this assertion fails loudly instead of the main test going quietly
vacuous.

**Expected count: at most one per page, two across the context.** Two pages are two JS realms, so
Layer-1 `inFlight` cannot dedupe across them, and §6.6.4 forbids the "someone refreshed recently,
skip" shortcut because tab B genuinely needs its own access token. `CONTRACT_PROBES.md` §9's
parenthetical — "the lock should leave exactly one" — falls into the same trap: it is true *within
one document*, where N callers collapse via `inFlight`, and false for the cross-tab case it was
written about.

**Assertions:**

1. **Count and ordering.** At least one `POST /auth/refresh` is observed (the test cannot pass
   vacuously); **no page issues more than one and no more than two are observed across the context**
   (the serial-repeat bound §6.6.3 exists to enforce); and the calls **do not overlap** — for every
   consecutive pair, the response to call *N* precedes the request of call *N+1*. Non-overlap is the
   lock's only observable.
2. Both pages end authenticated: the device list renders on both and neither is at `/login`.
3. `GET /auth/sessions` afterwards still returns at least one live session — the mass-revocation
   check.

> **Assert nothing about *which* 401 was received.** A within-grace loser and a true replay return
> the same status, code and message by deliberate design (`user_errors.py:67-68`) — confirmed live in
> `CONTRACT_PROBES.md` §9, where a genuine mass revocation was indistinguishable from an expired
> token on the wire.

**Companion degraded test.** Delete `navigator.locks` via an init script and repeat. It may observe
two overlapping refreshes and one 401. Assert that the **losing page ends authenticated on
`/settings/security`** — via the §6.6.5 bounce through `/login` — and that no "Your session has
ended" Flash was rendered (§10.2). It deliberately does not assert the absence of a 401: the
degraded path cannot promise it.

### 23.5 Stage gates (R4-3)

| Stage | Content | Gate |
|---|---|---|
| ① Foundation | §2 §3 §4 §5 §6 §7 §8 §9 §11 | `code-reviewer` → `docs/planning/CODE_REVIEW.md`, **plus a manual `pnpm test:e2e` run of §23.4** |
| ② Auth screens | §10.2–§10.7, §12, §14 | `code-reviewer` + `pnpm test:e2e` |
| ③ Chrome and account | §10.1, §10.8–§10.11, §13 | `code-reviewer` + `pnpm test:e2e` |

**Stage ① starts with the `refreshOnce()` state tests (§23.1), before anything calls it.** Standing
risks, named by the reviewer: S-3 makes the guard the app's primary control flow while R2-5 keeps
its E2E coverage outside the per-commit gate, so the per-stage manual run carries more weight than a
habit usually should; and `/settings/security` being the only route that refreshes on load is
load-bearing for §23.4, which is why that test asserts its own premise. The `(app)` guard and the
`(auth)` inverse redirect are ~20 lines each and neither has a type-level guarantee.

---

## 24. Assumptions Made

| # | Assumption | Why | Reversible |
|---|---|---|---|
| A-1 | System font stack, no webfont; supersedes `ARCHITECTURE.md` D-07 | D-07 existed to imitate Notion-on-macOS, and R1-3 cancelled Notion | Yes |
| A-2 | Primer green primary button, blue reserved for links and selection | GitHub's own hierarchy | Yes — one token |
| A-3 | The current session's row has no Revoke control | Revoking your own refresh chain leaves the access token alive up to 15 minutes | Yes |
| A-4 | `describeUserAgent()` is a deliberately dumb parser with a raw-string fallback | A UA-parsing dependency for one column is not worth the bytes | Yes |
| A-5 | Login validates presence only | `authenticate_user.py:63-70` converts shape failures into the blind 401 precisely so shape is not observable | **No** — reversing it re-opens E-2 |
| A-6 | `signupSchema.email` stays looser than `EmailStr`, compensated by the §10.3 mapping | A client-side approximation of RFC email is wrong in both directions | Yes |
| A-7 | `REFRESH_TIMEOUT_MS = 5_000`, giving a 5 s retry window (§6.6.3) | The value must be materially below `ROTATION_GRACE_MS` or the window is empty, and it is far above the real cost of a refresh (a JWT decode and two indexed writes). It trades a rare slow-network sign-out for the elimination of a mass logout | Yes, within `(0, ROTATION_GRACE_MS)`. Raising it to or above the grace silently disables the retry window and must not be done as a "tuning" change |
| A-8 | `d_retry` is bounded by `REFRESH_TIMEOUT_MS` in §6.6.3's inequality | A retry that reaches `:79` before its own timeout fires satisfies the bound. The residual — a request the client abandoned still arriving at the server later — is unbounded and cannot be fixed client-side; it is named rather than papered over | No client-side alternative exists |
| A-9 | Clock skew between PostgreSQL (`func.now()`, `refresh_token_repository.py:47`) and the API process (`datetime.now(UTC)`, `refresh_session.py:79`) is negligible against the 5 s margin | Sub-millisecond with a co-located database. If the database moves off-host, skew becomes an additive term and the safe form is `Δ_measured ≤ G − T − skew_max`. Note that `now()` being *transaction* time rather than statement time is conservative in the safe direction, so the derivation does not depend on that detail | Yes — reduce `REFRESH_RETRY_WINDOW_MS` by the skew budget, or set `T` higher |

---

## 25. Open Questions

| # | Question | Who answers | Blocking |
|---|---|---|---|
| Q1 | `/forgot-password` and the three `?token=` routes do not redirect an authenticated visitor (§7.6). Correct — a signed-in user may legitimately use a reset link — or should `/forgot-password` redirect to `/settings/security`? Recommendation: leave as specified | caller | No |
| Q2 | The account menu carries Theme and Language radio groups (§13.4) in addition to the auth-layout footer required by S-5. Confirm the duplication is wanted rather than footer-only | caller | No |
| Q3 | On a 429 whose `Retry-After` is unreadable (dev, cross-origin), the submit button stays enabled and the user may spend another attempt. The alternative is a fixed blind cooldown, wrong in production where the header *is* readable. Recommendation: leave enabled | caller | No |

None blocks implementation; stage ① can begin before any is answered.

---

## 26. Project Rules Loaded

| Source | What it constrained |
|---|---|
| `docs/planning/PLANNING.md` (incl. §3.5, §3.6) | R1-1…R4-3 and S-1…S-Q6; the route inventory and its S-3 revision; the stage split; verified versions and the corepack invocation |
| `docs/planning/SPEC_REVIEW.md` rounds 1–4 | 6+12 (closed in v2), 1+5 (closed in v3), 1+3 (closed in v4), 0+2 (closed here, §0.2) |
| `docs/planning/CONTRACT_PROBES.md` | Live behaviour: the character-count 422 (§2), the `x-request-id` preflight 400 (§3), the absent `expose-headers` (§4), the `Path=/api/v1/auth` cookie (§5), "Invalid email or password" on password change (§6), the username 422/409 pair (§7), the public profile endpoint (§8), the mass revocation observed and its indistinguishability from an expired token (§9), the StrictMode token burn reproduced and the token alphabet (§10), and the dev configuration of §20.2 |
| `docs/planning/STATE.md` | The resumption summary |
| `CLAUDE.md` (this repo) | Layering and import rules, named exports, kebab-case, no colour literals, no `fetch` outside the client, no path literals, no `any`, no `forwardRef`, **never create a commit**, log backend conflicts. Itself corrected by §3.4 |
| `docs/ARCHITECTURE.md` | §2 layering, §4.4 single-flight, §4.5 the 401 ladder, §5 data layer, §7 error handling, §9 config. §4.1–§4.3 and D-02 cancelled by R2-6; D-07 superseded by R1-3; §4.4 ¶1 corrected |
| `monolith/docs/FRONTEND_INTEGRATION.md` | The endpoint contract, auth model, error envelope, throttling, the flows, the emailed-link routes. Stale at `:26`, `:55-57`, `:132` |
| `monolith/docs/openapi.json` | Request/response **schemas** (§16); explicitly not validation rules (§9) |
| `monolith/src/.../value_objects/{email,password,username}.py` | Bounds, transforms, the reserved list, the byte password bound |
| `monolith/src/.../v1/schemas/{user,auth}_schemas.py` | `EmailStr` on register only; character-count password bounds; `LoginRequest`'s deliberate shapelessness |
| `monolith/src/.../use_cases/refresh_session.py` | `ROTATION_GRACE` `:29`; `check_refresh` `:54` **before** `revoke(… ROTATED)` `:57`; `_reject_unrevocable` `:68-88`; the `ROTATED` precondition `:77`; the grace comparison `:79`; the loser-only branch `:79-81`; `revoke_all_for_user(… REPLAY)` `:83`; the commit at `:65` |
| `monolith/src/.../repositories/refresh_token_repository.py:39-50` | `revoked_at = func.now()` — PostgreSQL's transaction timestamp, where the server's grace clock starts (C-13, A-9) |
| `monolith/src/.../unit_of_work.py` | The rotation is committed with the request's transaction, which is why a 5xx is in-doubt rather than provably non-rotating (§6.6.3) |
| `logout.py:43`, `logout_everywhere.py:30`, `change_password.py:64`, `account_lifecycle.py:63`, `reset_password.py:84`, `manage_sessions.py:67` | Every other revocation writes `LOGOUT`, which narrows the mass-revocation precondition |
| `monolith/src/.../errors/handlers.py` | The single envelope including 422; `Retry-After`; `WWW-Authenticate`; `loc[0]` stripping; pydantic codes and messages as field data; `_handle_unexpected` for a bare exception |
| `monolith/src/app/bootstrap.py` | CORS request headers and the absent `expose_headers` |
| `monolith/src/.../config/settings.py` | `PUBLIC_BASE_URL`, TTLs, the 30-day grace, throttle limits, the default CORS origin |
| `monolith/src/.../services/auth_throttle.py` | Which throttles fail open and which fail closed; the refresh limiter failing open at `:116-117` |
| `monolith/src/.../routers/{auth,users}.py` | Which endpoints clear the refresh cookie; the non-rotating probe; `is_current`; `CurrentUser` on `verify-email/request` `:188-197` and on `sessions` `:287-292` |
| `monolith/CLAUDE.md` | `../monolith/src/` and `../monolith/tests/` are off limits from this repository |
