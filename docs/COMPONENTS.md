# Component inventory & contracts

The build list. Every component that ships on `feature/basic-auth`, with its
prop contract, states, a11y obligations, and the commit that introduces it
(see [`ROADMAP.md`](./ROADMAP.md)).

Visual specs live in [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md); this is the API
surface.

Conventions for every component here:

- Named export, no default export. Directory-kebab filenames, `PascalCase` names.
- Props extend the underlying element's props (`React.ComponentProps<'button'>`)
  and forward `className`, merged through `cn()` so the caller always wins.
- `ref` is a normal prop (React 19 — no `forwardRef`).
- Server Component by default; `'use client'` only where state, effects, or
  event handlers demand it. Marked below.
- No colour literals. No `px` values that duplicate a token.

---

## 1. `shared/ui` — the design system

Zero domain knowledge. A component here must be usable in a repo that has never
heard of a playbook.

### Button — `C-08`

```ts
type ButtonProps = React.ComponentProps<'button'> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'   // default 'secondary'
  size?: 'sm' | 'md' | 'lg'                                // default 'md'
  loading?: boolean
  iconLeft?: React.ReactNode
  iconRight?: React.ReactNode
  fullWidth?: boolean
}
```

States: rest · hover · active · focus-visible · disabled · loading.

- `loading` implies `disabled`, sets `aria-busy="true"`, and swaps the label for a
  `Spinner` **without changing the button's width**.
- `disabled` keeps `pointer-events` so a wrapping tooltip still fires.
- Icon-only usage requires `aria-label`; a dev-mode assertion warns when there is
  no accessible name.

Client only if it takes an `onClick` — the component itself is renderable on the
server.

### Input — `C-09`

```ts
type InputProps = Omit<React.ComponentProps<'input'>, 'size'> & {
  size?: 'md' | 'lg'          // default 'md'; auth uses 'lg' (40px / 16px text)
  invalid?: boolean
  iconLeft?: React.ReactNode
}
```

`invalid` drives both the visual error state and `aria-invalid`. Normally set by
`Field`, not by the call site.

`size="lg"` exists specifically because iOS Safari zooms the viewport when
focusing an input under 16px.

### Textarea — `C-09`

Same contract minus `size`; `rows` default 3, `resize: vertical`, and an optional
`autoGrow` that syncs height to content (used later by the playbook prompt box).

### Field — `C-09` *(client)*

The a11y wrapper. Owns every id relationship so no call site can get it wrong.

```ts
type FieldProps = {
  label: string
  htmlFor?: string            // generated via useId() when omitted
  description?: string
  error?: string
  required?: boolean
  children: React.ReactNode   // receives id / aria-* via context
}
```

Wiring it guarantees:

| Concern | Implementation |
|---|---|
| Label association | `<label htmlFor={id}>` |
| Description | `aria-describedby={descId}` |
| Error | `aria-errormessage={errId}` + `aria-invalid="true"` |
| Announcement | error node is `role="alert" aria-live="polite"` |
| Required | visual marker **and** `required` on the control |
| No layout shift | error line height reserved at all times |

The reserved error line is the detail that matters: without it, every failed
submit shifts the form down and the user loses their place.

### Callout — `C-10`

```ts
type CalloutProps = {
  tone?: 'gray' | 'blue' | 'yellow' | 'orange' | 'red' | 'green' | 'purple'
  icon?: React.ReactNode
  title?: string
  children: React.ReactNode
}
```

Used on this branch for auth-level errors ("Can't reach the server") and later for
the ToS risk banner and AI verdict. `tone="red"` renders with `role="alert"`;
other tones render as plain regions, because a decorative callout announcing
itself is noise.

### Spinner — `C-10`

```ts
type SpinnerProps = { size?: 12 | 16 | 20 | 24; label?: string }
```

`currentColor` so it inherits from the button or text it sits in. `role="status"`
with an `aria-label` defaulting to "Loading". Hidden from a11y when nested inside
an `aria-busy` parent that already announces — avoids a double announcement.

