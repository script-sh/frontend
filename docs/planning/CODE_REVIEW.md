# Code Review: basic-auth — stage ① (foundation) — Round 1

Reviewed tree: `/home/marat/Documents/shell.sh/frontend/.worktrees/basic-auth`, everything
under it except `docs/`. This worktree has no commits of its own on top of its branch point
(`git status --short` shows only `??` for every file), so there is no diff to read — the
review is of the working tree in full, against `docs/planning/SPEC.md` v5 (§2, 3, 4, 5, 6, 7,
8, 11, 14, 15, 21, 23.1), `docs/planning/SPEC_REVIEW.md`'s watch list, live evidence in
`docs/planning/CONTRACT_PROBES.md`, the test plan in `docs/planning/TESTS.md`, `CLAUDE.md`,
and `../../../monolith/src` (read-only, ground truth).

Date: 2026-09-09
Previous review: None (r1)
Spec: `docs/planning/SPEC.md` v5

## Summary

Status: **REJECTED**
Blocking: 3   Advisory: 5
Key finding: the unit test meant to prove "a successful refresh clears every terminal state,
not just the clock" (`refresh-lock.test.ts`, "clears a promoted clock when a refresh
succeeds") never actually promotes `refreshBlocked` before the successful call, so a
regression that deletes exactly `refreshBlocked = null` from `noteAuthenticated()` — leaving
the clock-clearing line intact — passes all 11 tests. The production code itself is correct;
the test that is supposed to prove it is not.
Next step: fix the test in finding F-1, write the missing `client.ts` unit tests (F-3), and
either do the `CLAUDE.md` rewrite §3.4 requires or explicitly move it off this stage's gate.

## Verification commands

Re-ran as instructed; all four passed, matching the handoff claim:

```
pnpm lint        → Checked 79 files. No fixes applied. lint:tokens clean.
pnpm typecheck   → clean, no output
pnpm test        → 3 files, 11 tests, all passed
pnpm build       → compiled, typechecked, 1 static page generated
```

## Findings

