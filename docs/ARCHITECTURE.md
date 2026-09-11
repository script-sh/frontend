# Frontend architecture

Companion to the monolith's `docs/DESIGN.md`. This is the **how** of the web
client: layering, folder structure, the session model, and the decisions behind
each. Backend gaps that shape these choices live in
[`.claude/docs/BACKEND_ISSUES.md`](../.claude/docs/BACKEND_ISSUES.md) and are
referenced as **B-nn**.

Stack: Next.js 16 (App Router) · React 19 · TypeScript strict · Tailwind CSS 4 ·
TanStack Query 5 · React Hook Form + Zod · Radix primitives · pnpm · Biome ·
Vitest + Playwright.

---

## 1. The constraints that drove everything

Not preferences — facts read out of the monolith source.

| Constraint | Source | Consequence here |
|---|---|---|
| Access token is returned in the **JSON body** | `auth_schemas.AccessTokenResponse` | It lives in JS. The Next *server* cannot see it, so route gating needs its own cookie (§4). |
| Refresh token is `HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth` | `CookieSettings` | JS can never read it. Frontend and API must share a registrable domain in every environment (**B-04**). |
| Refresh **rotates** and a failed revoke triggers `revoke_all_for_user` | `RefreshSession._handle_failed_revocation` | Concurrent refresh = mass logout. Single-flight is load-bearing, not an optimisation (**B-01**). |
| No CORS middleware | `bootstrap.create_app` | Backend must add it; agreed. Until then nothing works (**B-03**). |
| Three different error body shapes | `errors/handlers.py` + FastAPI defaults | One normaliser at the boundary, exactly one shape inside (**B-06**). |
| Login is enumeration-blind, register returns 409 | `AuthenticateUser` / `RegisterUser` | The progressive email-first flow needs `check-email` (**B-02**). |
| `email_verified_at` exposed but unsettable | `UserResponse`, no OTP endpoint | Verification UI is omitted entirely (**B-08**). |
| Account data is read-only | no `PATCH /users/me` | Settings ships read-only (**B-09**). |

---

## 2. Layering and import rules

Dependencies point **inward and downward**, mirroring the monolith's
`presentation → application → domain` discipline so there is one mental model
across both repos.

```
app/       routing & composition only        ─┐ may import from
widgets/   composite, cross-feature UI        │ everything below
features/  one bounded slice of behaviour     │
shared/    design system + generic utilities ─┘ imports nothing above
```

**The four rules, enforced by Biome's `noRestrictedImports`:**

1. `app/` contains **no business logic**. A `page.tsx` picks a layout, reads
   route params, and composes widgets/features. If a page file grows a `useState`
   or a `fetch`, that logic belongs in a feature.
2. `features/*` may **not** import from another feature's internals. Cross-feature
   access goes through the public barrel (`features/auth` → not
   `features/auth/model/session-store`). If two features need the same thing, it
   moves to `shared/`; if they need to be composed, that composition is a
   `widget/`.
3. `shared/*` may **not** import from `features/`, `widgets/`, or `app/`. It is
   the leaf. A `shared/ui` component that knows what a playbook is has been put
   in the wrong place.
4. `widgets/*` may import features and shared, never other widgets. A widget that
   needs another widget is a layout concern — compose them in `app/`.

**Why this and not App Router colocation.** Colocation is idiomatic and lighter,
and it works well while every piece of UI belongs to exactly one route. It breaks
down at the first genuinely cross-cutting surface — and this app has three of them
on day one: the **sidebar** needs auth (account switcher), playbooks (the tree),
and settings; the **command palette** needs search, playbooks, navigation, and
theme; the **settings dialog** is opened from the sidebar and deep-linked by
route. Under colocation, all three land in a `src/components` bucket that grows
without a rule, and "shared vs local" gets re-litigated per component. The
`widgets/` layer names that category explicitly, which is the whole point.

**What this costs.** Barrel files (a small bundler cost, mitigated because Next
16 tree-shakes them and we never barrel `shared/ui`), one more decision per new
file ("which layer?"), and more directories than the code strictly needs at
this size. Accepted deliberately: the alternative pays the cost later, as a
refactor, instead of now, as a convention.