Under `prefers-reduced-motion`, the rotation is replaced by an opacity pulse.

### Skeleton — `C-10`

```ts
type SkeletonProps = { width?: number | string; height?: number | string; radius?: 'sm' | 'md' | 'full' }
```

`--color-hover` background with a shimmer keyframe. `aria-hidden` — the container
carries the loading announcement, not each placeholder.

### EmptyState — `C-10`

```ts
type EmptyStateProps = {
  icon?: React.ReactNode
  title: string
  description?: string
  action?: React.ReactNode
}
```

One `action` slot, by design (§5.8 of the design system). If a screen genuinely
needs two, the second belongs in the topbar.

### Divider · Kbd · Icon — `C-10`, `C-11`

- `Divider` — `orientation?: 'horizontal' | 'vertical'`, `label?: string`. With a
  label it renders the "───── or ─────" pattern the auth card needs; the rule is
  `aria-hidden` and the label is real text.
- `Kbd` — renders a key hint (`⌘`, `K`). Platform-aware: `⌘` on Apple,
  `Ctrl` elsewhere, resolved client-side after mount to avoid a hydration
  mismatch.
- `Icon` — thin wrapper over `lucide-react` fixing size to 16px and stroke to
  1.75, which is closer to Notion's line weight than lucide's default 2. Exports
  only the icons actually used, named semantically (`IconSearch`, not
  `MagnifyingGlass`) so swapping the icon library is one file.

### Dialog · Menu · Tooltip — `C-12` *(client)*

Radix wrappers (`@radix-ui/react-dialog`, `-dropdown-menu`, `-tooltip`), styled to
the tokens. We wrap rather than use them raw so that focus trapping, scroll lock,
`Escape`, typeahead, and collision-aware positioning are solved once and cannot be
forgotten at a call site.

`Dialog` adds a `size?: 'sm' | 'md' | 'wide'` prop — `wide` is the Notion settings
modal (`min(1150px, 90vw)`).

`Tooltip` enforces a 400ms open delay and `0ms` between adjacent triggers, which
is Notion's behaviour and the reason its toolbars do not flicker.

---

## 2. `features/auth`

Public surface (`features/auth/index.ts`) — everything else is internal:

```ts
export { AuthCard } from './ui/auth-card'
export { useSession } from './model/use-session'
export { useLogout } from './model/use-logout'
export type { Session } from './model/session-store'
```

### AuthCard — `C-20` *(client)*

The whole funnel. Owns the step machine; the individual step components are
presentational.

```ts
type AuthCardProps = { next?: string }   // validated redirect target
```

Step machine (`model/funnel.ts`):

```
                    ┌──────────────────────────────────────┐
                    │              email                   │
                    │  submit → POST /auth/check-email     │
                    └──────┬───────────────────┬───────────┘
              exists:true  │                   │  exists:false
                           ▼                   ▼
                  ┌────────────────┐   ┌──────────────────────┐
                  │    password    │   │   create-password    │
                  │ POST /login    │   │ POST /register       │
                  └────────┬───────┘   └───────────┬──────────┘
                           └─────────┬─────────────┘
                                     ▼
                              mint gating cookie
                              → router.replace(next ?? '/')

  flag off / 429 / 5xx on check-email
      └─▶ password step in "ambiguous" mode:
            401 → inline branch "Create an account instead?" → create-password
```

Behaviour contract:

- **Back** returns to the email step with the address preserved and re-editable.
  It does not clear the funnel.
- Focus moves to the new step's first input on every transition, and the step
  change is announced via a polite live region.
- The email is rendered as a non-editable chip on steps 2/3 (with the back
  affordance), so the user can see what they are authenticating as.
- Browser back/forward is **not** wired to the step machine. The funnel is one
  route; hijacking history in a two-step form makes the back button ambiguous.
- Enter submits the current step. Nothing auto-advances on blur or on a debounce
  — an accidental network call per keystroke on an enumeration endpoint is both a
  UX and an abuse problem.

### EmailStep — `C-22` *(client)*