| ID | File:line | Finding | Severity | Category |
|---|---|---|---|---|
| F-1 | `src/shared/lib/http/refresh-lock.test.ts:100-114` | The test titled "clears a promoted clock when a refresh succeeds" never causes `refreshBlocked` to become non-null before its assertions. Trace: call 1 fails at `clock=0` (`transientStartedAt=0`); call 2 runs at **the same `clock=0`** (no `advance()` between them) so `evaluateTerminalStates()` never promotes anything, and it succeeds, which clears `transientStartedAt` back to `null` via `noteAuthenticated()` at `refresh-lock.ts:100`. Only *then* does `advance(REFRESH_RETRY_WINDOW_MS * 10)` run, at which point both terminal-state fields are already `null` — so the third call succeeds trivially, not because a promotion was cleared. Concretely: mutate `noteAuthenticated()` at `refresh-lock.ts:45-48` to `transientStartedAt = null` only, dropping `refreshBlocked = null` — none of the 7 `refreshOnce` tests goes red, because in every one of them, whenever `refreshBlocked` would need clearing, it was never set to begin with (tests 1-3 and 6-7 never call a code path that sets it before an expected success; test 4 sets it via a real 401 but never attempts a subsequent call; test 5 never lets the clock actually cross the window while unresolved). This is exactly Critical Path #2 (`SPEC.md` §21, "cleared in full by any successful refresh") and `TESTS.md` row 5 ("Успех снимает всё" — an update that succeeds *while the clock has already moved into blocking territory* does not leave a residual block) — the row's own premise (clock already in blocking territory before the success) is never constructed in the test body. Production code (`refresh-lock.ts:45-48`) is correct; the test asserts something weaker than its name and than §21 requires. | BLOCKING | MAINTAINABILITY |
| F-2 | `CLAUDE.md` (whole file) | `SPEC.md` §3.4 (A-10) names four corrections to `CLAUDE.md` as an explicit stage-① deliverable ("переписать в рамках этапа ①" — restated in `docs/planning/STATE.md`'s "Незакрытые хвосты"). None have been applied: the file still prescribes the three deleted env vars (`SESSION_COOKIE_NAME`, `NEXT_PUBLIC_FEATURE_CHECK_EMAIL`, `NEXT_PUBLIC_FEATURE_OAUTH` — compare to the actual, minimal `src/shared/config/env.ts:3-8`, which parses only `NEXT_PUBLIC_API_URL`), still links the nonexistent `.claude/docs/BACKEND_ISSUES.md`, still calls `DESIGN_SYSTEM.md` "Notion tokens" (the actual tokens are GitHub Primer, `src/shared/styles/tokens.css`), and hazard #3 still asserts the API "has no verification, reset, or account-write endpoints," which `SPEC.md` itself calls false since August. This is a named, unambiguous, easily-verified deliverable of this stage that was not attempted at all. | BLOCKING | DOC_DRIFT |
| F-3 | `src/shared/lib/http/client.ts` (no test file exists) | There is no unit test for the 401 interceptor at all (`find src -name "*.test.ts"` returns only `safe-next.test.ts`, `refresh-lock.test.ts`, `normalize-error.test.ts`). `SPEC.md` §23.1 lists "http client" as a required unit-test row — auth-mode token attach/withhold, the single replay, the two excluded paths, `retryOn401: false` on the two password-confirming endpoints, the A-1 session-probe disambiguation, and that a `network`/`timeout`/5xx/429 rejection propagates without signing out — and Critical Path #3 (`SPEC.md` §21) names §23.1 as one of its two guards. `client.ts` is fully built and independently testable by mocking `fetch`, the same way `refresh-lock.ts` was tested before any caller existed; nothing about it depends on the not-yet-built auth/account screens. `TESTS.md`'s "what is deliberately not tested" section (safe to skip: happy paths guaranteed by types, `shared/ui` rendering, the cross-tab race) does not mention the interceptor, so its absence reads as a gap rather than a scoped-out decision. I traced the implementation by hand (`client.ts:107-145`) and it matches the spec (exactly one retry at `:136-140`; `EXCLUDED_FROM_INTERCEPTOR` at `:22` correctly holds only `apiPaths.refresh`/`apiPaths.login`; `resolveAmbiguous401` at `:87-95` correctly probes `auth: 'optional'` before deciding), so this is a coverage gap, not a known-wrong implementation. | BLOCKING | MAINTAINABILITY |
| F-4 | `src/shared/lib/query/query-client.ts:23-34`, `src/shared/providers/query-provider.tsx:8-13` | `registerQueryClient`/`getQueryClient` is a module-level singleton mutated inside a `useState` lazy initializer of a `'use client'` component. That initializer runs during the server-side render pass too (Next's SSR renders client components for the initial HTML), so on a Node process serving concurrent requests from different users, each request's render briefly overwrites the same module-level `activeQueryClient`. Nothing in this codebase currently reads `getQueryClient()` from a Server Component or Route Handler — only `features/session/model/sign-out.ts`, invoked from browser event handlers/the interceptor — so this is inert today, but nothing enforces that boundary at the type level, and it is exactly the shape of a cross-request data leak once a server-side caller is added. Not required by any test today. | ADVISORY | SECURITY |
| F-5 | `.env.example` (absent) | `SPEC.md` §3.1's tree and `CLAUDE.md`'s own Environment section both reference `.env.local, from .env.example`, but no `.env.example` exists anywhere in the tree (only the git-ignored `.env` and `.env.local`, both present with real content). A contributor cloning this branch has no committed template naming the one required variable, `NEXT_PUBLIC_API_URL`. | ADVISORY | DOC_DRIFT |
| F-6 | `src/app/error.tsx:8-19`, `src/shared/i18n/messages/en.json` (`errors.requestIdLabel`) | The `errors` namespace defines `requestIdLabel`, but `error.tsx` never renders it or `error.digest` anywhere — the only per-incident correlator a user could read back to support is silently dropped. Low-severity since no spec section in scope for this stage mandates surfacing it, but the translation key exists for exactly this and nothing consumes it. | ADVISORY | MAINTAINABILITY |
| F-7 | `src/features/session/model/sign-out.ts:31` | `SPEC.md` §6.7 says "`unauthorizedHandler` is registered by `Providers`"; the actual registration is a module-top-level side effect of importing `sign-out.ts` (`registerUnauthorizedHandler(hardSignOut)` runs on module evaluation, not from inside `Providers`). It works correctly today only because `src/app/layout.tsx:36` mounts `<SessionBoundary />` from the `features/session` barrel, which transitively evaluates `sign-out.ts`. Functionally sound, but it is a deviation from the spec's stated wiring that is easy to break silently if someone ever imports `RequireSession` or another named export from a deep path instead of the barrel, or splits the barrel. | ADVISORY | MAINTAINABILITY |
| F-8 | `biome.json` overrides (5 total) | Five scoped rule suppressions exist, not four as `docs/planning/STATE.md` (out of review scope, noted for completeness only) describes: `noDefaultExport` (framework-mandated files, justified), `noImportantStyles` in `src/shared/styles/**` (justified — `prefers-reduced-motion` must win), `noDangerouslySetInnerHtml` in `src/app/layout.tsx` (justified — synchronous theme script avoids a flash of wrong theme), `noControlCharactersInRegex` in `src/shared/lib/safe-next.ts` (justified — this *is* the control-character guard), and `noDocumentCookie` in `src/features/preferences/model/use-locale.ts:16` (justified — matches `SPEC.md` §11's mandated cookie write exactly: `Max-Age` 1 year, `Path=/`, `SameSite=Lax`, no library). All five are scoped to one file each and none hides an unrelated violation. Not a finding against the code — recorded because the coordinator asked for a judgment on each. | — | — |

## Layering indirections — assessed individually

- **`registerAccessTokenStore` / `requireStore`** (`refresh-lock.ts:20-37`) — genuinely required: `shared/lib/http` needs to read/write the access token but `shared/` may never import `features/session`, which owns the store. Matches spec F-r1-3 exactly, including the "unregistered client throws" guard.
- **`registerUnauthorizedHandler`** (`client.ts:24-32`) — genuinely required for the same reason: the interceptor lives in `shared/` and must trigger `hardSignOut()`, which lives in `features/session`. See F-7 above for a wiring-location nit; the pattern itself is correct.
- **`registerQueryClient`/`getQueryClient`** (`query-client.ts:23-34`) — not solving a `shared/`→`features/` boundary problem (that direction is already legal: `features/` may import `shared/`). It solves a different, real problem: the live `QueryClient` instance is created once per mount inside a client component's `useState`, and `features/session/model/sign-out.ts` is a plain function (callable from a non-component context via `registerUnauthorizedHandler`), so it cannot call the `useQueryClient()` hook to reach that same instance. The register/get bridge is the standard escape hatch for that constraint, not ceremony. See F-4 for the one real cost of this design.
- **`router-registry.ts`** (`useRegisterSessionRouter`/`getSessionRouter`) — genuinely required: Next's App Router only exposes `useRouter()` as a hook, and `signOut()`/`hardSignOut()` must be callable from outside a component's render (again via `registerUnauthorizedHandler`). There is no imperative global router in App Router to fall back on. Entirely internal to `features/session`; does not touch the `shared/`↔`features/` boundary at all.
- **`SessionBoundary`** (`session-boundary.tsx`) — a small always-mounted client component whose only job is to call the two hooks above from a stable point in the tree, because the root layout is an async Server Component and cannot call hooks itself. This is the standard Next.js pattern for client-only root wiring, not a layering workaround. Its placement beside `Providers` rather than inside it is a minor deviation from the spec's prose ("fired once from `Providers`") without functional consequence, since both are mounted unconditionally at the root — not raised as a separate finding.

None of the four indirections is ceremony hiding a `shared/`↔`features/` violation; `biome.json`'s per-directory `noRestrictedImports` overrides (`shared/**`, `features/**`, `widgets/**`, `app/**`) correctly enforce the real boundary, and I found no import in `src/` that crosses it (checked via `grep` for `@/features`, `@/widgets`, `@/app` under `src/shared/**`: none).

## `refresh-lock.ts` — line-by-line verification against §6.6

- `inFlight` checked before terminal-state evaluation: **confirmed**, `refresh-lock.ts:110` returns the in-flight promise before `evaluateTerminalStates()` is ever called at `:112`.
- 401 latches, 429 does not start the clock: **confirmed**, `:89-93` — `status === 401` sets `refreshBlocked`; `status !== 429` (i.e. any other failure, including 5xx) starts the clock; a bare 429 sets neither.
- Boundary is inclusive at exactly `G − T`: **confirmed**, `:55` uses `elapsed > REFRESH_RETRY_WINDOW_MS` (strict), so `elapsed === REFRESH_RETRY_WINDOW_MS` is still permitted, matching the spec's derivation and its own "boundary-inclusive is correct" note in `SPEC_REVIEW.md`.
- Clock measured from issue time, not failure time: **confirmed**, `doRefresh()` captures `issuedAt = monotonicNow()` at `:65`, before the `fetch`, and both failure branches (`:82`, `:92`) use `??= issuedAt`.
- Negative delta treated as expired: **confirmed**, `:55`'s `elapsed < 0` branch.
- Success clears every terminal state: **the code is correct** (`noteAuthenticated()` at `:45-48` clears both `transientStartedAt` and `refreshBlocked`, and the success path at `:100` calls it unconditionally) — **the test does not prove it**, see F-1.
- Constants: `ROTATION_GRACE_MS = 10_000` (`constants.ts`) matches `ROTATION_GRACE = timedelta(seconds=10)` at `monolith/src/app/application/users/use_cases/refresh_session.py:29` exactly; `REFRESH_TIMEOUT_MS = 5_000`, `REFRESH_RETRY_WINDOW_MS = ROTATION_GRACE_MS - REFRESH_TIMEOUT_MS = 5_000`, matching §6.6.4/§15. Also independently confirmed against the backend: `check_refresh` at `:54` precedes `decode_refresh` (`:55`) and `revoke(..., ROTATED)` (`:57`), which is what makes a 429 provably non-rotating; `_reject_unrevocable` at `:68-88` requires `revoked_reason is ROTATED` (`:77`, written only at `:57`) and `now() - revoked_at <= ROTATION_GRACE` (`:79`) before a mass revocation at `:83` — all as `SPEC.md` §6.6.1/§22.1 C-13 describe.

## Session model — `unknown` vs `anonymous`

`src/features/session/model/use-session.ts:25-33`: `query.isPending` → `unknown`; `authenticated && query.data?.user` → `authenticated`; everything else, **including a query error**, → `anonymous`. This matches §7.3 exactly. Confirmed against the backend that `authenticated: true` is never returned without a `user` object in the same response (`routers/auth.py:344-347` constructs both together from one `UserResponse`), so the `authenticated && query.data?.user` condition cannot silently fall through to `anonymous` for a genuinely authenticated caller. `RequireSession` (`require-session.tsx:23-27`) renders the skeleton for both `unknown` and `anonymous` and only redirects (in an effect, never during render) on `anonymous` — no gated content ever renders for one frame while anonymous, matching §7.6 and Critical Path #6.

## Contract/API surface

`src/shared/config/api-paths.ts` and `routes.ts` match `SPEC.md` §6.2 and, where checked against the running backend (`monolith/src/app/presentation/api/v1/routers/auth.py`, `users.py`), the real paths. `normalize-error.ts` implements all four response shapes from §6.4 and is exercised by 3 tests matching `TESTS.md`'s (deliberately reduced from the spec's prose "six paths") plan; `safe-next.ts` rejects the full bypass corpus from §7.7 plus the additional cases in its own test. No color literals, `any`, non-null assertions, default exports (outside the framework-mandated carve-out list), path-string literals, or stray `fetch`/`lucide-react` imports found outside their designated files (checked by `grep` across `src/`).

## Rejection Criteria Assessment

| # | Criterion | Status | Evidence |
|---|---|---|---|
| 1 | Spec compliance | **FAIL** | Everything built matches its spec section (see body), but `CLAUDE.md` §3.4's corrections — an explicit part of this stage's contract — were not applied at all (F-2). |
| 2 | Security | PASS, with one advisory | No secrets, no hardcoded credentials, no injection surface in this stage. F-4 (SSR singleton) is a latent, currently-inert design risk, not an active vulnerability. |
| 3 | Contract violations | PASS | `ROTATION_GRACE_MS`, API paths, cookie assumptions, `UserResponse` shape all independently checked against `monolith/src` and match. |
| 4 | Data loss risk | N/A | No persistent writes exist in this stage; `signOut()`'s best-effort network call is a deliberate, spec-approved choice (§7.8). |
| 5 | Logic correctness | PASS | `refresh-lock.ts`'s three-state machine and window arithmetic verified correct line-by-line against §6.6 and the backend. |
| 6 | Test coverage gaps | **FAIL** | F-1 (the clearing test doesn't test clearing) and F-3 (no `client.ts` tests at all). |
| 7 | Performance risk | N/A | Nothing latency-critical added; the cookie-read-forces-dynamic-rendering cost is spec-accepted (§11). |
| 8 | Deployment safety | N/A | No schema, migration, or persisted-shape change on this branch. |
| 9 | Secrets and credentials | PASS | Checked `.env`/`.env.local` (git-ignored, no secret content — only the public API URL) and all source files; nothing hardcoded. |
| 10 | Critical path coverage | **FAIL** | Critical Path #2 (§21) is not actually exercised for its "success clears both states" half (F-1); Critical Path #3 has no unit-test guard at all (F-3). |
| 11 | Documentation drift | **FAIL** | `CLAUDE.md` (F-2) and the missing `.env.example` (F-5) both drift from what the spec and the file's own cross-references promise. |
| 12 | Ghost files | PASS | No `temp_*`/`debug_*`/`scratch_*`/`*_v2*` files; no large commented-out blocks (no comments at all, per house rule); the only `console.*` calls are an intentional dev-only a11y warning (`button.tsx:55`, guarded by `NODE_ENV`) and a standard error-boundary log (`error.tsx:18`). |

## Not Verified

- Component tests (§23.2) and E2E (§23.3, §23.4) — out of scope by design; no routes/screens exist yet (correct for this stage).
- `pnpm test:e2e` was not run — it requires the monolith stack and Playwright, and §23.4/the two-tab regression is explicitly stage-③-gated, not stage-①.
- I did not exhaustively diff every API path literal in `api-paths.ts` against every route decorator in the monolith's routers beyond spot-checking `auth.py`/`users.py`'s method list; the ones load-bearing for this stage (`session`, `refresh`, `login`) are confirmed.

## Project Rules Applied

| Rule | Where it is documented |
|---|---|
| `shared/` never imports `features/`/`widgets/`/`app/`; `features/` cross-access only via `index.ts` | `CLAUDE.md` "Layer boundaries"; `SPEC.md` §3.3; enforced by `biome.json`'s per-directory `noRestrictedImports` |
| No color literals outside `src/shared/styles/`; no `fetch` outside `shared/lib/http/`; no path literals; no `any`; no non-null `!`; named exports only | `CLAUDE.md` "Code"; `SPEC.md` §2.4; gated by `pnpm lint` + `scripts/lint-tokens.mjs` |
| No comments anywhere in code; Biome suppressions become scoped `biome.json` overrides | Coordinator's standing instruction; `docs/planning/STATE.md` (not itself in scope, but the resulting `biome.json` is) |
| `unknown` ≠ `anonymous`; concurrent refresh is load-bearing | `CLAUDE.md` "The three things most likely to be got wrong"; `SPEC.md` §7.2, §6.6 |
| `CLAUDE.md` itself is stale in four places, to be corrected this stage | `SPEC.md` §3.4 (A-10); `docs/planning/STATE.md` "Незакрытые хвосты" (out of scope, cited only as the source of the "this stage" framing) |
| Never modify source, never commit | Coordinator's instructions for this review |