---

## 3. Folder structure

```
frontend/
├── .claude/
│   └── docs/
│       └── BACKEND_ISSUES.md        # running log of monolith gaps (B-nn)
├── docs/
│   ├── ARCHITECTURE.md              # this file
│   ├── DESIGN_SYSTEM.md             # Notion tokens, type scale, component specs
│   ├── COMPONENTS.md                # component inventory + per-component contracts
│   └── ROADMAP.md                   # the commit-by-commit plan
├── e2e/
│   ├── fixtures/
│   │   ├── api.ts                   # spins the monolith via docker compose
│   │   └── user.ts                  # registers a throwaway account per test
│   ├── auth.spec.ts
│   ├── guards.spec.ts
│   └── concurrent-refresh.spec.ts   # the B-01 regression test
├── public/
│   └── favicon.svg
├── src/
│   ├── app/                         # ── ROUTING ONLY ──
│   │   ├── layout.tsx               # <html>, fonts, theme script, providers
│   │   ├── globals.css              # @import tailwind + token layers
│   │   ├── not-found.tsx
│   │   ├── error.tsx
│   │   ├── (auth)/                  # unauthenticated group
│   │   │   ├── layout.tsx           # centred single column, no shell
│   │   │   └── login/
│   │   │       └── page.tsx         # the whole progressive funnel
│   │   ├── (app)/                   # authenticated group, guarded by middleware
│   │   │   ├── layout.tsx           # <AppShell>
│   │   │   ├── page.tsx             # Home
│   │   │   ├── playbooks/
│   │   │   │   └── page.tsx         # empty state today
│   │   │   ├── search/
│   │   │   │   └── page.tsx
│   │   │   └── settings/
│   │   │       └── page.tsx         # deep-linkable settings surface
│   │   └── api/
│   │       └── session/
│   │           └── route.ts         # POST mint / DELETE clear gating cookie
│   │
│   ├── features/                    # ── ONE BOUNDED SLICE EACH ──
│   │   ├── auth/
│   │   │   ├── api/
│   │   │   │   ├── check-email.ts
│   │   │   │   ├── login.ts
│   │   │   │   ├── register.ts
│   │   │   │   ├── refresh.ts
│   │   │   │   └── logout.ts
│   │   │   ├── model/
│   │   │   │   ├── schemas.ts       # zod, mirrors the Pydantic bounds exactly
│   │   │   │   ├── error-map.ts     # api error code → form field (B-07)
│   │   │   │   ├── funnel.ts        # the step machine (email → password | create)
│   │   │   │   ├── session-store.ts # access token in memory, never persisted
│   │   │   │   ├── use-session.ts
│   │   │   │   └── password-strength.ts
│   │   │   ├── ui/
│   │   │   │   ├── auth-card.tsx
│   │   │   │   ├── email-step.tsx
│   │   │   │   ├── password-step.tsx
│   │   │   │   ├── create-password-step.tsx
│   │   │   │   ├── oauth-buttons.tsx
│   │   │   │   └── strength-meter.tsx
│   │   │   └── index.ts             # THE public surface
│   │   └── account/
│   │       ├── api/get-me.ts
│   │       ├── model/use-me.ts
│   │       ├── ui/account-panel.tsx
│   │       └── index.ts
│   │
│   ├── widgets/                     # ── COMPOSITE, CROSS-FEATURE ──
│   │   ├── app-shell/
│   │   │   ├── app-shell.tsx        # sidebar + main, owns the resize/collapse state
│   │   │   ├── topbar.tsx
│   │   │   └── index.ts
│   │   ├── sidebar/
│   │   │   ├── sidebar.tsx
│   │   │   ├── sidebar-item.tsx
│   │   │   ├── sidebar-section.tsx
│   │   │   ├── account-switcher.tsx
│   │   │   ├── resize-handle.tsx
│   │   │   └── index.ts
│   │   ├── command-palette/
│   │   │   ├── command-palette.tsx  # ⌘K
│   │   │   ├── commands.ts          # registry: nav, theme, logout
│   │   │   └── index.ts
│   │   └── settings-dialog/
│   │       ├── settings-dialog.tsx
│   │       ├── settings-nav.tsx
│   │       └── index.ts
│   │
│   ├── shared/                      # ── THE LEAF ──
│   │   ├── ui/                      # design system. No domain knowledge.
│   │   │   ├── button.tsx
│   │   │   ├── input.tsx
│   │   │   ├── textarea.tsx
│   │   │   ├── field.tsx            # label + control + description + error
│   │   │   ├── callout.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── menu.tsx
│   │   │   ├── tooltip.tsx
│   │   │   ├── spinner.tsx
│   │   │   ├── skeleton.tsx
│   │   │   ├── empty-state.tsx
│   │   │   ├── kbd.tsx
│   │   │   ├── divider.tsx
│   │   │   └── icon.tsx
│   │   ├── lib/
│   │   │   ├── http/
│   │   │   │   ├── client.ts        # the only fetch in the app
│   │   │   │   ├── normalize-error.ts   # 3 shapes → 1 (B-06)
│   │   │   │   ├── api-error.ts     # the ApiError class
│   │   │   │   └── refresh-lock.ts  # single-flight across tabs (B-01)
│   │   │   ├── query.ts             # QueryClient factory + default policies
│   │   │   ├── cn.ts
│   │   │   └── assert.ts
│   │   ├── config/
│   │   │   ├── env.ts               # zod-validated, fails at boot not at runtime
│   │   │   ├── routes.ts            # every path as a typed constant
│   │   │   └── flags.ts             # NEXT_PUBLIC_FEATURE_*
│   │   ├── hooks/
│   │   │   ├── use-theme.ts
│   │   │   ├── use-hotkey.ts
│   │   │   ├── use-media-query.ts
│   │   │   └── use-local-storage.ts
│   │   ├── providers/
│   │   │   ├── providers.tsx        # composed root provider
│   │   │   ├── query-provider.tsx
│   │   │   └── theme-provider.tsx
│   │   └── styles/
│   │       ├── tokens.css           # colour, light + dark
│   │       ├── typography.css       # the type scale
│   │       └── primitives.css       # shadows, radii, motion, focus rings
│   │
│   └── middleware.ts                # the route guard
├── biome.json
├── lefthook.yml
├── next.config.ts
├── playwright.config.ts
├── vitest.config.ts
├── tsconfig.json
└── package.json
```