Single `email` field (`autocomplete="email"`, `inputMode="email"`,
`autoFocus`), primary full-width `lg` Continue button, `OAuthButtons` above a
labelled divider.

Validation is Zod-on-submit, not on change: validating an email while it is being
typed flags every address as invalid until the moment it isn't.

A `check-email` failure never blocks — it degrades to the ambiguous password step.

### PasswordStep — `C-23` *(client)*

```ts
type PasswordStepProps = { email: string; ambiguous?: boolean; onBack: () => void }
```

`autocomplete="current-password"`, `autoFocus`, a show/hide toggle
(`aria-pressed`, `aria-label` switching between "Show password" / "Hide
password"). No "Forgot password?" link — there is no endpoint (**B-10**), and a
link to a dead page is worse than its absence.

`invalid_credentials` renders as a field-level error under the password input, not
as a page-level callout — the error belongs to the field the user can fix. In
`ambiguous` mode it renders instead as the inline "create an account" branch.

### CreatePasswordStep — `C-24` *(client)*

```ts
type CreatePasswordStepProps = { email: string; onBack: () => void }
```

`autocomplete="new-password"`, a `StrengthMeter`, and an optional `username`
field — optional because the backend's `username` is nullable and cosmetic
(`Username` value object, `^[A-Za-z0-9_-]+$`). It is collapsed behind an "Add a
username" disclosure so the default path is two fields, not three.

No confirm-password field: with a visible show/hide toggle, a confirm field
measurably increases abandonment and catches almost nothing. The requirement is
`MIN_PASSWORD_BYTES` from the backend's `RawPassword` value object, mirrored in
Zod and asserted by a test.

### StrengthMeter — `C-24`

Four segments, driven by `model/password-strength.ts`. Purely advisory — it never
blocks submit, and the only hard gate is the length the backend enforces. It also
reports **bytes**, not characters, because the backend's bound is in bytes and an
emoji-heavy passphrase can pass a character check and fail the server's.

### OAuthButtons — `C-26`

Renders only when `NEXT_PUBLIC_FEATURE_OAUTH=true`, which is `false` on this
branch. GitHub first, then Google, matching `FEATURES.md` Phase 4 ordering.

Deliberately **not** shipped as disabled buttons — a dead control on the primary
auth screen is the worst place to put one. The component and its slot exist so
Phase 4 is a flag flip plus a handler.

### useSession / session-store — `C-19` *(client)*

```ts
type Session = { accessToken: string; expiresAt: number }

useSession(): {
  session: Session | null
  status: 'unknown' | 'authenticated' | 'anonymous'
  setSession(s: Session): void
  clear(): void
}
```

Access token in a module-level store (Zustand), **never persisted**. `status`
starts `unknown` on a cold load and resolves after the bootstrap refresh — call
sites must handle `unknown` rather than treating it as `anonymous`, or the shell
will flash a logged-out state.

### useLogout — `C-27` *(client)*

Runs the §4.6 sequence: `POST /auth/logout` → `DELETE /api/session` →
`sessionStore.clear()` → `queryClient.clear()` → `router.replace('/login')`.
Every step runs even if an earlier one fails.

---

## 3. `features/account`

```ts
export { AccountPanel } from './ui/account-panel'
export { useMe } from './model/use-me'
```

### useMe — `C-19`

`useQuery` on `queryKeys.me` → `GET /users/me`. Enabled only when
`status === 'authenticated'`.

### AccountPanel — `C-33`

Read-only, per **B-09**: email, username (or "Not set"), member-since, then theme
selection, "Log out", and "Log out of all devices" as a `danger` button behind a
confirm dialog.

`email_verified_at` is **not** rendered (**B-08**) — there is no way for a user to
act on it. No disabled inputs, no "coming soon" rows.

---

## 4. `widgets`

### AppShell — `C-28` *(client)*

```ts
type AppShellProps = { children: React.ReactNode }
```

Grid: `[sidebar] [main]`. Owns sidebar width and collapsed state, persisted to
`localStorage` and applied via a CSS variable so a reload restores the layout
without a jump.

Responsive: below `768px` the sidebar becomes an overlay drawer with a scrim and
its own focus trap, and the topbar gains a menu trigger.

Renders a "Skip to content" link as the first focusable element, and `<main>` with
`id="content"` and `tabIndex={-1}`.

### Sidebar — `C-29` *(client)*

Structure, top to bottom: `AccountSwitcher` · Search (opens the palette) · Home ·
New playbook · `PLAYBOOKS` section (empty today) · spacer · Settings · Help.

- `SidebarItem` — `{ href, icon, label, badge?, active? }`. `active` is derived
  from `usePathname()`, never passed by hand.
- `SidebarSection` — collapsible, with an uppercase `--text-label` header and its
  collapsed state persisted per section.
- `ResizeHandle` — 4px hit area on the right edge; pointer drag clamped to
  `--sidebar-width-min/max`, plus keyboard support (arrow keys move 16px,
  `Home`/`End` snap to the bounds) with `role="separator"` and
  `aria-valuenow`/`min`/`max`. Double-click resets to 240px.

### Topbar — `C-30`

`--topbar-height: 45px`, breadcrumb on the left, actions on the right. No bottom
border — separation is by surface tint, per the design system. Sticky, with the
elevated background only once the content beneath has scrolled.

### CommandPalette — `C-31` *(client)*

`⌘K` / `Ctrl+K` globally. Radix Dialog + a filtered list.

`commands.ts` is a registry, not a switch statement, so a feature contributes
commands without the palette importing it:

```ts
type Command = {
  id: string
  label: string
  group: 'Navigation' | 'Actions' | 'Appearance' | 'Account'
  keywords?: string[]
  shortcut?: string[]
  run(ctx: CommandContext): void | Promise<void>
}
```

Day-one commands: go to Home / Playbooks / Settings, New playbook, Toggle theme,
Set theme light/dark/system, Log out.

Full keyboard contract: `↑`/`↓` move, `Enter` runs, `Escape` closes, `Tab` is
trapped. The list is `role="listbox"` with `aria-activedescendant`; the input
keeps focus throughout so typing never breaks.

Empty query shows recents; no match shows an empty state, not a blank box.

### SettingsDialog — `C-33` *(client)*

Notion's wide modal with its own left nav. Day one has one section (Account,
rendering `AccountPanel`) and the nav is present but single-item, because
`/settings` is also a real route — the dialog and the route render the same
component tree, so a deep link works and the nav does not have to be invented
twice.

