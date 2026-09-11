# `feature/basic-auth` — commit-by-commit plan

38 commits, 8 stages. Each commit is independently reviewable, leaves `main`-able
code (lint + typecheck + tests green), and does exactly one thing.

Read alongside [`ARCHITECTURE.md`](./ARCHITECTURE.md) (the why),
[`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) (the values),
[`COMPONENTS.md`](./COMPONENTS.md) (the contracts), and
[`.claude/docs/BACKEND_ISSUES.md`](../.claude/docs/BACKEND_ISSUES.md) (the **B-nn**
gaps).

---

## Ground rules

> ### Claude does not create commits.
> Claude writes and stages code and proposes the commit message. **The human runs
> `git commit`.** This holds for every commit in this document and for anything
> else in this repository.

**Message convention** — Conventional Commits, lowercase subject, imperative mood,
no trailing period, ≤72 chars. Body explains *why* when it is not obvious, wrapped
at 72. Footer references `B-nn` when a commit works around a backend gap.

**No `Co-Authored-By` trailer. No `Generated with` line. No tool attribution of any
kind.**

```
feat(http): unify the three api error shapes into one type

The monolith answers with three different bodies: the AppError envelope,
FastAPI's request-validation `detail` array, and Starlette's `detail`
string. Normalising at the boundary means no call site has to know which
endpoint produced which.

Refs: B-06
```

**Definition of done, every commit:** `pnpm lint` · `pnpm typecheck` ·
`pnpm test` all pass; no `TODO` without an issue reference; no colour literal
outside `shared/styles/`; no new `any`.

---

## Stage overview

| Stage | Commits | Outcome | Blocked by |
|---|---|---|---|
| 0 · Toolchain | C-01 → C-03 | app boots, lint/typecheck/test wired | — |
| 1 · Design foundation | C-04 → C-07 | Notion tokens, fonts, theming | — |
| 2 · Primitives | C-08 → C-12 | the `shared/ui` kit | Stage 1 |
| 3 · Transport | C-13 → C-16 | env, http client, refresh lock, query | — |
| 4 · Session | C-17 → C-19 | gating cookie, middleware, session store | Stage 3 |
| 5 · Auth UI | C-20 → C-27 | the whole funnel, working end to end | Stages 2, 4 · **B-03** |
| 6 · App shell | C-28 → C-33 | sidebar, topbar, palette, settings | Stage 5 |
| 7 · Verification | C-34 → C-38 | tests, a11y, docs, CI | all |

**Hard external gate: nothing in Stage 5 onward can be run against a live API
until the backend ships CORS (B-03).** Stages 0–4 are fully buildable and testable
today; Stage 5's unit and component tests run against mocks. Plan the backend
CORS commit to land before C-20 is reviewed.

---

# Stage 0 — Toolchain

### C-01 · `chore: scaffold next 16 app router project with typescript`

Bare Next 16 + React 19 + TypeScript, `src/` layout, App Router, Tailwind 4.

```
package.json  pnpm-lock.yaml  next.config.ts  tsconfig.json
postcss.config.mjs  src/app/layout.tsx  src/app/page.tsx
src/app/globals.css  public/favicon.svg  .env.example  .nvmrc
```

- `pnpm dlx create-next-app@latest . --ts --app --src-dir --tailwind --no-eslint --import-alias "@/*"`
  then strip the boilerplate page and CSS to nothing.
- `.nvmrc` pins Node 22 (matching the local toolchain).
- `.env.example` committed; `.env.local` already gitignored.

**Done when** `pnpm dev` serves a blank page at `localhost:3000` with no console
warnings.

*Requires `npm i -g pnpm` once — pnpm is not currently installed on this machine.*

---

### C-02 · `chore: add biome, strict typescript and git hooks`

```
biome.json  lefthook.yml  tsconfig.json (modified)  package.json (scripts)
```

- Biome for lint + format, replacing ESLint and Prettier. Tailwind class sorting
  via `useSortedClasses`.
- `tsconfig.json`: `strict`, plus `noUncheckedIndexedAccess`,
  `noImplicitOverride`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`.
  `noUncheckedIndexedAccess` is the one that earns its keep — it catches the
  `array[0]` assumptions that produce runtime `undefined`.
- **The layer boundary rules from `ARCHITECTURE.md` §2 are enforced here**, via
  `noRestrictedImports`: `shared/**` may not import `features|widgets|app`;
  `features/*/**` may not import another feature's internals. A convention that
  is not enforced is a suggestion.
- `noRestrictedImports` also bans raw hex/`rgb()` outside `shared/styles`.
- `lefthook.yml` runs `biome check --staged` + `tsc --noEmit` pre-commit.

**Scripts:** `dev build start lint lint:fix format typecheck test test:watch test:e2e`

**Done when** `pnpm lint && pnpm typecheck` pass clean.

---

### C-03 · `chore: add vitest and playwright harnesses`

```
vitest.config.ts  vitest.setup.ts  playwright.config.ts
e2e/fixtures/api.ts  e2e/fixtures/user.ts  e2e/smoke.spec.ts
```

- Vitest + `@testing-library/react` + `jsdom`, path aliases mirrored from
  `tsconfig`.
- Playwright with **one** project (Chromium) for now; Web Locks behaves
  identically across engines and a 3-browser matrix triples CI time for no signal
  on this branch.
- `e2e/fixtures/api.ts` brings the monolith up via `docker compose` from
  `../monolith`, waits on `/health`, and tears down after. It sets
  `REFRESH_COOKIE_SECURE=false` in the test environment — see **B-04**, Safari and
  any non-localhost host silently drop a `Secure` cookie over http.
- `e2e/fixtures/user.ts` registers a throwaway `+tag` account per test so tests
  never share state.
- `e2e/smoke.spec.ts` asserts the page loads. It exists so the harness is proven
  before anything depends on it.

**Done when** `pnpm test` and `pnpm test:e2e` both pass with one trivial test each.

---

# Stage 1 — Design foundation

### C-04 · `feat(styles): add notion colour tokens for light and dark`

```
src/shared/styles/tokens.css
```

Every value from `DESIGN_SYSTEM.md` §2 — surfaces, interaction overlays, text,
borders, accents, and the nine-colour callout palette — on `:root` and `.dark`.

Nothing consumes it yet. That is intentional: the token layer lands as one
reviewable artifact where the values can be checked against Notion, rather than
being dribbled in alongside components where nobody will audit them.

**Reviewer's job here:** open Notion side by side and check `#37352f`,
`#f7f7f5`, `#191919`, `rgba(55,53,47,0.06)`. Getting these wrong is invisible in
review and obvious in use.

---

### C-05 · `feat(styles): self-host inter, source serif and jetbrains mono`

```
src/app/layout.tsx  src/shared/styles/typography.css (font stacks only)
```

`next/font/google` with `variable`, `display: 'swap'`, latin subset. Variable-weight
Inter, so weights 400/500/600/700 cost no extra requests.

The fallback tail of `--font-sans` is Notion's literal stack, so a font-load
failure degrades to Notion's own choice.

Serif and mono are wired but unused on this branch — they are for the future
document view and compiled-Bash viewer. **If they are still unused at review, cut
them**; ~40 KB of unused font is not worth carrying on principle.

**Done when** DevTools shows the fonts served from `/_next/static/media`, zero
requests to `fonts.gstatic.com`, and CLS of 0.

---

### C-06 · `feat(styles): add type, space, radius, shadow and motion scales`

```
src/shared/styles/typography.css  src/shared/styles/primitives.css
src/app/globals.css
```

`DESIGN_SYSTEM.md` §3.3 and §4 in full: the ten-step type scale with per-step
line-height and tracking; the fixed dimensions (240 / 45 / 708 / 27 / 32 — Notion's
real numbers, not rounded); radii 3/4/6/8; the three layered shadows with their
dark-mode ring variants; motion at 20/80/130ms with a `prefers-reduced-motion`
block; and the two-layer focus ring.

`globals.css` wires `@theme inline` (re-exporting every token to Tailwind) and
`@custom-variant dark (&:where(.dark, .dark *))` so `dark:` binds to our class
rather than the media query — required for a tri-state toggle.

Also: a base reset setting `--text-ui` (14px) as the document default, not 16px.
Notion's chrome is 14px, and defaulting to 16 then overriding everywhere is the
wrong direction.

---

### C-07 · `feat(theme): add tri-state theme provider with no-flash script`

```
src/shared/hooks/use-theme.ts  src/shared/providers/theme-provider.tsx
src/app/layout.tsx (modified)
```

- `system | light | dark`, persisted at `sh:theme`, `system` tracking
  `prefers-color-scheme` **live** via a `matchMedia` listener.
- The inline pre-paint script from `ARCHITECTURE.md` §8, in `<head>`, sized to
  stay under Next's inline-script budget. It sets both `.dark` and
  `style.colorScheme` so native scrollbars and form controls follow.
- `suppressHydrationWarning` on `<html>` — the script mutates the class before
  React hydrates, which is the whole point, and React will otherwise complain.

**Why inline and synchronous:** a `useEffect` runs after first paint, which is
exactly one frame of white on a dark-mode load. That flash is the most-noticed bug
in every hand-rolled dark mode.

**Test (C-34):** the resolution matrix — stored value × OS preference → applied
class, all six combinations.

---

# Stage 2 — Primitives

Each commit adds the component, its Vitest test, and nothing else. No barrel file
for `shared/ui` — direct imports keep tree-shaking honest.

### C-08 · `feat(ui): add button primitive`

```
src/shared/ui/button.tsx  src/shared/lib/cn.ts
src/shared/ui/button.test.tsx
```

Four variants × three sizes per `COMPONENTS.md` §1, `loading` (fixed width,
`aria-busy`), `disabled` (keeps `pointer-events` so tooltips work), icon slots,
`fullWidth`.

`cn.ts` = `clsx` + `tailwind-merge`, so a caller's `className` always wins.

**Tests:** variant/size classes applied · `loading` sets `aria-busy` and blocks
`onClick` · `loading` does not change measured width · icon-only without
`aria-label` warns in dev.

---

### C-09 · `feat(ui): add input, textarea and field primitives`

```
src/shared/ui/input.tsx  src/shared/ui/textarea.tsx  src/shared/ui/field.tsx
src/shared/ui/field.test.tsx
```

Notion's tinted-at-rest → white-on-focus inversion. `size="lg"` at 40px/16px for
auth, because iOS Safari zooms on any input below 16px.

`Field` owns the full a11y wiring table from `COMPONENTS.md` §1, including the
**reserved error line** so a failed submit does not shift the layout.

**Tests:** label→control association · `aria-describedby` on description ·
`aria-invalid` + `aria-errormessage` on error · error node is `role="alert"` ·
container height identical with and without an error.

---

### C-10 · `feat(ui): add callout, spinner, skeleton, empty-state and divider`

```
src/shared/ui/{callout,spinner,skeleton,empty-state,divider}.tsx
src/shared/ui/callout.test.tsx
```

`Callout` in seven tones over the §2.5 palette; `tone="red"` gets `role="alert"`,
others do not. `Divider` with a label renders the "─── or ───" the auth card
needs, rule `aria-hidden`. `Spinner` inherits `currentColor` and degrades to an
opacity pulse under reduced motion. `EmptyState` takes exactly one action slot.

---

### C-11 · `feat(ui): add semantic icon wrapper over lucide`

```
src/shared/ui/icon.tsx
```

Re-exports only the icons in use, named semantically (`IconSearch`, not
`MagnifyingGlass`), with size fixed at 16px and stroke at **1.75** — lucide's
default 2.0 is visibly heavier than Notion's line weight.

One file to swap the icon library. Direct `lucide-react` imports outside this file
are banned in `biome.json`.

---

### C-12 · `feat(ui): add dialog, menu and tooltip over radix`

```
src/shared/ui/{dialog,menu,tooltip}.tsx  src/shared/ui/dialog.test.tsx
```

`@radix-ui/react-dialog`, `-dropdown-menu`, `-tooltip`, styled to the tokens.

Wrapped rather than used raw so focus trapping, scroll lock, `Escape`, typeahead
and collision-aware positioning are solved once. `Dialog` gains
`size: 'sm' | 'md' | 'wide'` (`wide` = Notion's `min(1150px, 90vw)` settings
modal). `Tooltip` enforces a 400ms open delay with 0ms between adjacent triggers —
Notion's behaviour, and the reason its toolbars do not flicker.

**Tests:** focus returns to the trigger on close · `Escape` closes · background is
`aria-hidden` while open.

---

# Stage 3 — Transport

### C-13 · `feat(config): add fail-fast env, routes and flags`

```
src/shared/config/env.ts  src/shared/config/routes.ts
src/shared/config/flags.ts  .env.example (modified)
src/shared/config/env.test.ts
```

Zod-parsed `process.env` that **throws at module load** on anything missing or
malformed, mirroring the backend's stance that `JWT_SECRET_KEY` has no default.

`serverEnv` is a separate object, never imported from a client component, so a
stray import cannot leak `SESSION_COOKIE_NAME` into the bundle.

```
NEXT_PUBLIC_API_URL=http://localhost:8000
SESSION_COOKIE_NAME=sh_session
NEXT_PUBLIC_FEATURE_CHECK_EMAIL=false
NEXT_PUBLIC_FEATURE_OAUTH=false
```

`routes.ts` holds every path as a typed constant — no path string literals in
components, so a rename is one edit and a type error everywhere else.

**Test:** a missing `NEXT_PUBLIC_API_URL` throws with a message naming the
variable. A frontend that boots misconfigured and then fails every request with a
relative-URL error is strictly worse than one that refuses to start.

---

### C-14 · `feat(http): normalise the three api error shapes into one`

```
src/shared/lib/http/api-error.ts  src/shared/lib/http/normalize-error.ts
src/shared/lib/http/normalize-error.test.ts
```

**Refs: B-06.** The four input paths from `ARCHITECTURE.md` §7 → one `ApiError`
with `status`, `code`, `message`, `fieldErrors`.

The fourth path matters most: a thrown `TypeError` from `fetch` becomes
`code: 'network'`, so the UI can say "Can't reach the server" instead of "Invalid
email or password". Telling a user their password is wrong when the API is down is
the worst message the app could produce.

**Tests:** one per path, plus an unparseable body, plus an empty 204.

---

### C-15 · `feat(http): add fetch client with single-flight token refresh`

```
src/shared/lib/http/refresh-lock.ts  src/shared/lib/http/client.ts
src/shared/lib/http/refresh-lock.test.ts
```

**Refs: B-01.** The highest-risk commit on the branch.

`refreshOnce()` — two nested layers of single-flight (`ARCHITECTURE.md` §4.4):
an in-document promise cache, and `navigator.locks.request('sh:auth-refresh')`
across tabs. Serialising is *sufficient*, because the waiter's request carries the
rotated cookie and so is not a replay.

`client.ts` — the **only** `fetch` in the app. `credentials: 'include'` (required
for the refresh cookie), `Authorization: Bearer` from the session store,
`normalizeError` on every non-2xx, and the one-retry 401 interceptor. `/auth/login`,
`/auth/register`, `/auth/refresh` and `/auth/check-email` are **excluded** from the
interceptor — retrying a failed refresh through the refresh interceptor is an
infinite loop, and the login form owns its own 401 as a form error.

Also handles `429` with a `Retry-After`-aware error, so nothing needs touching when
the backend adds throttling (**B-12**).

**Tests:** ten concurrent callers produce exactly one network refresh · the lock
serialises two sequential callers · a failed refresh rejects all waiters and clears
the in-flight cache (so the next attempt is not poisoned) · no Web Locks →
degraded path still dedupes in-document · excluded endpoints never trigger a
refresh.

**Review this one line by line.** A bug here is a mass logout, and that blast
radius is exactly why **B-01** stays open as a backend ask.

---

### C-16 · `feat(query): add query client with conservative defaults`

```
src/shared/lib/query.ts  src/shared/providers/query-provider.tsx
src/shared/providers/providers.tsx  src/app/layout.tsx (modified)
```

`staleTime: 30s`; retry only on 5xx and at most twice; **no** retry on 4xx (it
would fight the 401 interceptor and pointlessly repeat a 409);
`refetchOnWindowFocus: false` (Notion feels calm — refetch storms on tab focus do
not); mutations never retry.

Centralised `queryKeys` so invalidation is never a guessing game. Devtools in dev
only.

---

# Stage 4 — Session

### C-17 · `feat(session): add route handler that mints the gating cookie`

```
src/app/api/session/route.ts  src/shared/lib/session-cookie.ts
```

`POST` takes `{ accessToken }` and sets `HttpOnly; Path=/; SameSite=Lax; Secure`
(in production), `Max-Age` derived from the token's `exp`. `DELETE` clears it with
identical attributes — a mismatched `Path` leaves the cookie in place, which is the
classic logout bug.

`SameSite=Lax`, not `Strict`: `Strict` omits the cookie on an inbound cross-site
*navigation* (a link from email or docs, or an OAuth redirect later), so the user
would land on `/login` while signed in. Lax covers top-level GETs, which is exactly
what middleware needs, and there is no CSRF surface because the cookie authorises
nothing.

The handler validates that the body decodes as a JWT with a future `exp` before
setting anything — it does **not** verify the signature. Verifying would require
the backend's `JWT_SECRET_KEY` in the frontend, which is not happening. A forged
cookie buys a rendered empty shell; FastAPI still gates every byte of data.

**Rate-limited by IP** (in-memory, best-effort) so it is not a free cookie-setting
oracle.

---

### C-18 · `feat(session): add middleware route guard`

```
src/middleware.ts  src/shared/lib/safe-next-param.ts
src/shared/lib/safe-next-param.test.ts
```

Three rules from `ARCHITECTURE.md` §6: no valid cookie on an `(app)` path →
`307 /login?next=…`; valid cookie on `/login` → `307` onward; else pass through.

`safeNextParam` is its own tested module because an unvalidated `next` is an
**open redirect**, and login redirects are the textbook place it appears. It
accepts only a value starting with a single `/`, rejecting `//evil.com`,
`/\evil.com`, anything containing a scheme, and anything with a control character.

**Tests:** the full rejection matrix, and that a valid path survives an
encode/decode round trip.

---

### C-19 · `feat(session): add in-memory session store and bootstrap`

```
src/features/auth/model/session-store.ts  src/features/auth/model/use-session.ts
src/features/auth/api/refresh.ts  src/features/account/api/get-me.ts
src/features/account/model/use-me.ts  src/features/auth/index.ts
src/features/account/index.ts
```

Zustand store holding `{ accessToken, expiresAt }`, **never persisted** — a token
that is not stored cannot be read by XSS, and the cost is one refresh per cold
load.

`status` is `'unknown' | 'authenticated' | 'anonymous'`. `'unknown'` is a real
state, not a synonym for anonymous: call sites that collapse the two make the shell
flash a logged-out UI on every cold load. Biome cannot catch that, so it is called
out in review.

Bootstrap: on mount, if `status === 'unknown'`, call `refreshOnce()` once; on
success set the session and mint the gating cookie (so a session that outlived the
cookie recovers); on failure go `'anonymous'`.

**Test:** `'unknown'` never renders as authenticated; a successful bootstrap
re-mints the cookie.

---

# Stage 5 — Auth UI

> **Gated on B-03 (backend CORS)** for anything run against a live API. Unit and
> component tests here run against mocks and are unblocked.

### C-20 · `feat(auth): add auth route, layout and funnel shell`

```
src/app/(auth)/layout.tsx  src/app/(auth)/login/page.tsx
src/features/auth/ui/auth-card.tsx  src/features/auth/model/funnel.ts
src/shared/ui/brand-mark.tsx
```

The `(auth)` group: centred single column, `max-width: 320px`, no shell. The step
machine as a pure reducer in `funnel.ts` — testable without rendering anything.

Contract (`COMPONENTS.md` §2): **Back** preserves and re-enables editing of the
email; focus moves to the new step's first input; the step change is announced via
a polite live region; the email shows as a chip on steps 2/3; browser
back/forward is **not** wired to the machine (one route, one history entry — a
hijacked back button in a two-step form is worse than no back button); nothing
auto-advances on blur or debounce.

That last rule is deliberate: a debounced `check-email` on an enumeration endpoint
is both bad UX and an abuse vector.

**Test:** the reducer's full transition table, including both degraded paths.

---

### C-21 · `feat(auth): add zod schemas mirroring the backend bounds`

```
src/features/auth/model/schemas.ts  src/features/auth/model/schemas.test.ts
```

Transcribed from `user_schemas.py` and the `Email` / `Username` / `RawPassword`
value objects, each with a source comment. `MAX_EMAIL_LENGTH`,
`MIN/MAX_USERNAME_LENGTH`, the `^[A-Za-z0-9_-]+$` username pattern,
`MIN/MAX_PASSWORD_BYTES`.

**Password length is measured in bytes**, via `TextEncoder`, not in characters —
the backend's bound is bytes, and an emoji-heavy passphrase passes a character
check and fails the server's.

**Test asserts each bound at the boundary** (`n`, `n±1`). A client rule stricter
than the server rejects valid input; looser wastes a round trip. This test is what
makes the duplication safe, and it will be the thing that fails when the backend
changes a limit.

---

### C-22 · `feat(auth): add email step with check-email lookup`

```
src/features/auth/ui/email-step.tsx  src/features/auth/api/check-email.ts
```

**Refs: B-02.** Single email field (`autocomplete="email"`, `inputMode="email"`,
`autoFocus`), full-width `lg` Continue, labelled divider, OAuth slot.

Zod validation **on submit, not on change** — validating an email mid-typing flags
every address as invalid until the instant it isn't.

Behind `NEXT_PUBLIC_FEATURE_CHECK_EMAIL`. Off, or on a `429`/5xx, it advances to
the password step in `ambiguous` mode. A lookup failure never blocks the user.

---

### C-23 · `feat(auth): add password step for returning users`

```
src/features/auth/ui/password-step.tsx  src/features/auth/api/login.ts
src/features/auth/model/use-login.ts
```

`autocomplete="current-password"`, `autoFocus`, show/hide toggle with
`aria-pressed` and a label that switches between "Show password" / "Hide
password".

`invalid_credentials` renders as a **field-level** error under the password input,
not a page-level callout — the error belongs to the field the user can fix.
`code: 'network'` renders as a page-level callout, because it does not.

In `ambiguous` mode a 401 instead reveals the inline "No account matches that
email — create one?" branch (**B-02** fallback). It never silently registers.

**No "Forgot password?" link** — there is no endpoint (**B-10**), and a link to a
dead page is worse than its absence.

On success: session store → mint gating cookie → `router.replace(safeNext ?? '/')`.

---

### C-24 · `feat(auth): add create-password step with strength meter`

```
src/features/auth/ui/create-password-step.tsx
src/features/auth/ui/strength-meter.tsx
src/features/auth/model/password-strength.ts
src/features/auth/api/register.ts  src/features/auth/model/use-register.ts
src/features/auth/model/password-strength.test.ts
```

`autocomplete="new-password"`, strength meter, and `username` collapsed behind an
"Add a username" disclosure — the backend's `username` is nullable and cosmetic,
so the default path is two fields, not three.

**No confirm-password field.** With a visible show/hide toggle it measurably
increases abandonment and catches almost nothing. The only hard gate is the
backend's byte-length bound; the meter is advisory and never blocks submit.

Register returns `201` **with a session** (`RegisterUser` issues one), so a new
user lands in the app without a second login — same success path as C-23.

---

### C-25 · `feat(auth): map api error codes to form fields`

```
src/features/auth/model/error-map.ts  src/features/auth/model/error-map.test.ts
```

**Refs: B-07.** The monolith's validation errors carry no field pointer, so
`code → field` is a table here: `invalid_email`/`email_already_taken` → `email`;
`invalid_username`/`username_already_taken` → `username`;
`weak_password`/`invalid_credentials` → `password`.

Also maps `code → user-facing copy`, so the UI never renders the backend's
`message` verbatim for a known code. Consistency and translatability now; server
message only as the fallback for unmapped codes.

**This table is a duplicated contract that drifts silently when the backend adds a
code.** The test asserts every code in `user_errors.py` is present, and it will
fail — loudly and correctly — the day a new one appears. That failure is the
feature.

Note also that `RegisterUser` checks email *then* username sequentially, so a user
with both taken fixes the email, resubmits, and only then learns about the
username. Two round trips for one form; **B-07**'s second half.

---

### C-26 · `feat(auth): add oauth button slot behind a flag`

```
src/features/auth/ui/oauth-buttons.tsx
```

GitHub then Google, matching `FEATURES.md` Phase 4 ordering. Renders **only** when
`NEXT_PUBLIC_FEATURE_OAUTH=true`, which is `false` here.

Deliberately not shipped as disabled buttons — a dead control on the primary auth
screen is the worst possible place for one. The component and its layout slot exist
so Phase 4 is a flag flip plus a handler.

---

### C-27 · `feat(auth): add logout and logout-everywhere`

```
src/features/auth/api/logout.ts  src/features/auth/model/use-logout.ts
```

The §4.6 sequence: `POST /auth/logout` → `DELETE /api/session` →
`sessionStore.clear()` → `queryClient.clear()` → `router.replace('/login')`.

Every step runs even if an earlier one fails. Leaving a user apparently logged in
because a network call failed is worse than a refresh token living out its TTL.

`queryClient.clear()` is **not optional**: without it, a second user logging in on
the same browser sees the previous user's cached `/users/me` for one frame.

`logout-everywhere` is the same flow against `/auth/logout-all`, which needs a
Bearer token (unlike `/auth/logout`) — so it must run before the store is cleared.

---

# Stage 6 — App shell

### C-28 · `feat(shell): add app shell with resizable sidebar`

```
src/app/(app)/layout.tsx  src/widgets/app-shell/{app-shell,topbar,index}.tsx
src/shared/hooks/{use-local-storage,use-media-query}.ts
```

`[sidebar] [main]` grid. Width and collapsed state persisted and applied via a CSS
variable so a reload restores the layout without a jump.

Below `768px` the sidebar becomes an overlay drawer with a scrim and its own focus
trap; the topbar gains a menu trigger.

"Skip to content" as the first focusable element; `<main id="content" tabIndex={-1}>`.

---

### C-29 · `feat(shell): add sidebar navigation and account switcher`

```
src/widgets/sidebar/{sidebar,sidebar-item,sidebar-section,account-switcher,resize-handle,index}.tsx
src/widgets/sidebar/resize-handle.test.tsx
```

IA per `COMPONENTS.md` §4: account switcher · Search · Home · New playbook ·
`PLAYBOOKS` section (empty) · spacer · Settings · Help.

`SidebarItem` derives `active` from `usePathname()`, never from a hand-passed prop.
Rest state is `--color-text-secondary`, reaching full `--color-text` only on hover
or when current — that contrast shift is doing most of Notion's visual work.

`ResizeHandle`: 4px hit area, pointer drag clamped to 180–480px, **plus keyboard**
(arrows ±16px, `Home`/`End` to the bounds), `role="separator"` with
`aria-valuenow/min/max`, double-click resets to 240px. A mouse-only resize handle
is an a11y failure, and it is the control most often shipped as one.

---

### C-30 · `feat(shell): add topbar with breadcrumb`

```
src/widgets/app-shell/topbar.tsx (filled in)  src/widgets/app-shell/breadcrumb.tsx
```

45px — Notion's actual height, not 48 or 56. Breadcrumb left, actions right, **no
bottom border**: separation is by surface tint. Sticky, gaining the elevated
background only once content has scrolled beneath it.

---

### C-31 · `feat(shell): add command palette`

```
src/widgets/command-palette/{command-palette,commands,index}.tsx
src/shared/ui/kbd.tsx  src/shared/hooks/use-hotkey.ts
src/widgets/command-palette/command-palette.test.tsx
```

`⌘K` / `Ctrl+K`. `commands.ts` is a **registry, not a switch** — a feature
contributes commands without the palette importing it, which is what keeps the
widget from becoming a dependency sink.

Day one: navigate Home/Playbooks/Settings · New playbook · Toggle theme · Set
theme light/dark/system · Log out.

Keyboard contract: `↑↓` move, `Enter` runs, `Escape` closes, `Tab` trapped;
`role="listbox"` with `aria-activedescendant`; the input keeps focus throughout so
typing never breaks. Empty query shows recents; no match shows an empty state, not
a blank box.

`Kbd` resolves `⌘` vs `Ctrl` **after mount** — doing it during render is a
hydration mismatch.

---

### C-32 · `feat(shell): add home, playbooks and search empty states`

```
src/app/(app)/page.tsx  src/app/(app)/playbooks/page.tsx
src/app/(app)/search/page.tsx
```

Real Notion-style empty states, not placeholders: 48px muted glyph, `--text-h3`
headline, one secondary sentence, one primary action. Offset to ~35% height rather
than dead centre.

Copy is product copy, drawn from `PROJECT_DESCRIPTION.md` — "Describe a server and
we'll write the Bash" — not "No items found".

Each page file stays under ~30 lines. A page that grows logic has a feature hiding
in it.

---

### C-33 · `feat(settings): add read-only account settings`

```
src/app/(app)/settings/page.tsx
src/widgets/settings-dialog/{settings-dialog,settings-nav,index}.tsx
src/features/account/ui/account-panel.tsx
```

**Refs: B-08, B-09.** Notion's wide modal with its own left nav. One section
(Account) today, but the nav ships because `/settings` is *also* a real route —
dialog and route render the same tree, so a deep link works and the nav is not
invented twice later.

`AccountPanel` is read-only: email, username (or "Not set"), member-since, theme,
"Log out", and "Log out of all devices" as a `danger` button behind a confirm
dialog.

**Nothing that cannot work is rendered.** No disabled "change password" input, no
"coming soon" rows, and `email_verified_at` is not surfaced at all — there is no
way for a user to act on it (**B-08**).

---

# Stage 7 — Verification

### C-34 · `test: cover theming, config and error normalisation`

```
src/shared/**/*.test.ts(x) (gaps filled)
```

Sweep for anything Stages 1–4 left uncovered: the theme resolution matrix (six
combinations), `env` fail-fast, `safeNextParam`'s rejection list, all four
`normalizeError` paths, `Field`'s a11y contract. Target: 100% on
`shared/lib`, since that is where a bug is silent.

---

### C-35 · `test(e2e): cover auth flows and the concurrent-refresh regression`

```
e2e/auth.spec.ts  e2e/guards.spec.ts  e2e/concurrent-refresh.spec.ts
```

Against a real monolith via `docker compose`. A mock cannot catch contract drift,
which is the entire reason for this suite.

| Spec | Asserts |
|---|---|
| `auth.spec.ts` | register → shell · login → shell · wrong password → field error, no navigation · unknown email → correct branch on both `check-email` paths |
| `guards.spec.ts` | `/playbooks` while anonymous → `/login?next=%2Fplaybooks` → after login lands on `/playbooks` · `/login` while authenticated → redirected out · logout → back button does not restore the shell · `next=//evil.com` is rejected |
| `concurrent-refresh.spec.ts` | **two pages cold-load simultaneously; both end authenticated and the session survives** (**B-01**) |

That last spec is the highest-value test on the branch. It should be written to
**fail** against a build with the lock removed — a regression test that passes
without the fix is not a regression test. Verify that explicitly before committing.

---

### C-36 · `feat(a11y): add focus management, skip link and reduced motion`

```
various (audit pass)
```

Close out `DESIGN_SYSTEM.md` §7: `axe-core` clean on `/login`, `/`, `/settings`;
full keyboard traversal of the shell; the funnel's focus moves and live-region
announcements verified with a screen reader; every icon-only button has a name;
`prefers-reduced-motion` honoured everywhere.

Contrast audit specifically checks `--color-text-tertiary` on
`--color-bg-sidebar`, which is borderline by design and must therefore appear only
on decorative labels — never on information a user needs.

---

### C-37 · `docs: add architecture, design system and component docs`

```
docs/ARCHITECTURE.md  docs/DESIGN_SYSTEM.md  docs/COMPONENTS.md
docs/ROADMAP.md  README.md  CLAUDE.md
```

These four documents plus a real `README` (setup, the pnpm requirement, the
`REFRESH_COOKIE_SECURE=false` dev note from **B-04**, and how to run E2E), and
`CLAUDE.md` carrying the repository conventions — including the no-commits rule.

`.claude/docs/BACKEND_ISSUES.md` stays out of `docs/` on purpose: it is a working
log about *another* repository, not documentation of this one.

*In practice this commit lands first in wall-clock time — the plan is the thing
being reviewed. It sits at C-37 in the sequence because that is where the final
reconciliation pass belongs, after the code has taught us where the docs were
wrong.*

---

### C-38 · `chore(ci): add github actions for lint, typecheck and tests`

```
.github/workflows/ci.yml
```

Two jobs. **`static`**: pnpm install (cached) → `biome ci` → `tsc --noEmit` →
`vitest run --coverage`. **`e2e`**: brings up the monolith via `docker compose`
from `../monolith`, then `playwright test`, uploading traces on failure.

The `e2e` job needs `JWT_SECRET_KEY` and `REFRESH_COOKIE_SECURE=false` as
secrets/env, and is `continue-on-error` **only** until **B-03** lands, because
without CORS it cannot pass. Removing that flag is part of the backend CORS PR.

---

## Backend dependency gates

| Gate | Blocks | Workaround until then |
|---|---|---|
| **B-03** CORS | every live request; all of Stage 5 onward | Stages 0–4 build and unit-test fully; Stage 5 tests run on mocks |
| **B-02** `check-email` | the real two-branch funnel | `NEXT_PUBLIC_FEATURE_CHECK_EMAIL=false` → ambiguous password step |
| **B-01** rotation grace | nothing, but caps confidence in C-15 | Web Locks single-flight + the C-35 regression test |
| **B-05** `GET /auth/session` | nothing | bootstrap probes via `refreshOnce()`, burning one rotation per cold load |
| **B-09** account writes | Settings is read-only | ship read-only; no disabled controls |
| **B-10** password reset | "Forgot password?" | link omitted |

---

## Deliberately out of scope

Named so nobody has to guess whether they were forgotten:

- Playbook CRUD, the generation prompt UI, the compiled-Bash viewer, the pull-URL
  share sheet, version history, the AI verdict panel, IP-rule editing — every one
  of them depends on backend endpoints that do not exist yet (`FEATURES.md`
  Phases 1–3).
- The ToS acceptance gate and risk banner. `Callout` is built for them (C-10), but
  the banner belongs with the pull page, and ToS acceptance needs a backend field.
- OAuth handlers (Phase 4), email OTP (Phase 3), MFA, PATs.
- i18n. All copy is inline English. Introducing a translation layer before there is
  a second locale is speculative, and the `error-map` copy table (C-25) is already
  the seam it would attach to.
- Analytics, error reporting, Storybook, visual regression testing.

---

## Follow-up branches, in order

1. `feature/account-settings` — once **B-09** lands: change username, change
   password, delete account, session list.
2. `feature/playbook-list` — real sidebar tree and list view, once playbook
   endpoints exist.
3. `feature/generation` — the prompt → steps flow, the product's core loop.
4. `feature/pull-share` — version URLs, the risk banner, ToS acceptance.
5. `chore/openapi-types` — generate types from `/openapi.json` and fail CI on
   drift (**B-14**). Should land **before** `feature/playbook-list`, because the
   playbook surface is far larger than auth's six endpoints and hand-transcribing
   it is where drift becomes expensive.