---

## 4. The session model

The single most consequential piece. Three actors: the **browser JS**, the
**Next server**, and **FastAPI**.

### 4.1 Who holds what

| Secret | Where it lives | Readable by |
|---|---|---|
| Refresh token | `HttpOnly` cookie, `Path=/api/v1/auth`, set by FastAPI | nobody in JS; sent only to `/api/v1/auth/*` |
| Access token | JS memory (`session-store.ts`), never persisted | browser JS only |
| **Gating cookie** | `HttpOnly` cookie, `Path=/`, set by **Next** | Next server only |

The gating cookie is the piece that exists purely to solve the render-order
problem: Next has to choose "shell or redirect" before any JS runs, and cookies
are the only thing a navigation carries.

**It is a hint, not an authority.** Middleware checks presence and the `exp`
claim; it never verifies the signature (which would mean shipping
`JWT_SECRET_KEY` to the frontend — an absolute no). FastAPI remains the sole
authority on every actual request. A forged gating cookie buys an attacker a
rendered empty shell and nothing else, because every byte of data still requires
a valid `Authorization: Bearer` that FastAPI validates.

### 4.2 Login

```
1  browser  ─▶  POST  api/v1/auth/login          {email, password}
                     credentials: 'include'
2  fastapi  ─▶  200   {access_token, expires_in}
                + Set-Cookie: refresh_token=…  HttpOnly Path=/api/v1/auth
3  browser      sessionStore.set(access_token, expiresAt)
4  browser  ─▶  POST  /api/session               {access_token}   (Next, same origin)
5  next     ─▶  204   + Set-Cookie: sh_session=… HttpOnly Path=/ SameSite=Lax
6  browser      router.replace(next ?? '/')
```

Step 4 is one extra round trip on login only. It is same-origin and local, so it
costs single-digit milliseconds.

