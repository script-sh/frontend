# The assistant in the web app - chats, the panel, cards and navigation (stage 6, Assistant.2)

**Written:** 2026-11-17. **Spec version:** 3. **Status:** r3 for adversarial review (r2 rejected: *Working…* stuck
on by turns that end without a terminal part; three advisories. r1 rejected: turns judged by seq, the cursor moved
by an optimistic part, the allowance rounded up, Approve beside a summarised diff, PR 3 depending on PR 4. See
*Changed in r3* and *Changed in r2*).

The backend of the assistant is finished (`script-sh/monolith` 5a-5d, `ASSISTANT1_SPEC.md`): every workspace has an
assistant operator, a person has chats with it, a turn writes typed **parts** that stream over SSE, and the platform
pays for it within a free daily allowance. Nothing in the web app shows any of it. This stage makes the assistant
**the main way to use the platform** (`PRODUCT_ROADMAP.md` 1.2): **`/` opens the assistant** - a chat page like
Claude's, a list of chats, continue one or start a new one - and the same chat lives in a side panel on every other
signed-in page, carrying the page's context, rendering cards through the person's own endpoints, and moving the
person's browser when the assistant navigates. The playbook list moves to `/playbooks`.

**Depends on** monolith 5a-5d, and - for PR 5 - the **parts fix** (`.plans/ASSISTANT_PARTS_FIX.md`: `answers_seq` on
every assistant part, the reaper's `paused {failed}` part), a small monolith PR that merges before PR 5. The contract
is `../monolith/docs/FRONTEND_INTEGRATION.md` (*Operators* - the assistant paragraphs - and *The assistant's chats*)
and `../monolith/docs/openapi.json`; until 5d merges, the newest copies are in
`monolith/.worktrees/assistant-process/docs/`. Design decisions it executes: `ASSISTANT1_SPEC.md` A3, A5, A12,
A42-A47 and the *Navigation destinations* table; `ASSISTANT_SPEC.md` S3, S5-S9 (S5's "of an organisation" and S6's
"never an automatic navigation" are superseded by the owner decisions below and A43).

## Summary

| | |
|---|---|
| Status | COMPLETE |
| Open questions | 1 (blocking: 0) |
| Contract changes | YES, frontend-internal only (see *Contract changes*), including the route of the playbook list; the backend change it relies on (`answers_seq`, the `failed` part) is specified in `ASSISTANT_PARTS_FIX.md`, not here |
| Cross-module impact | YES - `features/operators`, `ai`, `workspaces`, `fleet`, `change-requests`, `playbooks`, `jobs`, `auth` (landing only by `routes.home()`'s new meaning), `widgets/app-shell`, `shared/lib/http`, `shared/config`; `e2e/` |
| Recommended next step | adversarial spec review (round 3), then PR 1 |

## Baseline assessment

| Dimension | Assessment |
|---|---|
| Modules touched | new `features/assistant`, new `widgets/assistant`; `widgets/app-shell`; `features/operators`, `ai`, `workspaces`, `fleet`, `change-requests`, `playbooks`, `jobs`; `shared/lib/http`, `shared/config/{routes,api-paths}`, `shared/lib/query/query-keys`, `shared/styles/tokens.css`, `shared/ui/icon.tsx`; `app/(app)/page.tsx`, new `app/(app)/playbooks/page.tsx`, `app/(app)/assistant/**`, `app/(app)/layout.tsx`, `app/explore/layout.tsx`; `e2e/playbooks.spec.ts`; i18n `en.json`, `ru.json`; `CLAUDE.md` routes table |
| Contracts affected | backend: none changed here (read only; `answers_seq` comes from the parts fix). Frontend-internal: `AppShell`/`ExploreShell` props, `routes.home` split into `home` and `playbooks`, `workspaceTabs`, `useWorkspaceAdmin`, `patchRequest`, `FleetQuery`/`FleetFilter`/`FleetParams`, `Operator` type, `CONFIGURABLE_PURPOSES`, a new `apiStream` |
| Persistent data | browser storage only: `localStorage` `sh:assistant:<userId>` (panel open, the panel's chat per workspace). Nothing server-side |
| External dependencies | none new (zod, TanStack Query, next-intl already present) |

| Factor | Level | Rationale |
|---|---|---|
| Component count | HIGH | the modules above |
| Interface changes | INTERNAL | frontend types, props and the list's route; the API is consumed as published |
| Data migration | NONE | old `/?q=&tag=&page=` bookmarks are redirected (C49) |
| Performance-critical impact | INDIRECT | one long-lived SSE connection per watched chat; a 30 s session poll while working; the app shell's grid |

**Risk check.** Top failures: (1) a `navigate` part executes when it should not - read back, from another tab, in
answer to an older message, or twice - and moves the person's browser unasked; (2) the stream loses or duplicates
parts across a reconnect, freezes on a silent network drop, or the HTTP client's 15 s timeout kills it; (3)
*Working…* and Stop stay on for a turn that will never end. **Rollback:** frontend only, every PR revertable on its
own in minutes; the API keeps working without these pages. **Prior art:** the refine chat (`feature/refine-chat`),
the operators and requests surfaces of A4.3 (`OPERATORS_UI_SPEC.md`), the jobs polling of A3.3.

## Owner decisions (2026-11-17, not reopened here)

| # | Decision |
|---|---|
| O-1 | A chat UI **like Claude's**: a list of chats, newest first, continue any or start a new one; the assistant is the main way to use the platform, with the existing pages around it |
| O-2 | Available to **everyone, personal workspaces included**. It appears in every workspace at once; admins tune it on the **Operators** tab, which personal workspaces therefore get, together with the **AI** tab |
| O-3 | A free daily allowance on the platform key, $0.50 per person; show what is left |
| O-4 | **Live `navigate` parts execute automatically** in the browser, after switching to the chat's workspace, only when they arrive live over the stream in answer to the newest message; read back later they are buttons |
| O-5 | Desktop only |
| O-6 | No comments in code; few tests, each aimed at a way the code can be silently wrong |
| O-7 | **`/` opens the assistant** (chat-first, like Claude). The playbook list moves to its own route; post-login lands on the assistant; old bookmarks keep working |

## Facts (verified in the code, 2026-11-17)

Frontend (`frontend/`, `main`):

- **There are no generated types.** Every feature hand-writes its API types (`features/*/api/*.ts`, e.g.
  `features/operators/api/operators.ts:22-35`); `package.json` has no `openapi-typescript`. This stage follows the same
  rule and transcribes from `openapi.json`.
- The HTTP client (`shared/lib/http/client.ts`) is the only place `fetch` may be called. `send()` aborts the whole
  request - **body included** - after `req.timeoutMs ?? 15_000` (`:21`, `:69-71`); nothing streams today. A `401` on a
  `required` request refreshes once through `refreshOnce()` and retries (`:126-144`).
- `AppShell` (`widgets/app-shell/app-shell.tsx:152-169`) is a two-column grid. It is rendered by `app/(app)/layout.tsx`
  and, for a signed-in visitor, by `ExploreShell` (`explore-shell.tsx:47-55`) under `app/explore/layout.tsx` - two
  layouts, so **crossing `/explore` ↔ an `(app)` route remounts `AppShell`**.
- Biome forbids a widget importing another widget, and a feature importing another feature's internals or any widget
  (`biome.json:143`, `:168`). `widgets/workspace-page` composes features through slots (`workspace-page.tsx:8-16`).
- **`/` is the playbook list today**: `app/(app)/page.tsx` renders `PlaybookList`; `routes.home(q)` is
  `withQuery('/', {q, tag, page})` (`routes.ts:70`). `app/(app)/playbooks/` holds `[id]/…` and `new/` and **no
  `page.tsx` or `layout.tsx`**, so `/playbooks` is free: a static index route beside the static `new` and the dynamic
  `[id]` does not collide. `next.config.ts` has no redirects; there is no middleware.
- `routes.home(...)` call sites (`rg 'routes\.home\('`, exactly 37 in `src/`), by meaning:
  - **the list** - `app-shell.tsx:101` (the Playbooks nav item, active on `pathname === '/'` at `:89`),
    `playbook-nav-list.tsx:65` (*all playbooks*), `playbook-breadcrumb.tsx:26`, `playbook-list.tsx:56`, `:68`, `:94`,
    `tag-list.tsx:20`, `use-playbook-list.ts:41`, `playbook-filters.tsx:39`, `:74`, `:97`, `use-playbook-settings.ts:91`
    (after deleting a playbook);
  - **home / landing** - `app-shell.tsx:21` (wordmark), `(auth)/layout.tsx:21`, `app/not-found.tsx:13`,
    `(app)/not-found.tsx:11`, `app/error.tsx:33`, `invitation-accept.tsx:55`, `:88`, `workspace-switcher.tsx:65`,
    `workspace-settings.tsx:205`, `:352`, `:494`, `:504`, the *go home* links of `playbook-view.tsx:74`,
    `playbook-overview.tsx:73`, `version-detail.tsx:81`, `playbook-settings.tsx:101`, `playbook-editor.tsx:316`, and every
    sign-in landing `next ?? routes.home()` (`login-form.tsx:59`, `use-login.ts:42`, `login-code-form.tsx:34`,
    `use-login-code.ts:76`, `use-mfa-step.ts:29`, `oauth-return.tsx:74`, `signup-form.tsx:46`, `use-signup.ts:37`).
- e2e: `e2e/playbooks.spec.ts:43-45` clicks **Playbooks** and waits for `/`; `:131` deletes a playbook and waits for `/`;
  `e2e/fixtures/account.ts:21` signs up and waits for `/`.
- Sidebar: **Requests** only for organisations (`app-shell.tsx:118`). `RequestList` answers a personal workspace with
  a notice (`change-requests/ui/request-list.tsx:131-132`). `WorkspaceSettings` renders tabs only for an organisation
  (`workspace-settings.tsx:486-497`); `workspaceTabs(role)` (`:380-392`). `Loaded` calls `useWorkspaceAdmin(id,
  canManage)`, whose `members` query is always enabled and `invitations` enabled for a manager
  (`use-workspace-admin.ts:62-70`). The switcher offers settings only for an organisation (`workspace-switcher.tsx:75-80`).
- The current workspace is `localStorage` `sh:workspace:<userId>` (`workspaces/model/current-workspace.ts`), read by
  `useCurrentWorkspace` (`model/use-workspaces.ts:25-37`). The switcher's change is `select(id)`,
  `invalidateQueries(['playbooks'])`, `router.push(home)` (`workspace-switcher.tsx:62-66`); no reusable "switch".
- `Operator` has no `kind` (`operators/api/operators.ts:22-35`); `patchRequest(form)` **always sends `name`** and has no
  access to a kind (`operators/model/operator-form.ts:88-90`); the operator page always renders **Keys** and **Revoke**
  (`operator-page.tsx:119-125`, `:346`); `OperatorEvent` has no `session_id` (`:51-59`).
- The AI tab's assignable purposes are `generate`, `explain`, `analyze` (`ai/api/assignments.ts:5`). `usd()`
  (`ai/model/money.ts:24-29`) **rounds to the nearest cent** (`value.toFixed(2)`) and shows a sub-cent amount exactly.
- Fleet: `FleetFilter` = `q, selector, status, page` (`fleet/model/fleet-filter.ts:7-12`), `fleetQuery` (`:32-35`),
  `FleetParams` and `apiPaths.workspaceMachines` (`api-paths.ts:44-50`, `:222-229`), `routes.fleet` (`routes.ts:92-98`).
  The empty state assumes nothing is enrolled (`fleet-list.tsx:193-200`).
- Reusable pieces behind `index.ts`: `diffParts`, `VersionChanges` (playbooks); `JobList` with source
  `{playbookId, dispatchId?} | {machineId}` (`jobs/model/use-jobs.ts:22-24`), `isLive`, `jobBadge`, `stepSummary`;
  `useWorkspaceMachines`, `LabelChips`, `OnlineDot` (fleet). The request page's `Rationale`, `Changes`, `Decision`
  (`request-detail.tsx:43`, `:54`, `:111`) and `canDecide` (`request-view.ts:48`) are internal to change-requests;
  `useMachineNames` (`use-change-requests.ts:64`).
- There is **no route for a single job** (`routes.ts`); a playbook's jobs are on its Activity tab, a machine's on
  `/fleet/[id]?tab=jobs`.

Backend (`monolith/.worktrees/assistant-process`, plus the parts fix):

- Routes and shapes: `presentation/api/v1/routers/assistant.py`. `Session.spent_usd` is a decimal **string**;
  `PartResponse = {seq, turn_id, role, agent, kind, body, created_at}` and, with the parts fix, **`answers_seq: int |
  null`**. `GET …/messages` takes `after ≥ 0`, `limit ≤ 200`. The stream takes `after` and a numeric `Last-Event-ID`
  (which wins); frames are `id: <seq>\nevent: part\ndata: <one-line JSON>\n\n`, a keepalive `: keepalive\n\n` every
  15 s, closed by the server after 5 minutes.
- **How a turn reads and ends** (`src/app/assistant/runner.py`, `store.py`): one `turn_id` per wake-up (`runner.py:95`);
  at the turn's start it reads the person messages after its checkpoint's `consumed_seq` (`:156-158`); a message
  committed after that read is answered by a **later** turn. A wake-up for a chat that is `ended`, or `paused` with no
  person message newer than the pause, is **released without writing any part** (`:87-92`). A normal turn ends with
  one terminal part (`done` `:186`, `paused` `:183`, `stopped` / `error` `:196-205`). **A turn whose lease lapses
  writes nothing more** (`:78-81`) and so may stop **without a terminal part**; its retry runs under a **new**
  `turn_id` (`store.py:131-132`), or is dropped when another wake-up is queued (`:122-123`). After the last attempt the
  reaper pauses the chat `failed` (`:125-129`).
- **The parts fix** (`ASSISTANT_PARTS_FIX.md` P1-P4): every assistant part a turn writes carries `answers_seq` - the
  highest person `seq` the turn had read when it wrote the part; **a part answers person message `m` exactly when
  `answers_seq >= m.seq`**; person parts and parts written outside a turn have `null`. The reaper's `failed` pause
  writes a `paused {reason: failed}` part (`turn_id` null, `answers_seq` = the chat's highest person seq) and
  publishes the chat's signal. Lease loss still leaves a turn without a terminal part; only the newest turn of a chat
  can still be running.
- `GET /workspaces/{id}/assistant` → `AssistantResponse`; **`allowance.limit_usd` and `spent_usd` are JSON numbers**
  (`openapi.json` `AllowanceResponse`), unlike every other amount of money in the API.
- `POST …/messages` to a paused chat continues it in the message's transaction (`application/assistant/chats.py:178-179`).
- Destinations: `domain/assistant/destinations.py:36-68` (context) mirrored by `assistant/destinations.py:34-67`
  (navigate): ids are UUIDs, `tab` a closed choice, text ≤ 200 characters, `workspace_settings.tab` required. A navigate
  body is `{schema, destination, params, label ≤ 80}`; a card body `{schema, card, params}` with the variants of
  `assistant/destinations.py:129-145` (`stats.days` an **integer** 1-90; `machine_ids` / `job_ids` lists of ≤ 50).
- `PATCH /operators/{id}` on the assistant refuses **any** `name` in the body (`application/operators/use_cases.py:160-161`).
  The operator response carries `kind` and its keys (`routers/operators.py:80`, `:184`).
- `GET /workspaces/{id}/machines` takes `playbook_id` (UUID), filtered before the page (`routers/fleet.py:205-222`).
  `GET /jobs/{id}` exists (`routers/jobs.py:281`).
- `fake` is a platform route that answers offline with no tool calls and skips the allowance (`ASSISTANT1_SPEC.md` A27).

## Layout decision

The recommended layout is adopted, with two changes:

- **`/` is the chat page** (O-7): `/` is a new chat, `/assistant/[sessionId]` a chat, the chat list on the left
  (`18rem`), the conversation on the right. `/assistant` alone redirects to `/`.
- **The panel is a slot of `AppShell`, filled by the route layouts**, because the card renderers compose four features
  and a widget may not import another widget (`biome.json:168`). The panel shows on every signed-in page except `/`
  and `/assistant/*`. Parts, the stream and the panel's choices live outside the React tree (the QueryCache and a
  module store), so the `/explore` ↔ `(app)` remount loses nothing.

## Decisions

### Routes, layout, state

| # | Decision | Reason |
|---|---|---|
| **C1** | Routes: `routes.home()` = `/` (a new chat), `routes.assistantChat(id)` = `/assistant/[sessionId]`, `routes.playbooks(q?)` = `/playbooks?q=&tag=&page=` (C48). Pages: `app/(app)/page.tsx` and `app/(app)/assistant/[sessionId]/page.tsx` render `AssistantPage` from `widgets/assistant`; `app/(app)/assistant/page.tsx` redirects to `/`. Before PR 4 the chat page lives at `/assistant` (C50) | Composition only in `app/`; O-7 |
| **C2** | Sidebar: **Assistant** is the first item of the primary nav (`IconSparkle` added to `shared/ui/icon.tsx`), href `routes.home()`, active on `/` and `/assistant/*`; **Playbooks** → `routes.playbooks()`, active on `pathname === '/playbooks'`. The wordmark goes to `routes.home()` | The main way in is the first thing in the nav |
| **C3** | `AppShell` gains `panel?: ReactNode`; `ExploreShell` passes its own `panel` prop through. `app/(app)/layout.tsx` and `app/explore/layout.tsx` pass `<AssistantPanelHost />` from `widgets/assistant`. **The host is always mounted**; it renders `AssistantNavigator` always, and the panel UI only when the panel is open and the route is not `/` or `/assistant/*`. With the panel shown, the grid is `var(--sidebar-width) minmax(0,1fr) var(--assistant-panel-width)` (`--assistant-panel-width: 26rem`, a token in `tokens.css`); the panel is `sticky top-0 h-dvh` with its own scroll. Closed, a floating **Ask the assistant** button sits bottom-right of `main` | Widgets cannot import widgets; the navigator must run on every signed-in route, the chat page included |
| **C4** | `features/assistant/model/store.ts` - a module store read with `useSyncExternalStore` (the `current-workspace.ts` pattern): `panelOpen`, `panelChat: Record<workspaceId, sessionId>` persisted in `localStorage` `sh:assistant:<userId>`; and **in memory only**, per chat, `ownSeqs: Set<number>`, `createdHere: boolean`, `executedSeqs: Set<number>`. Parts live in the QueryCache under `queryKeys.assistantParts(sessionId)` as a `ChatParts` value (C29) | Survives `AppShell` remounts; a reload must not re-execute anything, so the execution memory dies with the tab |
| **C5** | The chat list and the panel follow the **current workspace**. Opening `/assistant/[id]` whose chat is in another workspace switches the current workspace to it (`useSwitchWorkspace`, C27) once the session loads; a chat of a workspace the person no longer belongs to is `404` | Chats are per workspace in the API; sidebar, list, panel and context then agree |
| **C6** | `/assistant/[id]` sets `panelChat[ws] = id`, so leaving the page keeps the same chat in the panel. The panel's **Open full page** goes to `/assistant/[id]` | "Sharing the same state" |

### The chat list

| # | Decision | Reason |
|---|---|---|
| **C7** | `GET /workspaces/{ws}/assistant/sessions?limit=30` (`queryKeys.assistantSessions(ws)`, an infinite query); **Load more** with `before` = the last item's `last_activity_at` **passed through `URLSearchParams`** (the `+00:00` offset otherwise arrives as a space). Refetched on focus, after a send, after a rename or delete, and when a turn settles (C21) | Newest activity first, as the API orders it |
| **C8** | A row: the title (one line, truncated, as text), the relative `last_activity_at`, a **Paused** badge for `paused`, **Ended** muted for `ended`. The active chat is highlighted. **New chat** heads the list | Like Claude's |
| **C9** | A row's menu: **Rename** - inline input, 1-200 after trim, Enter saves (`PATCH {title}`), Escape cancels, `404` removes the row; **Delete** - `ConfirmDialog` *Delete this chat? Its messages are removed. The record of what the assistant did stays in the activity and audit logs.* → `DELETE` (`204`) → removed from both caches; if it was open, the page goes to `/` and `panelChat[ws]` is cleared | Delete is immediate in the API; the copy says what survives (A13) |
| **C10** | The panel's header: the chat title, a picker of the same list (newest first, 30), **New chat**, **Open full page**, **Close** | One list, two places |

### The composer

| # | Decision | Reason |
|---|---|---|
| **C11** | A `Textarea` (`maxLength` 4000), **Enter** sends, **Shift+Enter** a new line; Send disabled while the trimmed text is empty or a send is in flight. The text is cleared **only on `201`/`202`**; on any error it stays | No message is lost to an error |
| **C12** | **New chat**: the first send is `POST …/workspaces/{ws}/assistant/sessions {text, context?}` → `201 Session` (its `state` is `active`); the store marks the chat `createdHere`, the list is refetched, the page `router.replace`s to `/assistant/[id]` (the panel just switches to it), and the chat is watched **without catch-up** (C29). **Continue**: `POST …/sessions/{id}/messages {text, context?}` → `202 {seq}`; `seq` joins `ownSeqs`, **the cached session's `state` is set to `active` and `pause_reason` to `null`** (the API continued a paused chat in that transaction), and an **optimistic** person part `{seq, role: person, kind: text, turn_id: null, answers_seq: null, body: {schema: 1, text, context}}` is merged (the server's copy, same `seq`, replaces it). An optimistic part never moves the cursor (C29) | A12; the seq is what C25 needs; the state keeps *Working…* from dropping before the turn's first part (C21) |
| **C13** | **Context** (C30) is shown above the textarea as a chip *This page: <destination label>* with × to leave it off **this** message; it reattaches on the next page change. The chat page sends no context | S5; the person sees what goes with the message |
| **C14** | Errors: `409 session_ended` → read-only (C15); `409 assistant_disabled` → refetch the assistant state (C33); `429 assistant_rate_limited` → *Too many messages - try again in N s*, Send disabled until `Retry-After` (`shared/lib/http/retry-after.ts`); `503 assistant_unavailable` → C33's unavailable state; `404 chat_not_found` → the chat's not-found state; **`422 invalid_context` → the same message is sent again once without context**, silently; anything else → the generic copy | Each answer has its own next step; a context the client built wrong must not cost the message |
| **C15** | **Stop** sits beside Send while the chat is *working* (C21): `POST …/stop` → `202`, the button reads *Stopping…* until the next terminal part or a session state other than `active`. A `paused` chat shows its sentence (C19) and *Your next message continues this chat* above the composer. An `ended` chat shows *This chat has ended* and **New chat** instead of the composer | A47: only a message releases Stop; no Resume button exists (A12) |

### Rendering parts

Every part is parsed by `parsePart(raw): ParsedPart` (zod, one schema per kind, `body.schema === 1`; a `card`'s
params are checked against its variants, ids as UUIDs; a missing `answers_seq` is read as `null`). A part that fails
its schema, or an unknown `kind`, renders one muted line *This part cannot be shown* and never throws. **Nothing
renders HTML**: no `dangerouslySetInnerHTML`, no Markdown, no autolinking anywhere in `features/assistant` or
`widgets/assistant`; every string from a part is a React text child.

| # | Decision | Reason |
|---|---|---|
| **C16** | `text` - `role: person`: the person's bubble, `whitespace-pre-wrap break-words`, with a muted *on <destination label>* when `body.context` is present. `role: assistant`: the answer, the same plain text, no bubble. `[link removed]` is shown as written; a surviving relative link is text, not a link | A44; owner: text as plain text, no URLs |
| **C17** | `handoff {to, task}` - one muted line *<Agent> is answering* (`supervisor` *Assistant*, `navigator` *Navigator*, `playbooks` *Playbooks*, `fleet` *Fleet*, `insights` *Insights*; unknown → the raw name); the `task` behind a disclosure, as text | The person sees who answers |
| **C18** | `tool {capability, input, outcome, code?}` - a quiet step line: a label per capability (*Looked at machines*, *Read a playbook*, … - one entry per name of the 23 in `CAPABILITIES`, unknown → the raw name); a refused call adds *refused* and the `code`. A disclosure shows the capability name, `JSON.stringify(input, null, 2)` cut at 2000 characters in a `<pre>`, and the outcome | S8 |
| **C19** | `paused {reason}` - a notice with the sentence of the C34 table, the admin action when the person manages the chat's workspace, and *Send a message to continue*. **A paused session with no `paused` part above its newest person message** (a wake-up released silently, `runner.py:87-92`) renders the same notice from `session.pause_reason` after the last part | A46; the next message continues (A12); a pause must be visible whether or not a part says so |
| **C20** | `stopped {}` - *Stopped.* `error {code}` - the sentence of the C35 table. `done {}` - renders nothing | A44 |
| **C21** | **Working** (`model/turns.ts`), over the parts received from the server and the cached session: `answers(p, m)` = `p.answers_seq !== null && p.answers_seq >= m.seq`. A person message `m` is **settled** when a terminal part (`done`, `paused`, `stopped`, `error`) answers it, **or** a `paused` part has a higher `seq` than `m` (its wake-up is released without parts, `runner.py:90-92`). **Running** = the highest-`seq` assistant part exists and is not terminal - only the newest turn can be running, so an older turn left without a terminal part by a lost worker is abandoned, and the reaper's `paused {failed}` part (`turn_id` null) ends it. The chat is **working** when `session.state === 'active'` **and** (its newest person message is unsettled **or** running). While working: a *Working…* line after the last part and **Stop**, and **the session is refetched every 30 s** (`refetchInterval` while working), as it is when a terminal part arrives and whenever the stream closes or errs; the assistant state (allowance, usable) is refetched when a turn settles. **Per part, not per chat** (history from before the parts fix, or a fix reverted): a terminal part whose `answers_seq` is `null` settles every person message with a lower `seq`, a numbered one settles by `answers_seq >= m.seq`; the indicator may then drop between a turn and the turn that answers a message sent during it, and *running* turns it back on with that turn's first part. Nothing else depends on the fallback: navigation does not execute without `answers_seq` (C25) | A part says exactly which message it answers (`ASSISTANT_PARTS_FIX.md` P2); a turn may stop with no terminal part (P4); a paused chat is never working (F-r2-1) |
| **C22** | `card {card, params}` - the renderer of C36 for that kind (PR 6; until then C51's interim line). `navigate {destination, params, label}` - C23-C26 | Cards compose four features; only a widget may |

### Navigation

| # | Decision | Reason |
|---|---|---|
| **C23** | `features/assistant/model/destinations.ts` holds **one table** mirroring `domain/assistant/destinations.py:36-68`: every destination, its params, each param `id` (UUID, `/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i`), `text` (1-200) or `choice` (closed set), required or not. `resolveDestination(body, chatWorkspaceId): Href \| null` refuses an unknown destination, an unknown or missing param, a non-string value, a malformed id or a choice outside its set, and builds the `Href` only through `routes.*` | The client validates too; a forged part can produce no path the app does not have |
| **C24** | The mapping: `playbooks` → `routes.playbooks({q, tag})` (`routes.home({q, tag})` until PR 4 moves the list); `playbook` → the tab's route (`steps` → `playbookSteps`, `script`, `versions`, `machines`, `activity`, `run`, `settings`; none → `playbook`); `version` → `playbookVersion`; `compare` → `playbookCompare(playbook_id, {base, head})`; `new_playbook` → `newPlaybook()`; `fleet` → `routes.fleet({q, selector, status, playbook})`, `status` kept only when `online`/`offline`/`revoked`; `machine` → `fleetMachine(id, {tab})`, `overview` as no tab; `requests` → `routes.requests({state: state === undefined \|\| state === 'pending' ? undefined : 'all'})`; `request` → `routes.request`; `workspace_settings` → `routes.workspace(chatWorkspaceId, {tab})`; `operator` → `routes.operator(chatWorkspaceId, operator_id)`; `account_settings` → `routes.settings()`. **The workspace id is always the chat's, never a param** | The destinations table of `ASSISTANT1_SPEC.md`; a tab the role cannot see falls back on the page as today |
| **C25** | **A navigate part executes** only when **all** hold: it was received over the stream (`via: 'stream'`); the chat's newest person part is **this tab's own** (its `seq` in `ownSeqs`, or the chat is `createdHere` and it is the chat's only person part); **the part answers it** - `part.answers_seq !== null && part.answers_seq >= newestPersonSeq`; its `seq` is not in `executedSeqs`; `resolveDestination` answers an `Href`; the chat's workspace is in the person's workspace list. Otherwise it is a **button** labelled `label` (as text) doing the same switch-and-push on click, or - when `resolveDestination` is `null` - the label as plain text with *cannot be opened*. A part with `answers_seq: null` (before the parts fix) is always a button | O-4: "in answer to the newest message" is exactly `answers_seq` (`ASSISTANT_PARTS_FIX.md` P2); without it the rule errs toward not moving |
| **C26** | **Executing**: add the `seq` to `executedSeqs` first; if the chat's workspace is not current, `useSwitchWorkspace()(chatWorkspaceId)`; set `panelChat[chatWorkspaceId]` to the chat and, when on `/` or `/assistant/*`, open the panel; then `router.push(href)` for the first execution among parts answering the same person message and `router.replace(href)` for later ones. One executor, `AssistantNavigator`, mounted by `AssistantPanelHost` on every signed-in route (C3). It watches the chat shown on the chat page, else `panelChat[current workspace]`, and **subscribes to that chat's stream controller while the chat is shown or working** - with the panel closed too | One place decides; a message sent from the panel still navigates after the panel closes |
| **C27** | `features/workspaces` exports `useSwitchWorkspace(): (id: string) => void` = `select(id)` + `invalidateQueries({queryKey: ['playbooks']})`; the switcher uses it and then pushes `routes.home()` as today | One definition of "switch" |

### The stream

| # | Decision | Reason |
|---|---|---|
| **C28** | `shared/lib/http/client.ts` gains `apiStream(req: ApiRequest): Promise<ReadableStream<Uint8Array>>`: the same auth and single refresh-and-retry on `401` as `performRequest`, `Accept: text/event-stream`, a **connect timeout** of 15 s that applies only until the response headers arrive, then only the caller's `signal`. `shared/lib/http/event-stream.ts` exports `parseEventStream(stream, onActivity?): AsyncIterable<{id: string \| null, event: string, data: string}>` - UTF-8 decoding across chunk boundaries, `\n`, `\r\n`, `\r` line ends, comments ignored, multi-line `data` joined with `\n`, dispatch on a blank line - and calls `onActivity()` on **every received chunk**, keepalives included | The existing timeout cuts a 5-minute body; `EventSource` cannot send the bearer; the watchdog needs activity |
| **C29** | `features/assistant/model/chat-stream.ts` - one controller per watched chat, reference-counted, closed 2 s after its last subscriber leaves. **`ChatParts.cursor` is the highest `seq` received from the server** (history or stream); an optimistic part never moves it. **Display** = catch up, then stream: `GET …/messages?after=<cursor>&limit=200` until a page has fewer than 200, merged `via: 'history'`; then `GET …/stream?after=<cursor>`, only `event: part` frames parsed, merged `via: 'stream'`. A **`createdHere`** chat skips the catch-up and streams from `after=0` (it has no history to miss). **Merge** keeps one part per `seq` (a server part replaces an optimistic one) in `seq` order. **Server close** (5 minutes, a clean end of body) → reconnect at once with `after=<cursor>`; those parts still count as live. **Network error**, or **no byte for 45 s** (three keepalives missed) → abort, then a fresh **Display** - catch-up first, so what arrived during the outage is history - after 1, 2, 5, 10, then every 30 s, reset on success. **`404`** → the chat's not-found state, no reconnect; **`403`** → the not-a-member state, no reconnect. **Tab hidden for 60 s** → close; visible again → a fresh Display. An `ended` chat is read with `GET` only | The contract's cursor is "the last part seen" (FRONTEND_INTEGRATION:1046); a watched chat keeps one stream (idle streams hold no database connection) because a queued message starts a turn the client cannot predict |

### Context with each message

| # | Decision | Reason |
|---|---|---|
| **C30** | `contextOf(pathname, search): ChatContext \| null` maps the page: `/playbooks` → `playbooks {q?, tag?}`; `/playbooks/new` → `new_playbook`; `/playbooks/[id]` and `/edit` → `playbook {playbook_id}`; `/playbooks/[id]/<tab>` → `playbook {playbook_id, tab}`; `/playbooks/[id]/versions/[v]` → `version`; `/playbooks/[id]/compare?base&head` → `compare` (both present) else `playbook {tab: versions}`; `/fleet` → `fleet {q?, selector?, status?, playbook_id?}`; `/fleet/[id]?tab` → `machine {machine_id, tab?}`; `/requests` → `requests {state?}` (`all` with `?state=all`); `/requests/[id]` → `request`; `/workspaces/[id]?tab` → `workspace_settings {tab}` (the page's default when absent); `/workspaces/[id]/operators/[o]` → `operator`; `/settings` → `account_settings`; anything else (`/`, `/assistant*`, `/explore*`, `/invite`) → `null`. **Validated by the C23 table before it is sent**: a failing param (non-UUID id, text over 200, a tab outside its set) is dropped, a failing required one drops the whole context | S5; `422 invalid_context` would refuse the whole message |
| **C31** | Context is sent as it is; a page of another workspace still sends its ids. They reach the model as untrusted text and every capability is scoped to the chat's workspace, so they read nothing | No client-side workspace guessing |

### Allowance and the assistant's state

| # | Decision | Reason |
|---|---|---|
| **C32** | `GET /workspaces/{ws}/assistant` → `queryKeys.assistant(ws)`, stale after 30 s, refetched on focus and when a turn settles. Shown under the composer: `source: platform` with an `allowance` → *Free today: $0.12 left of $0.50 · renews at 00:00 UTC*; `source: workspace` → *Runs on this workspace's model <model>*; `allowance: null` on the platform → nothing. **`allowanceLeft`** works in integer micro-dollars: `left = max(0, round(limit × 1e6) − round(spent × 1e6))`; `left ≥ 10 000` → **floored** to whole cents (`floor(left / 10 000)`) and printed `$D.CC`; `0 < left < 10 000` → the exact sub-cent amount through `usd()` (moved to `shared/lib/format/usd.ts`, `ai` re-imports it); `0` → `$0.00` | O-3. The API sends numbers; rounding to the nearest cent shows more than is left |
| **C33** | Before any composer renders: `enabled: false` → *The assistant is switched off in this workspace* - for a manager **Turn it on** (`PUT …/assistant {enabled: true}`); existing chats stay readable (they are `ended`). `enabled` and `usable: false` → no composer and one reason: `source: none` → *No model can answer here*; `source: platform` with `spent ≥ limit` → *Today's free allowance is used up. It renews at 00:00 UTC*; `source: workspace` → *This workspace's model for the assistant cannot answer right now*; each with, for a manager, a link to the AI tab (`routes.workspace(ws, {tab: 'ai'})`). `503 assistant_unavailable` from a send → *The assistant is not available on this server*, no composer for the session | "Do not render controls that cannot work" |
| **C34** | **Pause sentences** (`model/pause-copy.ts`, one exhaustive table, both locales): `session_cap` *This chat used its allotment.*; `ai_allowance_spent` *Today's free allowance is used up; it renews at 00:00 UTC.*; `ai_budget_exceeded` *This workspace's AI budget is spent.*; `ai_insufficient_funds` *The AI provider account of this workspace is out of credit.*; `ai_cost_unknown` *This workspace's model has no price, so its budget cannot count it.*; `ai_invalid_key` *The AI provider refused this workspace's key.*; `ai_unassigned` *No model is set for the assistant here.*; `ai_provider_disabled` *The AI provider for the assistant is switched off.*; `ai_providers_disabled` *This server cannot use a workspace's own AI keys.*; `workspace_frozen` *Operators are frozen in this workspace.*; `operator_paused` *The assistant is paused in this workspace.*; `ai_rate_limited` *The AI provider is limiting requests.*; `ai_provider_down` *The AI provider is not answering.*; `ai_allowance_unavailable` *The free allowance cannot be checked right now.*; `tool_calls` *This answer reached 40 steps.*; `hops` *This answer passed between specialists 4 times.*; `failed` *This answer failed three times.* Unknown → *The assistant paused (<code>).* The manager's action: the `ai_*` budget, key, cost, assignment and provider codes → the AI tab; `workspace_frozen` → the Operators tab; `operator_paused` → the assistant's operator page. The same table serves a `paused` part and `session.pause_reason` (C19) | A46's list plus A39's bounds and the reaper's `failed` |
| **C35** | **Error sentences**: `assistant_unavailable` *The assistant is not available on this server.*; `invalid_route` *The assistant could not reach a model.*; `tools_unavailable` *The assistant could not reach its tools.*; `session_ended` *This chat has ended.*; `operator_kind`, `session_required` *This chat is no longer allowed to act - you may have left the workspace, or the chat was stopped.*; `failed` *This answer failed.* Unknown → *The answer ended with an error (<code>).* | A44's list |

### Cards (S6, S7, S3) - PR 6

Every card is fetched with the person's own JWT through existing endpoints; it carries ids, never data. A fetch
answering `403` or `404` shows *Not available to you* (or *No longer exists*) and nothing else. The renderers are
`widgets/assistant/cards.tsx`, a registry `{[kind]: (params, chat) => ReactNode}` passed to the conversation;
`features/assistant` validates params and hands the renderer a typed value.

| # | Card | Renders | Through |
|---|---|---|---|
| **C36a** | `machines {machine_ids}` | up to 10 machines (name linked to `/fleet/[id]`, `OnlineDot`, `LabelChips`), *and N more* | fleet exports `useMachinesByIds(workspaceId, ids)`: the workspace's list read 200 a page until every id is found or the list ends (the U12 rule, moved from change-requests, which then uses it); an id not found reads *no longer enrolled* |
| | `machines {selector}` | the count and the first 10, **See all on Fleet** → `routes.fleet({selector})` | `GET /workspaces/{ws}/machines?selector=&limit=10` |
| **C36b** | `playbook {playbook_id}` | title (linked), current version number, targets, tags | `GET /playbooks/{id}` |
| **C36c** | `version {version_id}` | *<title> v<N>*, step count, created, revoked badge; linked to `playbookVersion` | `GET /versions/{id}`, then its playbook's title |
| **C36d** | `diff {base_version_id, head_version_id}` | `VersionChanges(diffParts(base, head))`; when the larger side has more than 30 steps, the added / removed / changed counts and **Open compare** | two `GET /versions/{id}` |
| | `diff {change_request_id}` | the request's change list as on its page; over 30 steps, the counts and **Open request** | `GET /change-requests/{id}` |
| **C36e** | `stats {playbook_id, days?}` | the playbook's fetch and run tiles for `days` (default 30), as the overview draws them | playbooks exports `PlaybookStatsCard` over the existing stats query |
| **C36f** | `jobs {machine_id}` · `{playbook_id}` · `{change_request_id}` · `{job_ids}` | `JobList` with `limit` 5 for a machine or playbook (its own 3 s polling while live); a request's `jobs`; for `job_ids` the first 10 through `GET /jobs/{id}` (a new `JobSource` `{jobIds}`) | jobs and change-requests |
| **C36g** | `change_request {change_request_id}` | **S3**: title, kind badge, state badge, *Asked by <username>*; the **rationale** as plain text labelled *Written by the agent*; *Passed the checks when proposed* (an open request exists only after the gate passed); where it runs (*Publish only* or *N machines*). **With 30 proposed or base steps or fewer**: the diff as on the request page and, below it, **only when `canDecide(manages, detail)`**, **Approve** / **Approve and create** and **Reject** with the request page's confirmation copy (*publishes the next version with you as its publisher …*) and its U14 error handling. **Over 30**: the added / removed / changed counts and **Open request**, and **no Approve or Reject** - the decision is made on the request page, under the full diff. Otherwise the state's line (*Waiting for an admin*, *Approved - version N*, …) and **Open request** | change-requests exports `ChangeRequestCard({id})`, built from the request page's own `Rationale`, `Changes`, `Decision`, `useDecision` - one implementation of the decision |

**C37** - `ChangeRequestCard` refetches on window focus and whenever its chat merges a new part; it does not poll on
its own (the request page keeps U16's polling). An approval answer replaces the card's data at once.

### Operators and AI for personal workspaces; the assistant operator

| # | Decision | Reason |
|---|---|---|
| **C38** | `workspaceTabs(role, kind)`: an organisation as today; a **personal** workspace (its owner manages) → `operators, ai`, default `operators`. `WorkspaceSettings` renders `Loaded` for both kinds; for a personal one the header reads *Personal* with no member count, and the default tab is per kind. **`useWorkspaceAdmin(id, canManage, isOrganization)`**: `members` enabled only for an organisation, `invitations` only for a managing organisation member - a personal workspace's page makes neither request. The switcher shows the settings link for a personal workspace too | O-2; nothing in the API refuses a personal workspace |
| **C39** | **Requests** for every workspace: the sidebar item and `PendingRequestsBadge` for both kinds; `RequestList` drops its personal notice | The assistant opens requests in a personal workspace and its owner decides them |
| **C40** | `Operator` gains `kind: 'external' \| 'assistant'`; `OperatorEvent` gains `session_id: string \| null`. On the Operators tab the live assistant is **first**, with a *Built in* badge and *Works in chats* in place of a key's last use; a revoked assistant is listed among the revoked. When `GET …/assistant` says `enabled: false`, a row *The assistant is off* with **Turn on** heads the list | A3 |
| **C41** | The assistant's operator page: the name is a heading only (no name field); **`patchRequest(form, kind)` omits `name` when `kind === 'assistant'`**; **Keys** is not rendered (A5); **Revoke** becomes **Turn off the assistant**, confirmed with *Every chat in this workspace ends and nobody can use the assistant here until an admin turns it on again. Turning it on creates a new assistant with the default bounds* → `PUT …/assistant {enabled: false}`, then back to the Operators tab; a line under Limits says *Calls per minute and open change requests count per person*. The audit marks an event with a `session_id` *in a chat* (the chat itself is never linked) | A3, A5, A50, A52 |
| **C42** | `features/assistant` exports `useAssistantState(ws)` and `useAssistantSwitch(ws)` (the `PUT`, invalidating `queryKeys.assistant(ws)` and `queryKeys.operators(ws)`); the Operators tab imports them through the index | One owner of the assistant's state |
| **C43** | The AI tab's *Which model does what* gains **Assistant** (`agent`): `CONFIGURABLE_PURPOSES` adds `agent` with that label. Its "back to the platform" line reads *Platform's model, within each person's free daily allowance* when `GET …/assistant` says `source: platform` | The pause sentences point here; a workspace wanting its own key for the assistant needs the control |

### `?playbook=` on Fleet (A45)

| # | Decision | Reason |
|---|---|---|
| **C44** | `FleetFilter`, `FleetQuery` and `routes.fleet` gain `playbook` (URL `?playbook=<uuid>`); `parseFleetFilter` keeps it only when it is a UUID; `fleetQuery` carries it through every other change (resetting the page as any filter does); `FleetParams.playbook_id` and `apiPaths.workspaceMachines` send it as `playbook_id` | A malformed id would be a `422` for the whole list |
| **C45** | With the filter, a chip above the list *Playbook: <title>* (from `GET /playbooks/{id}`; *a playbook* while loading; *a playbook you cannot open* on 403/404) with × to clear; the empty state reads *No machine fetched or applied this playbook in the last 30 days* instead of the enrolment hint | The empty state must not tell an enrolled fleet to enrol |

### `/` opens the assistant (O-7) - PR 4

| # | Decision | Reason |
|---|---|---|
| **C46** | `app/(app)/page.tsx` renders `AssistantPage` with no chat (title *Assistant*), after C49's redirect check. New `app/(app)/playbooks/page.tsx` renders the list exactly as `/` does today (its metadata, `Suspense`, `PlaybookListSkeleton`). `app/(app)/assistant/page.tsx` becomes `redirect(routes.home())` | O-7; `/playbooks` is free (Facts) |
| **C47** | `routes.home(): Href` = `/`, with **no parameters**; new `routes.playbooks(q?: {page?, q?, tag?}): Href` = `withQuery('/playbooks', …)` with the same `pageParam` rule. Removing `home`'s parameters makes every list call that passes a filter a type error | The compiler finds the call sites that carry a filter |
| **C48** | Every **list** call site moves to `routes.playbooks(...)`: `app-shell.tsx:101` (and its active check `:89` → `pathname === '/playbooks'`), `playbook-nav-list.tsx:65`, `playbook-breadcrumb.tsx:26`, `playbook-list.tsx:56`, `:68`, `:94`, `tag-list.tsx:20`, `use-playbook-list.ts:41`, `playbook-filters.tsx:39`, `:74`, `:97`, `use-playbook-settings.ts:91`. Every **home / landing** call site keeps `routes.home()` and now lands on the assistant: the wordmark, the auth layout, both not-found pages, `error.tsx`, the invitation page, the switcher (switching workspace opens that workspace's assistant), `workspace-settings.tsx` (leaving, removed, not a member), the *go home* links of the playbook pages, and **every sign-in landing** (`next ?? routes.home()` in the login, code, MFA, OAuth and sign-up flows). **e2e**: `e2e/playbooks.spec.ts:45` (after clicking **Playbooks**) and `:131` (after deleting a playbook) become `waitForURL('/playbooks')`; `e2e/fixtures/account.ts:21` (`waitForURL('/')` after sign-up) stays and now lands on the assistant. `CLAUDE.md`'s routes table gains `/` (assistant), `/assistant/[sessionId]`, `/playbooks?q=&tag=&page=` | One meaning per helper; post-login is chat-first |
| **C49** | **Old bookmarks**: `legacyPlaybookList(search: URLSearchParams): Href \| null` in `shared/config/routes.ts` answers `routes.playbooks({q, tag, page})` when `/` carries any of `q`, `tag`, `page`, else `null`; `app/(app)/page.tsx` (a Server Component) calls it on its `searchParams` and `redirect()`s (307, so the move stays reversible). A bare `/` bookmark now opens the assistant, which is O-7's intent | Filtered list links in bookmarks and old emails keep their filter |
| **C50** | **When it ships**: PR 4, after PR 3. PR 3 builds the chat page at `/assistant` and `/assistant/[sessionId]` with `routes.assistant()`; PR 4 moves the new-chat page to `/`, removes `routes.assistant()` (callers → `routes.home()`), moves the list and switches the C24 `playbooks` mapping to `routes.playbooks`. Until PR 4 the sidebar's Assistant item points at `/assistant` | `/` must never open a chat page that does not exist |

### Interim rendering in PR 3 (before the cards of PR 6)

**C51** - In PR 3 a `card` part renders from its validated params alone, with no fetch, and every link goes to a
route that exists:

| Card | PR 3 renders |
|---|---|
| `machines {machine_ids}` - one id | **Open machine** → `fleetMachine(id)` |
| `machines {machine_ids}` - several | the text *N machines* |
| `machines {selector}` | the selector as code and **See them on Fleet** → `routes.fleet({selector})` |
| `playbook {playbook_id}` | **Open playbook** → `routes.playbook(id)` |
| `version {version_id}` | the text *A version of a playbook* (its route needs the playbook id, which PR 3 does not fetch) |
| `diff {base_version_id, head_version_id}` | the text *A comparison of two versions* (same reason) |
| `diff {change_request_id}` | **Open request** → `routes.request(id)` |
| `stats {playbook_id, days?}` | **Open playbook** → `routes.playbook(id)` |
| `jobs {machine_id}` | **Open the machine's jobs** → `fleetMachine(id, {tab: 'jobs'})` |
| `jobs {playbook_id}` | **Open the playbook's activity** → `routes.playbookActivity(id)` (it lists the playbook's jobs) |
| `jobs {change_request_id}` | **Open request** → `routes.request(id)` |
| `jobs {job_ids}` | the text *N jobs* (no single-job route exists) |
| `change_request {change_request_id}` | **Open request** → `routes.request(id)` |

`/requests/[id]` works in a personal workspace because PR 1 (C39) ships first. A `navigate` part in PRs 3 and 4
renders as C25's **button** (C23, C24 ship in PR 3); live execution arrives with PR 5.

## Function signatures

Types are transcribed from `openapi.json`; names are binding, placement follows *Layout in code*.

```ts
type ChatState = 'active' | 'paused' | 'ended'
type Session = { id: string; workspace_id: string; title: string; state: ChatState; pause_reason: string | null;
  spent_usd: string; created_at: string; last_activity_at: string }
type RawPart = { seq: number; turn_id: string | null; role: 'person' | 'assistant'; agent: string | null;
  kind: string; body: Record<string, unknown>; created_at: string; answers_seq?: number | null }
type AssistantState = { enabled: boolean; operator_id: string | null; usable: boolean;
  source: 'workspace' | 'platform' | 'none'; model: string | null;
  allowance: { limit_usd: number; spent_usd: number } | null }
type ChatContext = { destination: Destination; params: Record<string, string> }

getAssistant(ws: string): Promise<AssistantState>
putAssistant(ws: string, enabled: boolean): Promise<AssistantState>
getSessions(ws: string, before: string | undefined): Promise<{ items: Session[] }>
postSession(ws: string, text: string, context: ChatContext | null): Promise<Session>
getSession(id: string): Promise<Session>
renameSession(id: string, title: string): Promise<Session>
deleteSession(id: string): Promise<void>
postMessage(id: string, text: string, context: ChatContext | null): Promise<{ seq: number }>
stopSession(id: string): Promise<void>
getParts(id: string, after: number): Promise<{ items: RawPart[] }>
openStream(id: string, after: number, signal: AbortSignal): Promise<ReadableStream<Uint8Array>>

apiStream(req: ApiRequest): Promise<ReadableStream<Uint8Array>>
parseEventStream(stream: ReadableStream<Uint8Array>, onActivity?: () => void):
  AsyncIterable<{ id: string | null; event: string; data: string }>

parsePart(raw: RawPart): ParsedPart
type Via = 'history' | 'stream'
type HeldPart = ParsedPart & { via: Via; optimistic: boolean; answersSeq: number | null }
type ChatParts = { parts: HeldPart[]; cursor: number }
mergeParts(current: ChatParts, incoming: readonly RawPart[], via: Via): ChatParts
mergeOptimistic(current: ChatParts, seq: number, text: string, context: ChatContext | null): ChatParts
answers(part: HeldPart, personSeq: number): boolean
settled(parts: ChatParts, personSeq: number): boolean
running(parts: ChatParts): boolean
working(parts: ChatParts, session: Session): boolean
silentPause(parts: ChatParts, session: Session): string | null
type OwnMarks = { ownSeqs: ReadonlySet<number>; createdHere: boolean }
shouldExecute(part: HeldPart, chat: ChatParts, own: OwnMarks, executed: ReadonlySet<number>): boolean
resolveDestination(body: { destination: unknown; params: unknown }, chatWorkspaceId: string): Href | null
contextOf(pathname: string, search: URLSearchParams): ChatContext | null
allowanceLeft(allowance: { limit_usd: number; spent_usd: number }): string
pauseCopyKey(reason: string): { key: string; action: 'ai' | 'operators' | 'operator' | null }
errorCopyKeyFor(code: string): string

useChat(sessionId: string | null): { session: Session | undefined; parts: ChatParts | undefined; working: boolean;
  send(text: string, context: ChatContext | null): void; stop(): void; sending: boolean; sendError: ApiError | null }
useAssistantState(ws: string | null): UseQueryResult<AssistantState, ApiError>
useAssistantSwitch(ws: string): UseMutationResult<AssistantState, ApiError, boolean>
useSwitchWorkspace(): (id: string) => void
useWorkspaceAdmin(id: string, canManage: boolean, isOrganization: boolean): WorkspaceAdmin
workspaceTabs(role: WorkspaceRole, kind: WorkspaceKind): WorkspaceTab[]
patchRequest(form: OperatorForm, kind: Operator['kind']): OperatorSettings
useMachinesByIds(ws: string | undefined, ids: readonly string[]): UseQueryResult<Map<string, MachineSummary>>

routes.home(): Href
routes.playbooks(q?: { page?: number; q?: string | undefined; tag?: string | undefined }): Href
routes.assistantChat(id: string): Href
legacyPlaybookList(search: URLSearchParams): Href | null

AppShell(props: { children: ReactNode; panel?: ReactNode }): ReactNode
AssistantPage(props: { sessionId: string | null }): ReactNode
AssistantPanelHost(): ReactNode
ChangeRequestCard(props: { id: string }): ReactNode
PlaybookStatsCard(props: { playbookId: string; days: number }): ReactNode
```

`silentPause` answers the session's `pause_reason` when the session is `paused` and no `paused` part has a `seq` above
the newest person message, else `null` (C19).

New `apiPaths`: `workspaceAssistant(ws)`, `assistantSessions(ws, {limit, before?})`, `assistantSession(id)`,
`assistantMessages(id, {after, limit})`, `assistantStream(id, after)`, `assistantStop(id)`; `job` reused. New
`queryKeys`: `assistant(ws)`, `assistantSessions(ws)`, `assistantSession(id)`, `assistantParts(id)`, `job(id)`.

## Return shapes and error contract (per call)

| Call | Success | Errors and what the UI does |
|---|---|---|
| `getAssistant` | `AssistantState` | `403` → the not-a-member state; else a retry button |
| `putAssistant` | `AssistantState` | `403` → hidden for non-managers, so only a race: refetch and show the generic copy |
| `getSessions` | `{items}` | `403` → not a member |
| `postSession` | `201 Session` | C14 (`409 assistant_disabled`, `429`, `503`, `422 invalid_context` retried once without context) |
| `postMessage` | `202 {seq}` | C14 (`409 session_ended`, `404`, `429`, `503`, `422 invalid_context`) |
| `getSession`, `renameSession`, `deleteSession`, `stopSession`, `getParts` | as typed | `404 chat_not_found` → *This chat no longer exists* + New chat, removed from the list |
| `openStream` | a body | `404` → not-found, no reconnect; `403` → not-a-member, no reconnect; network or 45 s silence → C29; `401` → one refresh and retry inside `apiStream`, a second `401` ends the session as everywhere |
| A part | `ParsedPart` | invalid → `{kind: 'unknown'}`, one muted line; no `answers_seq` → `null` |

## Edge cases

- **The same part twice** (catch-up and stream overlapping, a reconnect, the optimistic person part): one per `seq`
  (C29, C12).
- **An optimistic part ahead of unseen assistant parts**: the cursor stays at the last server part, so a reconnect
  asks for them (C29).
- **A turn that writes no `text`**: working ends on its terminal part (C21).
- **A second message while a turn runs**: the first turn's terminal part has `answers_seq` below it, so the chat stays
  working until a part answering it ends a turn; that turn's navigate answers it, the first turn's does not (C21, C25).
- **A worker lost mid-turn**: the turn stops without a terminal part; its retry is a new turn whose parts are newer,
  so the old one is no longer running; after the last attempt the reaper's `paused {failed}` part ends it (C21).
- **A wake-up released without parts** (paused with no newer message): a `paused` part above the message settles it;
  the session is `paused`, so the chat is not working, and C19 shows the pause from `pause_reason` if no part does.
- **A send to a paused chat**: the cached session becomes `active` on `202`, so *Working…* shows at once (C12).
- **A turn that ends between 30 s polls without any part reaching this tab**: the next session refetch (state not
  `active`) ends *Working…* (C21).
- **Before the parts fix is deployed** (PRs 3-4 against 5d alone): every navigate is a button; the indicator may drop
  between a turn and the next (C21).
- **Two tabs on one chat**: both stream; only the tab whose message is the newest executes `navigate` (C25).
- **A reload, a re-opened panel, a network outage**: what arrived meanwhile comes through catch-up as history, so
  navigates are buttons (C25, C29); only the 5-minute server close resumes straight on the stream.
- **A new chat's first turn**: streamed from `after=0` without catch-up, so its navigate is live (C29).
- **A silent network drop**: 45 s without a byte aborts and redisplays (C29).
- **`navigate` to a workspace the person left**: the part is a button and nothing switches (C25).
- **`navigate` whose tab the role cannot see**: the page falls back to its default tab, as today.
- **`navigate` from the chat page**: the panel opens on the chat before the push (C26).
- **A message sent from the panel, then the panel closed**: the navigator stays subscribed while the chat is working,
  so the answer's navigate still executes (C26).
- **Several navigates answering one message**: push, then replace (C26).
- **StrictMode double effects / the `/explore` ↔ `(app)` remount**: the controller lingers 2 s; `executedSeqs` is
  written before navigating (C26, C29).
- **The access token expires during a stream**: read only at connect; a reconnect refreshes (C28).
- **`before` with a `+00:00` offset**: encoded through `URLSearchParams` (C7). Two chats with the same
  `last_activity_at` on a page boundary may lose one (*Backend notes*).
- **A chat ended while open**: the next send is `409 session_ended`; the composer is replaced (C15).
- **The assistant switched off while shown**: the state refetches on focus and when a turn settles (C32).
- **Allowance spent mid-chat**: the turn pauses `ai_allowance_spent`; `usable` goes false and C33's sentence replaces
  the composer until the next UTC day.
- **Allowance `spent > limit`**: `$0.00`, never negative; **$0.129 left** shows *$0.12* (C32).
- **A hand-typed URL with a bad id**: the param or the context is dropped (C30); an `invalid_context` still slipping
  through is retried once without context (C14).
- **A card's thing deleted or not the person's to see**: one line, no data (C36).
- **A change request over 30 steps**: counts and Open request, no decision buttons (C36g).
- **A change request decided elsewhere**: `409 change_request_decided`, as on the request page (U14).
- **A bookmark `/?tag=web`**: redirected to `/playbooks?tag=web` (C49). **A bookmark `/`**: the assistant (O-7).
- **Rename to whitespace**: the trimmed title is empty, Save disabled.

## Security

- **No HTML, no Markdown, no autolinking** of any part content, card title, rationale, tool input, handoff task or
  navigate label: React text children only; no `dangerouslySetInnerHTML` in `features/assistant` and
  `widgets/assistant` (CP5).
- **No URL from the assistant is ever followed**: `navigate` carries a destination resolved through the C23 table to
  `routes.*`, every id UUID-checked, every choice in its set; the workspace id comes from the chat, never a param.
  Card params are validated the same way before any link or fetch (C51, C36). `text` parts are text even when a
  relative product link survived the process's filter.
- **A navigate moves the browser only when it provably answers this tab's newest message** (`answers_seq`, C25);
  without that field it never moves.
- **References, not data**: cards fetch through the person's own endpoints with the person's role.
- **Approve and Reject render only under the full diff, only where the API would accept them** (a manager, `pending`,
  30 steps or fewer), through the same confirmation that names the person as publisher; over 30 steps the card offers
  only **Open request** (S3, C36g). No code path approves without the person's click.
- **The page context** is built from the URL and validated; it reaches the model as untrusted text (C30, C31).
- **The assistant key** never reaches the browser; no new secret appears in any cache.

## Contract changes

All frontend-internal; the backend contract is consumed as published (and, from PR 5, with `answers_seq`).

- `CONTRACT_CHANGE: the playbook list moves from / to /playbooks; routes.home() loses its parameters; routes.playbooks()
  is new.` Compatibility: every list call site and the two e2e waits move in the same PR (C48, the compiler flags those
  with filters); `/?q=&tag=&page=` redirects (C49). Rollback: revert PR 4 - `/` is the list again; a `/playbooks?…`
  bookmark made in between would then 404, which is acceptable with no production yet.
- `CONTRACT_CHANGE: AppShell and ExploreShell gain panel?: ReactNode.` Optional; existing callers render as before.
  Rollback: revert PR 5.
- `CONTRACT_CHANGE: workspaceTabs(role) → workspaceTabs(role, kind); useWorkspaceAdmin gains isOrganization.` The one
  caller of each and `workspace-tabs.test.ts` change in PR 1. Rollback: revert PR 1.
- `CONTRACT_CHANGE: FleetFilter, FleetQuery, FleetParams gain playbook / playbook_id.` Optional fields. Rollback: revert
  PR 2; old `?playbook=` links are ignored.
- `CONTRACT_CHANGE: Operator gains kind, OperatorEvent gains session_id; patchRequest(form) → patchRequest(form, kind).`
  The API already sends both fields; both callers change in PR 1. Rollback: revert PR 1 (the assistant's Save is then
  `422` again).
- `CONTRACT_CHANGE: CONFIGURABLE_PURPOSES gains 'agent'.` The API accepts `agent` assignments (4b). Rollback: revert;
  an existing assignment keeps working, it is only not shown.
- `CONTRACT_CHANGE: shared/lib/http gains apiStream and parseEventStream.` Additive. Rollback: revert PR 3.
- `CONTRACT_CHANGE: usd() moves to shared/lib/format/usd.ts.` `features/ai` re-imports it. Rollback: with PR 3.
- `CONTRACT_CHANGE: useMachineNames' page-by-page lookup moves to fleet as useMachinesByIds.` Rollback: with PR 6.
- `CONTRACT_CHANGE: browser storage key sh:assistant:<userId>.` New. Rollback: harmless if left behind.

## Shippable PRs, in order

Each passes `pnpm lint && pnpm typecheck && pnpm test` and is useful alone; nothing in one needs code from a later one.

1. **`feature/assistant-operators`** (needs monolith 5a) - C38-C43, C27: Operators and AI for personal workspaces
   (without the members and invitations requests), Requests for every workspace, `Operator.kind`, the assistant first
   with *Turn on*, its page without name field, keys or Revoke, `session_id` in the audit, `agent` on the AI tab,
   `useSwitchWorkspace`. `features/assistant` starts here with only `getAssistant`, `putAssistant`,
   `useAssistantState`, `useAssistantSwitch`.
2. **`feature/fleet-playbook-filter`** (needs 5a's A45) - C44, C45.
3. **`feature/assistant-chat`** (needs 5b-5d) - the chat page at `/assistant` and `/assistant/[sessionId]`: C1 (with
   `routes.assistant()`), C2 (pointing at `/assistant`), C4, C5, C7-C9, C11, C12, C14-C21, C23, C24 (navigate parts are
   working buttons), C28, C29, C32-C35, C51 (interim cards); `apiStream`, `parseEventStream`; `usd()` moved. Reads
   `answers_seq` when present and works without it (C21's fallback). The e2e test.
4. **`feature/assistant-home`** - C46-C50: `/` opens the assistant, the list at `/playbooks`, every call site, the two
   e2e waits, `legacyPlaybookList`, `CLAUDE.md`'s routes table. After PR 3 so `/` never opens a page that is not there.
5. **`feature/assistant-panel`** (needs the monolith parts fix, `ASSISTANT_PARTS_FIX.md`) - C3, C6, C10, C13, C25,
   C26, C30, C31: the panel host on every signed-in route, the context, the live navigation executor.
6. **`feature/assistant-cards`** - C22's cards, C36, C37: the registry in `widgets/assistant`, `ChangeRequestCard`,
   `PlaybookStatsCard`, `useMachinesByIds`, `JobSource {jobIds}`; C51's interim lines are replaced.

`CLAUDE.md` (routes table, a branch paragraph per PR) and `docs/planning/TESTS.md` are updated in each PR.

## Layout in code

- `features/assistant/` - `api/assistant.ts`; `model/` (`store.ts`; `chat-parts.ts` - `parsePart`, `mergeParts`,
  `mergeOptimistic`; `turns.ts` - `answers`, `settled`, `running`, `working`, `silentPause`; `chat-stream.ts`;
  `use-chat.ts`; `destinations.ts` - the table, `resolveDestination`; `context.ts` - `contextOf`; `navigation.ts` -
  `shouldExecute`; `cards.ts` - card params and C51's interim mapping; `pause-copy.ts`; `allowance.ts`;
  `use-assistant.ts`); `ui/` (`chat-list.tsx`, `conversation.tsx`, `part-view.tsx`, `composer.tsx`,
  `assistant-status.tsx`, `navigator.tsx`). `index.ts` exports `ChatList`, `Conversation`, `Composer`,
  `AssistantStatus`, `AssistantNavigator`, `useChat`, `useAssistantState`, `useAssistantSwitch`, `useAssistantPanel`,
  `type CardRenderers`, `type CardKind`.
- `widgets/assistant/` - `assistant-page.tsx`, `assistant-panel-host.tsx`, `cards.tsx` (imports playbooks, fleet, jobs,
  change-requests through their indexes).
- `widgets/app-shell` - the `panel` slot, the Assistant nav item, the floating button, Requests for every workspace.
- `shared/lib/http/client.ts` (`apiStream`), `shared/lib/http/event-stream.ts`, `shared/lib/format/usd.ts`,
  `shared/config/routes.ts` (`home`, `playbooks`, `assistantChat`, `legacyPlaybookList`), `shared/config/api-paths.ts`,
  `shared/lib/query/query-keys.ts`, `shared/ui/icon.tsx`, `shared/styles/tokens.css`.
- `app/(app)/page.tsx`, `app/(app)/playbooks/page.tsx`, `app/(app)/assistant/page.tsx`,
  `app/(app)/assistant/[sessionId]/page.tsx`, `app/(app)/layout.tsx`, `app/explore/layout.tsx`.
- i18n: `assistant.*` in `en.json` and `ru.json`, every C17/C18/C34/C35/C51 entry in both.

## Critical paths

| # | Path | Decision | What breaks silently | Test |
|---|---|---|---|---|
| CP1 | Navigation fires only live, once, in answer to the sender's newest message | C25, C26, C29 (O-4) | a reload, a re-opened panel, a second tab, an older turn or a StrictMode double effect moves the browser | `shouldExecute`: history part → false; stream part with `answers_seq` ≥ the own newest message → true; **stream part with `answers_seq` below the own newest message (a turn that had not read it) → false**; **`answers_seq: null` → false**; a newer person part not own → false; seq already executed → false; `createdHere` with the first turn streamed from `after=0` → true |
| CP2 | No part lost, doubled or frozen across reconnects | C12, C28, C29 | a split frame drops a part; a reconnect skips or repeats one; a dead socket hangs *Working…* | `parseEventStream` on a frame split mid-UTF-8 and mid-line, CRLF, a keepalive, two-line `data`; `mergeParts` of overlapping history + stream + an optimistic part yields each `seq` once, in order; an optimistic part `seq` 5 merged while 3-4 are unseen leaves `cursor` at 2 and the reconnect asks `after=2`; after a server close the controller reconnects with `after` = cursor and not on `404`; 45 s without a byte aborts and redisplays (fake timers) |
| CP3 | Working is right across queued messages, lost workers and silent pauses | C12, C19, C21 | Stop and *Working…* hidden for a whole turn, or shown forever | message 2 posted during turn 1, turn 1 `done` with `answers_seq` 1 → still working; turn 2 `done` with `answers_seq` 2 → not working; **an orphan turn A (parts, no terminal), then turn B `done` → not working**; **session `paused` with no `paused` part → not working, and `silentPause` answers its `pause_reason`**; the reaper's `paused {failed}` part (`turn_id` null) after an orphan → not working; a `paused` part above message 2 → not working; session `ended` → not working; after a `202` to a paused chat the cached session is `active` and the chat is working; **a chat answered by a `done` with `answers_seq: null` → not working; a mix of a null-`answers_seq` terminal and a numbered one settles each message by its own rule** |
| CP4 | Only allow-listed destinations, ids from nowhere else | C23, C24, C30 | a forged part reaches a path the app does not have or another workspace's settings; a hand-typed URL makes every message `422` | `resolveDestination` refuses unknown destination, extra param, missing required, `../x` and a non-UUID id, a tab outside its set; `workspace_settings` and `operator` use the chat's workspace; `contextOf` drops an invalid id and a 201-character selector |
| CP5 | Untrusted text stays text | C16-C18 | markup or a link renders from a part | `text`, `handoff.task`, `tool.input`, a navigate `label` and a card title holding `<b>x</b>`, `https://evil.example` and `javascript:alert(1)` render as those characters, no element, no anchor |
| CP6 | The assistant can be tuned, and personal workspaces reach it | C38, C41 (O-2, A3, A5) | every Save on the assistant's page is `422`; a personal owner cannot reach Operators | `patchRequest(form, 'assistant')` has no `name`, `(form, 'external')` has; the assistant's page renders no Keys and *Turn off* instead of Revoke; `workspaceTabs('owner', 'personal')` is `['operators', 'ai']` |
| CP7 | What is left is never overstated | C32 (O-3) | a cent too much, or a negative amount | `allowanceLeft`: `{0.5, 0.37}` → `$0.13`; `{0.5, 0.371}` → `$0.12`; `{0.5, 0.51}` → `$0.00`; `{0.5, 0.499995}` → `$0.000005` |
| CP8 | A decision only under the full diff, only where accepted | C36g (S3) | Approve beside a summary, or offered to an editor or on a decided request | `ChangeRequestCard`: buttons for a manager on `pending` with ≤ 30 steps only; manager, `pending`, 31 steps → no Approve or Reject, Open request present |
| CP9 | Old list links keep their filter | C47-C49 (O-7) | a bookmark or a tag link loses its filter or lands on a chat | `legacyPlaybookList('?tag=web&page=2')` → `/playbooks?tag=web&page=2`; `'?'` → `null`; `routes.playbooks({tag: 'a b'})` encodes the space |

## Tests that must exist

Few, each aimed at a silent failure; mutation-checked on the critical paths (break the code, exactly one test fails).

1. CP1-CP9 above.
2. **C44** `parseFleetFilter` drops a non-UUID `playbook`; `fleetQuery(filter, {q})` keeps `playbook` and resets the
   page; `apiPaths.workspaceMachines` sends `playbook_id`.
3. **C7** `apiPaths.assistantSessions(ws, {limit, before: '2026-11-17T10:00:00+00:00'})` encodes `+` as `%2B`.
4. **C14** a `422 invalid_context` resends once with `context: null`; a `429` keeps the composer's text.
5. **C34/C35** every code in the tables has a key in both locales; an unknown code renders its fallback with the code.
6. **C28** `apiStream` does not abort a body that outlives 15 s once headers arrived (fake timers).
7. **C38** a personal workspace's settings page makes no members or invitations request.
8. **C21** while working, the session query has a 30 s refetch interval; when not working, none.
9. **e2e** against the running stack with `GENERATION_PROVIDER=fake` and the `assistant` service: sign in and land on
   the assistant at `/` (after PR 4; `/assistant` before), send a message, see the answer and the working indicator
   end; rename the chat; reload and see it in the list; delete it. PR 4 changes `e2e/playbooks.spec.ts:45` and `:131`
   to `waitForURL('/playbooks')`; `e2e/fixtures/account.ts:21` is unchanged.

Deliberately untested (recorded in `TESTS.md`): the panel's widths (checked in a browser), each card's markup beyond
CP8, the backoff schedule's exact delays.

## Rollout and rollback

Frontend only. PRs 1 and 2 merge after monolith 5a; PRs 3 and 4 after 5d; PR 5 after the monolith parts fix; PR 6
after PR 5. Each is a revert of its merge, in reverse order; the API keeps working without these pages, and
`sh:assistant:<userId>` left in a browser is ignored. Reverting PR 4 restores `/` as the list. Reverting the parts fix
under PR 5 makes every navigate a button again (C25), with no error. No new environment or repository variable.

## OUT OF SCOPE

- Phone-width layouts (O-5).
- Token streaming (the API has none), voice input (roadmap 2.1), a generated title.
- Showing another person's chat, an admin view of members' chats, a chat link from the operator audit (A52).
- Markdown in answers; any link inside `text`.
- Prefilling New playbook from a `new_playbook` navigate.
- Machine tokens, Policy, Members for personal workspaces (only Operators and AI are added).
- A keyboard shortcut for the panel; search across chats; chats across workspaces in one list.
- A single-job page.
- Any monolith code change (the parts fix has its own spec); two notes for `BACKEND_ISSUES.md` below.

## Open questions

| # | Question | Who answers | Blocking |
|---|---|---|---|
| Q2 | `AllowanceResponse.limit_usd` / `spent_usd` are JSON numbers while every other amount is a decimal string. C32 computes in micro-dollars to stay exact; should the API send strings (and a `left_usd`)? | monolith | NO |

(Q1 - `/` opens the assistant - answered by the owner, O-7. Q3 - which message a part answers - answered by the parts
fix, `answers_seq`.)

## Assumptions made

| # | Assumption | Why | Reversible |
|---|---|---|---|
| 1 | A personal workspace gets only Operators and AI, default Operators | O-2 names those two | yes |
| 2 | Opening a chat of another workspace switches the current workspace (C5) | the API lists chats per workspace; navigation already switches | yes |
| 3 | A watched, non-ended chat keeps its stream open (C29) | a queued message starts a turn the client cannot predict; idle streams cost the API no database connection | yes |
| 4 | Several navigates answering one message: push, then replace (C26) | the back button returns to where the person asked | yes |
| 5 | Approve and Reject both live on the change-request card, under the same ≤ 30-step rule | S3 names Approve; rejecting is the same endpoint and rights | yes |
| 6 | "Over 30 steps" is judged by the larger side's step count | S3 gives no measure | yes |
| 7 | Error pages' *go home* links land on the assistant, not the list | "home" is `/` (O-7); the copy says home | yes |
| 8 | The legacy redirect is 307, not 308 | the move stays reversible while there is no production | yes |
| 9 | A 30 s session poll while working is cheap enough | one small `GET` per working chat; it is the only way to see a pause the stream never announces (a released wake-up) | yes |

## Backend notes (to log in `../monolith/docs/BACKEND_ISSUES.md` with PR 3)

- **Low** - `AllowanceResponse` money as numbers (`openapi.json` `AllowanceResponse`); workaround C32; fix: decimal
  strings (Q2).
- **Low** - `GET …/assistant/sessions?before=` is strict on `last_activity_at`; two chats with the same timestamp on a
  page boundary lose one; fix: a `(last_activity_at, id)` cursor.
- **Fixed by `ASSISTANT_PARTS_FIX.md`** (recorded as closed when it merges): parts did not say which message they
  answer (P1-P2), and the reaper's `failed` pause wrote no part and woke no stream although the contract promises
  `paused {failed}` (`store.py:125-129`, P3).

## Changed in r3

| Finding | Resolution |
|---|---|
| **F-r2-1** *Working…* stuck on by turns without a terminal part | Facts corrected: lease loss leaves a turn without a terminal part (`runner.py:78-81`), its retry is a new `turn_id`, the reaper pauses `failed`. C21 rebuilt: **running** = the highest-`seq` assistant part is not terminal (only the newest turn can run; an orphan is abandoned); **working** requires `session.state === 'active'`, set optimistically on `201`/`202` (C12); the session is refetched every 30 s while working, and on stream close and terminal parts; a paused session with no `paused` part renders its pause from `pause_reason` (C19, `silentPause`). CP3 adds the orphan-turn case, the partless-pause case and the optimistic-active case; test 8 pins the poll |
| **Backend change** `ASSISTANT_PARTS_FIX.md` | `answers_seq` replaces the `turnStart` / `covers` heuristic: settled = a terminal part with `answers_seq ≥ m.seq` (or a later `paused` part); C25 executes only when `answers_seq ≥` the own newest message. Without the field (PRs 3-4 against 5d alone) every navigate is a button and C21 uses a stated fallback. PR 5 depends on the fix. The residual-race paragraph and Q3 are removed |
| **A-r2-1** residual race | Moot: `answers_seq` says exactly which message a part answers, so a navigate of a turn that had not read the newest message never executes (CP1) |
| **A-r2-2** e2e edits | Named in C48 and test 9: `e2e/playbooks.spec.ts:45` and `:131` → `waitForURL('/playbooks')`; `e2e/fixtures/account.ts:21` unchanged |
| **A-r2-3** `paused {failed}` written by nobody | Resolved by the backend (parts fix P3): the reaper writes the part and publishes the signal. The backend note is marked fixed by that PR; the frontend keeps C19's partless-pause rendering for the silent release (`runner.py:87-92`), which still writes no part |

## Changed in r2

| Finding | Resolution |
|---|---|
| **F-r1-1** turns judged by seq | Turns judged by `turn_id` (superseded in r3 by `answers_seq`) |
| **F-r1-2** cursor moved by an optimistic part | C29: `cursor` = the highest `seq` received from the server; CP2 `after=2` case |
| **F-r1-3** allowance rounded up | C32 floors to whole cents in micro-dollars; CP7 `{0.5, 0.371}` → `$0.12` |
| **F-r1-4** Approve beside a summarised diff | C36g: over 30 steps no Approve or Reject; CP8 31-step case |
| **F-r1-5** PR 3 needed PR 4's code; dead links | C23, C24 in PR 3; C51 per-kind interim rendering with no dead links |
| **A-1 … A-6** | 45 s watchdog; `createdHere` streams from 0; network reconnect catches up first; the always-mounted host and partless endings; no members/invitations requests on a personal workspace; `patchRequest(form, kind)` |
| **Owner answer to Q1** | O-7 and C46-C50: `/` opens the assistant, the list at `/playbooks`, every call site classified, legacy redirect, PR 4 |

## Project rules loaded

| Source | What it constrained |
|---|---|
| `/home/marat/Documents/shell.sh/CLAUDE.md` | product direction (the assistant first), docs map |
| `frontend/CLAUDE.md` | layers and Biome boundaries, no `fetch` outside `shared/lib/http`, no path literals, tokens only, no comments, few edge-case tests, "do not render controls that cannot work", desktop only, the routes table, logging backend conflicts |
| `frontend/docs/planning/OPERATORS_UI_SPEC.md` | format; U11-U18 reused for the change-request card; the widget-slot composition |
| `frontend/biome.json:118-169` | widgets cannot import widgets → the panel is an `AppShell` slot |
| `.plans/CHAT_UI-speccritic-r1.md`, `-r2.md` | the findings answered above |
| `.plans/ASSISTANT_PARTS_FIX.md` | `answers_seq`, the reaper's `failed` part, "only the newest turn can be running" |
| `monolith/.worktrees/assistant-process/docs/FRONTEND_INTEGRATION.md` (*Operators*, *The assistant's chats*) | every endpoint, part kind, code and stream rule |
| `monolith/.worktrees/assistant-process/docs/openapi.json` | field types (`spent_usd` string, allowance numbers) |
| `monolith/.worktrees/assistant-process/src/app/assistant/runner.py`, `store.py` | how a turn reads messages and ends, lease loss, the reaper |
| `.plans/ASSISTANT1_SPEC.approved.md` | A3, A5, A12, A42-A47, A50, A52, the destinations table and "the work it must add" |
| `monolith/docs/ASSISTANT_SPEC.md` S3, S5-S9 | the change-request card, the panel, cards as references, tool lines, untrusted input |
| `monolith/docs/PRODUCT_ROADMAP.md` 1.2 | scope of Assistant.2 |
| `monolith/.worktrees/assistant-process/src/app/{domain,assistant}/…/destinations.py` | the destination, param and card tables mirrored by C23, C36, C51 |


## Folded in after spec-critic r3 (approved)

| Finding | Resolution |
|---|---|
| A-r3-1 | C21's fallback is per part: a null-`answers_seq` terminal settles lower-`seq` messages, a numbered one by `answers_seq >= m.seq`; two CP3 cases added |
| A-r3-2, A-r3-3 | Backend: `ASSISTANT_PARTS_FIX.md` P6 (an end part before any read carries the highest person seq) and P7 (a re-claimed turn whose graph finished without `done` writes `done`) |