---

## 5. `app` — routing only

| Path | Group | Renders | Commit |
|---|---|---|---|
| `/login` | `(auth)` | `AuthCard` | `C-20` |
| `/` | `(app)` | Home empty state | `C-32` |
| `/playbooks` | `(app)` | Playbooks empty state | `C-32` |
| `/search` | `(app)` | Search empty state | `C-32` |
| `/settings` | `(app)` | `SettingsDialog` content as a page | `C-33` |
| `/api/session` | — | `POST` mint / `DELETE` clear gating cookie | `C-17` |

Every page file is expected to be under ~30 lines. A page that grows logic has a
feature or widget hiding in it.

---

## 6. Build order

Dependencies only — `COMPONENTS.md` order is not build order.

```
tokens + fonts (C-04..07)
   └─▶ Button, Input, Field, Callout, Spinner, Skeleton, EmptyState (C-08..11)
          ├─▶ Dialog, Menu, Tooltip (C-12)
          │      └─▶ CommandPalette, SettingsDialog (C-31, C-33)
          └─▶ AuthCard + steps (C-20..26)
                 ▲
env + http + refresh-lock + query (C-13..16)
   └─▶ session store + route handler + middleware (C-17..19)
          ├─▶ AuthCard (needs the session to redirect)
          └─▶ AppShell / Sidebar / Topbar (C-28..30)
                 └─▶ empty states (C-32)
```

The critical path is the middle column: nothing meaningful can be built or tested
until `env → http → refresh-lock → session` exists, which is why it lands before
any auth UI.