`SameSite=Lax` on the gating cookie, not `Strict`: `Strict` would omit the cookie
on a cross-site *navigation* into the app (a link from email, docs, or an OAuth
redirect later), so the user would land on `/login` despite being signed in. Lax
sends it on top-level GET navigations, which is exactly the case middleware needs.
There is no CSRF exposure, because the cookie authorises nothing.

### 4.3 Navigation to a guarded route

```
browser ─▶ GET /playbooks   (cookie: sh_session=…)
             │
             ├─ middleware: cookie absent or exp passed
             │    └─▶ 307 /login?next=%2Fplaybooks
             └─ middleware: cookie valid
                  └─▶ render shell immediately, no flicker
                        │
                        └─ client: sessionStore empty on cold load
                             └─▶ refresh (§4.4) ─▶ access token ─▶ /users/me
```

The shell paints from the first byte. Only *data* inside it streams in, which is
what Notion does.

### 4.4 Refresh — and the B-01 mitigation

`POST /auth/refresh` is a **mutation** that rotates the token, and the monolith
treats a second presentation of the same token as a replay and revokes every
session for the user. Two tabs cold-loading concurrently would therefore log the
user out everywhere.

Mitigation is two nested layers of single-flight:

```ts
// shared/lib/http/refresh-lock.ts
let inFlight: Promise<Session> | null = null

export function refreshOnce(): Promise<Session> {
  // Layer 1 — within this document: dedupe concurrent callers.
  if (inFlight) return inFlight

  inFlight = (async () => {
    // Layer 2 — across tabs in this browser profile: serialise.
    // The waiter's request carries the ROTATED cookie, so it is not a replay.
    if (typeof navigator !== 'undefined' && 'locks' in navigator) {
      return navigator.locks.request('sh:auth-refresh', doRefresh)
    }
    return doRefresh() // degraded: no Web Locks (old webview, insecure origin)
  })().finally(() => { inFlight = null })

  return inFlight
}
```

Layer 2 is the one that matters. Serialising is sufficient rather than merely
helpful: the second tab blocks until the first finishes, and when it then issues
its request the browser attaches the *new* cookie, so the backend sees a valid
unrotated token and no replay is detected.

**Where this is still not enough**, and why **B-01** stays open on the backend:

- Web Locks are per browser profile. Two profiles or two devices sharing an
  exported token still collide. (Rare in practice — each login gets its own token.)
- `navigator.locks` requires a secure context (`https` or `localhost`) and is
  absent in some embedded webviews. The degraded path is genuinely unsafe there.
- Any bug in this ~20 lines produces a **mass logout**, which is a wildly
  disproportionate blast radius for a client-side mistake.

`e2e/concurrent-refresh.spec.ts` opens two Playwright pages that cold-load
simultaneously and asserts both end authenticated. It is the highest-value test
on the branch.

### 4.5 The 401 interceptor

```
request ─▶ 401 with code invalid_credentials
             ├─ already retried once?  ─▶ hard logout, redirect /login
             └─ no  ─▶ await refreshOnce()
                        ├─ ok    ─▶ replay the original request once
                        └─ fail  ─▶ hard logout, redirect /login
```

Exactly one retry. `/auth/refresh` itself and `/auth/login` are excluded from the
interceptor — retrying a failed refresh through the refresh interceptor is an
infinite loop, and the login form owns its own 401 as a form error.

### 4.6 Logout

```
browser ─▶ POST api/v1/auth/logout        (FastAPI clears the refresh cookie)
        ─▶ DELETE /api/session             (Next clears the gating cookie)
           sessionStore.clear()
           queryClient.clear()             ← or the next user sees cached data
           router.replace('/login')
```

`queryClient.clear()` is not optional. Without it, a second user logging in on the
same browser sees the previous user's cached `/users/me` for one frame.

Logout is best-effort on the network: if `POST /auth/logout` fails, local state is
cleared anyway. Leaving the user apparently logged in because a network call
failed is worse than a refresh token that lives out its TTL.

---

## 5. Data layer

**TanStack Query owns everything the server owns.** No server data in React state,
no server data in a Zustand store. The only client-owned state is: the access
token (memory), theme, sidebar width/collapsed, and the auth funnel's current
step.

```ts
// shared/lib/query.ts
new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) =>
        error instanceof ApiError && error.status >= 500 ? count < 2 : false,
      refetchOnWindowFocus: false,   // Notion feels calm; refetch storms do not
    },
    mutations: { retry: false },     // never silently repeat a write
  },
})
```

`retry: false` on 4xx is deliberate: retrying a 401 fights the refresh
interceptor, and retrying a 409 on register is pointless.

**Query keys** are centralised so invalidation is never a guessing game:

```ts
export const queryKeys = {
  me: ['me'] as const,
  playbooks: { all: ['playbooks'] as const, one: (id: string) => ['playbooks', id] as const },
}
```

**Forms:** React Hook Form with `zodResolver`. The Zod schemas in
`features/auth/model/schemas.ts` mirror the Pydantic bounds *exactly* — they are
transcribed from `user_schemas.py` and the value objects, with a comment pointing
at the source, because a client rule that is stricter than the server's rejects
valid input and one that is looser produces a round trip that could have been
avoided. A unit test asserts each bound against the values documented in
`DESIGN.md`.

Server-side field errors are merged back into the form via `setError`, keyed
through `error-map.ts` (**B-07**).

---

## 6. Routing and guards

Two route groups, because they have genuinely different chromes:

- `(auth)` — no shell, centred single column, `max-width: 320px`.
- `(app)` — the shell. Guarded.

`src/middleware.ts` matches `(app)` paths and does three things:

1. No valid gating cookie on an `(app)` path → `307 /login?next=<encoded path>`.
2. Valid gating cookie on `/login` → `307` to `next` or `/`.
3. Everything else passes through.

```ts
export const config = {
  matcher: ['/((?!_next/static|_next/image|api/|favicon|.*\\..*).*)'],
}
```

The `next` parameter is validated before use — it must start with a single `/`
and must not start with `//` or contain a scheme. An unvalidated `next` is an
open-redirect, and login redirects are the classic place it shows up.

---

## 7. Error handling

One normaliser at the boundary turns the monolith's three shapes (**B-06**) into
one type. Nothing downstream ever sees a raw response.

```ts
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,               // 'invalid_credentials' | 'network' | 'unknown' | …
    message: string,
    readonly fieldErrors: Record<string, string> = {},
  ) { super(message) }
}
```

`normalizeError` handles, in order:

1. `{"error": {code, message}}` — the `AppError` envelope. Preferred.
2. `{"detail": [{loc, msg, type}]}` — FastAPI request validation. `loc` becomes
   `fieldErrors`, `code` becomes `validation_error`.
3. `{"detail": "…"}` — Starlette `HTTPException`.
4. Unparseable body or a thrown `TypeError` from `fetch` — synthesised
   `code: 'network'`, which the UI renders as "Can't reach the server" rather than
   as a credential problem. Distinguishing these matters: telling a user their
   password is wrong when the API is down is the worst possible message.

Each of the four paths has a unit test.

**User-facing message policy:** never render the backend's `message` verbatim for
a known `code` — map the code to copy we control, so the UI stays consistent and
translatable. Fall back to the server message only for unmapped codes.

---

## 8. Theming

Every colour is a CSS custom property on `:root`, overridden under
`.dark` (see `DESIGN_SYSTEM.md` for the values). No component ever hardcodes a
colour; Biome forbids hex literals outside `shared/styles/`.

Tri-state: `system` (default) | `light` | `dark`, persisted in `localStorage`,
with `system` following `prefers-color-scheme` live.

The no-flash inline script runs **before** first paint in `<head>`:

```html
<script>
  try {
    const s = localStorage.getItem('sh:theme') ?? 'system'
    const dark = s === 'dark' ||
      (s === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
    document.documentElement.classList.toggle('dark', dark)
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
  } catch {}
</script>
```

It must be inline and synchronous — a React effect runs after paint, which is
exactly one frame of white on a dark-mode load. `colorScheme` is set too, so
native scrollbars and form controls match.

---

## 9. Configuration

`shared/config/env.ts` parses `process.env` through Zod at module load and
**throws on a missing or malformed value**, mirroring the backend's stance that
`JWT_SECRET_KEY` has no default. A frontend that boots with
`NEXT_PUBLIC_API_URL` undefined and then fails every request with a confusing
relative-URL error is strictly worse than one that refuses to start.

```
NEXT_PUBLIC_API_URL=http://localhost:8000      # FastAPI origin, no trailing slash
SESSION_COOKIE_NAME=sh_session                 # server-only
NEXT_PUBLIC_FEATURE_CHECK_EMAIL=false          # B-02 rollout flag
NEXT_PUBLIC_FEATURE_OAUTH=false                # Phase 4, off until real
```

Server-only variables are read in a separate `serverEnv` object that is never
imported from a client component, so a stray import cannot leak one into the
bundle.

`shared/config/routes.ts` holds every path as a constant. No string literal paths
in components — a renamed route should be one edit and a type error everywhere
else.

---

## 10. Testing

| Layer | Tool | What it covers |
|---|---|---|
| Unit | Vitest | `normalizeError` (all four paths), Zod bounds vs. Pydantic, `refreshOnce` dedupe, password strength, `next` param validation |
| Component | Vitest + Testing Library | funnel step transitions, field error mapping, Button/Input/Field a11y contracts |
| E2E | Playwright vs. `docker compose` monolith | register → shell, login → shell, guard redirect + `next` round-trip, logout, **two-tab concurrent refresh (B-01)** |

E2E runs against a real monolith, not a mock. The whole point is to catch contract
drift, which a mock by construction cannot do.

---

## 11. Decision log

| # | Decision | Rejected alternative | Why |
|---|---|---|---|
| D-01 | Browser → FastAPI directly, backend adds CORS | Next BFF proxy at `/api/v1/*` | User's call. Simpler frontend, no proxy to maintain per endpoint. Costs the SSR-auth story, recovered by D-02. |
| D-02 | Next mints an `HttpOnly` gating cookie via one route handler | JS-readable cookie; or accept the flicker | No guard flicker, and the token is not exfiltrable by XSS. ~60 lines. |
| D-03 | Gating cookie is `SameSite=Lax`, unverified, presence+`exp` only | `Strict`; or verify the signature | `Strict` drops the cookie on inbound cross-site navigations. Verifying would require the backend's signing key in the frontend. |
| D-04 | Single-flight refresh via Web Locks + in-page dedupe | Nothing; or a `localStorage` mutex | **B-01** makes concurrent refresh a mass-logout bug. Web Locks is the only real cross-tab primitive. |
| D-05 | Access token in memory only | `localStorage`; `sessionStorage` | Survives nothing, which is the point. Cold load costs one refresh; XSS cannot read a token that is not stored. |
| D-06 | Feature-sliced `app`/`widgets`/`features`/`shared` | App Router colocation | Three cross-cutting surfaces exist on day one (sidebar, palette, settings dialog). Named layers beat an unruled `components/` bucket. |
| D-07 | Inter self-hosted via `next/font` | Notion's raw system stack | The system stack renders as Cantarell on Linux and stops looking like Notion. Inter is the closest single face to Notion-on-macOS and is identical everywhere. |
| D-08 | Light + dark tokens from the first commit | Light only, dark later | Dark is nearly free if no component hardcodes a colour, and a retrofit means touching every component. |
| D-09 | TanStack Query + RHF + Zod | Server Actions; hand-rolled fetch | Server Actions run where the token isn't (D-01), which would recreate the BFF accidentally. The refresh interceptor must be correct (D-04), not hand-rolled per call site. |
| D-10 | Zod schemas transcribed from Pydantic, with a test | Loose client validation | A client rule stricter than the server rejects valid input; looser wastes a round trip. |
| D-11 | Real sidebar IA with proper empty states | Account-only shell; dimmed "coming soon" rows | Finishes the shell once. Empty states are real UI; dimmed rows are dead UI. |
| D-12 | Settings is read-only, verification UI omitted | Disabled inputs with "coming soon" | **B-08**/**B-09**: no endpoint exists. Shipping a control that cannot work is a lie in the UI. |
| D-13 | `check-email` behind a flag with an optimistic-login fallback | Block the branch on the backend | The branch stays reviewable and runnable before the endpoint lands (**B-02**). |
