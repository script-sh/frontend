# script.sh frontend — working agreements

Next.js web client for the script.sh platform. The API lives in the sibling
`../monolith` repository.

## Read first

| Document | What it holds |
|---|---|
| [`docs/planning/CHAT_UI_SPEC.md`](./docs/planning/CHAT_UI_SPEC.md) | the assistant in the web app: chats, the panel, cards, navigation (stage 6); six PRs, `feature/assistant-operators` is the first. PR 5's panel is replaced by the floating window (`feature/assistant-float`) |
| [`docs/planning/INSIGHTS_UI_SPEC.md`](./docs/planning/INSIGHTS_UI_SPEC.md) | script view, compare, tags and search, IP rules, templates — this branch |
| [`docs/planning/VISUAL_SPEC.md`](./docs/planning/VISUAL_SPEC.md) | the visual identity: tokens, type, the app shell, every surface. **Supersedes R2 and the visual half of R7** |
| [`docs/planning/DELIVERY_SPEC.md`](./docs/planning/DELIVERY_SPEC.md) | the delivery surface — the pull command, `pullable`, visibility and the moving link. Shipped |
| [`docs/planning/REDESIGN_STATE.md`](./docs/planning/REDESIGN_STATE.md) | how the GitHub restructure was built, round by round |
| [`docs/UI/DECISIONS.md`](./docs/UI/DECISIONS.md) | the fourteen customer decisions R1–R14 behind the restructure. **R2 (Primer values) and R7's GitHub sidebar are superseded** by `VISUAL_SPEC.md`; the routes and the read-first page stand |
| [`docs/planning/REDESIGN_SPEC.md`](./docs/planning/REDESIGN_SPEC.md) | the restructure spec, v3, approved on the third adversarial round. §7.2 is amended by `DELIVERY_SPEC.md` |
| [`docs/planning/PLAYBOOKS_STATE.md`](./docs/planning/PLAYBOOKS_STATE.md) | how stage ③ was built: three checkpoints, every review round, the live run, the visual pass |
| [`docs/planning/PLAYBOOKS_SPEC.md`](./docs/planning/PLAYBOOKS_SPEC.md) | the approved playbooks spec, six rounds of adversarial review. What stage ③ is built from |
| [`docs/planning/SPEC.md`](./docs/planning/SPEC.md) | the approved spec for stages ① and ②, four rounds of review. **§10.1 is superseded by D2** |
| [`docs/planning/PLANNING.md`](./docs/planning/PLANNING.md) | every settled product decision, and the verified facts behind them |
| [`docs/planning/CONTRACT_PROBES.md`](./docs/planning/CONTRACT_PROBES.md) | live HTTP evidence against the running backend — outranks the source when they disagree |
| [`docs/planning/FIXES.md`](./docs/planning/FIXES.md) | the fix queue. The stage-① queue closed 2026-09-10; two entries filed since are open |
| [`docs/planning/TESTS.md`](./docs/planning/TESTS.md) | what is tested, with the mutation each test is pinned by, and what is deliberately untested |
| [`../monolith/docs/FRONTEND_INTEGRATION.md`](../monolith/docs/FRONTEND_INTEGRATION.md) | the backend contract |

**State:** stages ① (foundation), ② (auth) and ③ (playbooks) are shipped on `main`, as is the
restructure into seven routes with a read-first playbook page.

The delivery surface is shipped too (`DELIVERY_SPEC.md`): the `curl … | bash` command, the
`pullable` state, visibility and the opt-in moving link. `playbook-copy.test.ts` still forbids
`curl` and `/pull` everywhere outside its two exempt namespaces (`DELIVERY_SPEC.md` §7).

`/login/code` signs in with a six-digit code emailed to an existing account; the rules the screen
owns are in `../monolith/docs/FRONTEND_INTEGRATION.md` under "Signing in with an emailed code".

**`feature/visual-redesign`** gives the product its own face (`VISUAL_SPEC.md`): Geist
and Geist Mono, zinc neutrals with a violet-to-teal brand gradient, an inverted-neutral primary,
an app-wide sidebar, a split sign-in screen, playbook cards, and the run command as a terminal.

**`feature/insights-ui`** fills the interface (`INSIGHTS_UI_SPEC.md`): search and tag
filters on the home list, tags and fetch counts on cards, a Script tab with the compiled Bash, a
compare view between versions, tags and IP rules in settings, and templates on an empty New
playbook. It needs the backend of `script-sh/monolith#13`.

**`feature/module-editor`** brings the six library modules of `script-sh/monolith#14`
into the editor and the read views: `file`, `line_in_file`, `service`, `user`, `download`,
`sysctl`. A new module touches ten places — `types.ts`, `step-draft.ts` (type, empty draft,
`STEP_MODULES`), `schemas.ts` (validation **and** the stored-draft envelope), `step-serialise.ts`
both ways, `describe-step.ts`, a field component, `step-row.tsx`, `read-only-step.tsx`,
`module-mark.tsx` with a `--module-*` token, and the copy. A field wrapper must forward the props
`Field` injects, or the input loses its label.

**`feature/check-and-variables`** adds **Check** to the editor (`POST
/playbooks/validate` from `script-sh/monolith#15`: the whole gate, nothing stored; findings land on
the step fields, a pass shows the script and the variables it needs) and the **required variables**
above the run command. A gate refusal on publish now lands on the step field too
(`gate-findings.ts`), where it used to be one generic sentence.

**`feature/pre-ai-features`** adds the editor for `group`, `assert`, `cron`, `template`
(monolith#16), duplicate / export / import of a playbook (client-only, `playbook-export.ts`), the
account overview on the home page (#18), `/settings` with access tokens (#19, `features/account`),
the token form of the run command for private playbooks, and a line about the run report (#17).
Edits sent while the draft is `loading` are dropped by design — seed the editor only after it
leaves that phase.

**`feature/ai-generation`** puts generation in the editor (`POST /playbooks/generate`
from `script-sh/monolith#20`): a "describe it" panel on New playbook and, once there are steps, a
"revise" form that sends the current draft along. The answer replaces the draft — never publishes —
with an undo back to the draft from before; findings and the generator's notes show in the panel.
The panel renders only when `GET /generation` says a provider is configured.

**`feature/refine-chat`** (`script-sh/monolith` `REFINE_CHAT_SPEC.md`) turns "revise" into a
conversation: each answer joins a chat shown above the input (the model's notes, or "draft
updated" in the reader's language), the earlier turns go back as `history` — at most 12, kept only
in the editor — and **Undo** takes back the last exchange along with the draft.

**`feature/run-history`** closes the loop after the pull (`script-sh/monolith#22`): a
"Report runs back here" switch beside the run command — off by default, remembered per browser —
puts `SCRIPTSH_REPORT=<api origin>` on the **bash** side of the pipe (and forwards `SCRIPTSH_TOKEN`
for a private playbook), and the playbook page lists **Recent runs**. A run is a claim the script
made about itself; the copy says so. **Desktop only for now** — no phone-width work.

**`feature/explain-version`** explains a version in plain words (`POST
/versions/{id}/explain` from `script-sh/monolith#21`) on the playbook page and on a version's page:
a summary and cautions above the steps, one sentence inside each step it covers. Asked for only on
a click — it spends the generation allowance unless the server has it cached — and kept for the
session per version. Labelled as written by a model; the steps stay the truth.

**`feature/compile-targets`** puts the IR claim on screen (`script-sh/monolith#23`):
the Script tab switches between **Bash**, **Dockerfile** and **cloud-init** of the current version.
Bash is the stored script; the other two come from `GET /versions/{id}/targets/{target}` only when
picked, cached for the session (a version never changes). An unavailable target lists the steps
that block it and offers nothing to copy — never a partial document. `code-panel.tsx` is the one
terminal-style code block with copy and download.

**`feature/version-analysis`** shows the advisory **Safety review**
(`script-sh/monolith#25`) on the playbook page and on a version's page: verdict, risk score, summary
and findings per step. It polls while the review is `pending`, offers "Review again" for a
`failed`/`skipped` one and "Review this version" for one published before reviews existed, and
renders nothing when the server has no analyzer. Labelled advisory; never blocks anything.

**`feature/workspaces`** brings organisations (`script-sh/monolith#27`, `WORKSPACES_SPEC.md`):
a switcher at the top of the sidebar picks the **current workspace**, remembered per user in
`localStorage` (`sh:workspace:<user id>`), and the playbook list, tags, overview and New playbook
follow it (`?workspace=`, `workspace_id`). `/workspaces/[id]` manages the organisation: rename,
members and their roles, email invitations, delete with a restore while the page is open.
`/invite?token=` accepts an invitation. What a role cannot do is not rendered: a viewer gets no Edit
and no Settings tab, an editor gets only the name and tags in Settings, and an admin also gets
access, IP rules, **moving the playbook to another workspace** and deletion.
`features/workspaces/model/roles.ts` mirrors the server's rank rule.

**`feature/machines`** (`script-sh/monolith` `MACHINES_SPEC.md`): an organisation's settings get
**Machine tokens** for admins — all playbooks or chosen ones, an optional expiry, the secret shown
once — and every playbook gets a **Machines** tab (any role): one row per machine token, member
token or anonymous address over 90 days, with the last version fetched, the last run report and the
fetch count; a row expands into its timeline of fetches and reports. An anonymous fetch of a public
playbook arrives as a network (`/24`, `/48`) and is labelled so.

**`feature/policies`** (`script-sh/monolith` `POLICIES_SPEC.md`): an organisation's settings get
**Policy** (a denylist of step types, packages and programs, and the safety-review gate),
**Network rules** for every playbook, and the **Activity** log, all for admins. A refused publish
(`policy_violation`) lands on the step like a gate finding. The playbook page and a version's page
get a **Link** panel: why a version is held (with **Release** for an admin when the review holds it),
and the link's expiry and fetch limit, which only tighten.

**`feature/four-eyes`** (`script-sh/monolith` `FOUR_EYES_SPEC.md`): the organisation's Policy gets a
**four-eyes** switch, and settings list the versions **waiting for approval**. The playbook page and
a version's page show the approval state above the Link panel: waiting, with **Approve** and
**Reject** (and an optional note) only when the server says this user may decide — never the one who
published it; rejected, with the reason; or who approved it.

**`feature/notifications`** (`script-sh/monolith` `NOTIFICATIONS_SPEC.md`): an organisation's
settings get **Notifications** for admins — channels (an `https://` webhook or a member's email)
subscribed to chosen events, **Send test** per channel, the webhook's signing secret shown once with
how to check it, and the **delivery log** (status, attempts, the next retry or the last error),
refreshed every 15 seconds.

**`feature/oauth`** (`script-sh/monolith` `OAUTH_SPEC.md`): **Continue with GitHub / Google** on
sign-in and sign-up, only for the providers `GET /auth/oauth/providers` names. Before leaving, the
page stores `{provider, intent, next}` in `sessionStorage`; `/oauth/[provider]` reads it once, posts
the code **once** (a ref guards `StrictMode`) to the sign-in or the link endpoint, and reuses the
MFA step. Settings get **Sign-in methods** (password or an emailed link to set one, connect and
disconnect a provider) and, for a generated handle, a one-time **Username** choice.

**`feature/catalog`** (`script-sh/monolith` `CATALOG_SPEC.md`): **Explore** (`/explore`, `/explore/[id]`)
works signed in (inside the app shell) and signed out (a public header). Search, OS, tag, author, a
popular/recent order; an entry shows the steps, the run command of the current version and **Fork**
(or "Sign in to fork"), under a line saying nothing is vetted. Playbook settings get **Catalog** for
admins: a public playbook is listed only when this is switched on, and making it private unlists it.

**`feature/targets`** (`script-sh/monolith` `UNIVERSAL_SPEC.md`): a playbook runs on a **set** of systems.
The editor's **Runs on** picks any of Ubuntu, Debian, Alpine, defaulting to **Any Linux** (all three);
marks, the about panel, versions and compare show the set (`useTargetsLabel`), and the Alpine
precondition appears whenever Alpine is in it. The draft keeps `targets`; a draft stored before
reads its old `osTarget` as a set of one. Export writes `targets`, import accepts either.

**`feature/rollback`** (`script-sh/monolith` `ROLLBACK_SPEC.md`): a version's page offers **Restore this
version** to editors, unless it is the current or a revoked one. The confirmation names the version
it restores and the number it will publish; the restore is a new version through the same checks
and approval, and the page moves to it. A restored version links back to the one it restores.

**`feature/fleet`** (`script-sh/monolith` `FLEET_SPEC.md`): **Fleet** in the sidebar lists the current
workspace's enrolled machines (`features/fleet`) - search, a label selector (`role=web,env=prod`),
online / offline / revoked, refreshed every 30 s - and `/fleet/[id]` shows one machine's facts (system,
disks, services, a filterable package list). Admins of the machine's workspace rename it, edit its
labels (`key=value`, one per line) and revoke it.

**`feature/jobs`** (`script-sh/monolith` `COMMAND_CHANNEL_SPEC.md`, A3.3): `features/jobs`. A version's page
and the Run tab get **Run it on your machines** - **Apply to machines** for admins, **Check for drift** for
editors - in one dialog choosing machines by labels (`role=web`, empty = all) or from a list; the answer
says how many got the job and why the rest were skipped, and the dispatch's jobs follow below, polled
every 3 s while any is queued or running. Activity lists the playbook's jobs and `/fleet/[id]?tab=jobs`
the machine's: outcome, a per-step summary (a command that ran is counted apart from a change), the
steps, who sent it, the log for admins and **Cancel** while queued. The machine page gets its Jobs tab
through `widgets/machine-page`, so `fleet` never imports `jobs`. `Segmented` moved to `shared/ui`.

**`feature/operators-ui`** (`script-sh/monolith` `OPERATORS_SPEC.md`, `CHANGE_REQUESTS_SPEC.md`, A4.3;
`docs/planning/OPERATORS_UI_SPEC.md`): an organisation's page gets **Operators** for admins - freeze,
the operators, an inline **New operator** form, the key shown once with **Connect an agent** (`claude mcp
add …` and the Claude Desktop JSON, the address from `NEXT_PUBLIC_MCP_URL`) - and
`/workspaces/[id]/operators/[operatorId]` edits bounds, pauses, revokes, manages keys and reads the audit.
The creating mutations have **`gcTime: 0`**: a key must not outlive its panel in the MutationCache.
**Requests** in the sidebar (organisations only, a pending-count badge) lists change requests;
`/requests/[id]` shows the rationale **as plain text**, the diff against the base version, the machines,
Approve / Reject for admins, the decision and the rollout with its jobs. A job an operator started reads
*by <operator> (agent)*. `features/operators` and `features/change-requests`; the organisation page is
composed in `widgets/workspace-page`.

**`feature/fleet-playbooks`** (`script-sh/monolith` `CAPABILITIES_WAVE2_SPEC.md` W6/W8): Fleet's list gets a
**Playbooks** column (two titles, `+N`, *a newer version exists*) and the machine's Overview a **Playbooks**
panel linking each to the version it fetched or applied in the last 30 days, marked *not the latest*.
The row is one link, so the column is text; the links live on the machine page.

**`feature/ai-providers`** (`script-sh/monolith` `AI_PROVIDERS_SPEC.md` 4a): an organisation's page gets
an **AI** tab (`features/ai`, composed in `widgets/workspace-page` like Operators) listing the
workspace's model providers - kind, status, `key …hint`, last test - with Disable/Enable, remove,
**Replace key**, and **Test** with a model name, whose `outcome` is shown as text (a provider failure
is an outcome, not an error). The key field is a password input and the add mutation has `gcTime: 0`.

**`feature/ai-metering`** (`script-sh/monolith` `AI_PROVIDERS_SPEC.md` 4c): the **AI** tab gains *Budget and
usage* - monthly and daily caps, what was spent and is held, and 30 days of calls per purpose and model - and
each model an input and output price, which a budget needs on anything but OpenRouter. Money arrives as
**strings** and stays one: nothing does arithmetic on it. `usd()` never rounds a real small cost to `$0.00`.
A spent budget has its own copy in the generation and explain panels.

**`feature/ai-resolution`** (`script-sh/monolith` `AI_PROVIDERS_SPEC.md` 4b): the **AI** tab gains *Which
model does what* - a provider, model and token limit per purpose, saved through a paid test call, with a
way back to the platform's model that stays reachable when the provider is disabled. Generation status is
**per workspace** (`queryKeys.generation(workspace)`; `undefined` while a playbook loads disables it), the
editor and version pages ask the playbook's workspace, and `workspace_id` goes with a generation.
`daily_limit`, `used` and `remaining` are null on a workspace's own route, so nothing counts there; the panel
names the model. A provider's own failures have their own copy (`generationFailure`): its `429` is never the
end of today's allowance.

**`feature/root-hint`** (`script-sh/monolith` compiler v10): a script whose version changes packages, services,
users, groups or kernel settings now stops at once when it is not root. The run command stays without `sudo`
(minimal and root-only images have none), and **Before you run it** gains *must run as root* with **Copy the
command with sudo** - the same command with `sudo` before the shell side of the pipe - when a step needs it
(`needsRoot`, the backend's list), never for a drift check.

**`feature/run-panel`** (`script-sh/monolith#103` short ids, `script-sh/cli#17` `scriptsh run`): the Run tab leads with
**Run it on your machines** (dispatch) and puts the command second as **Run it yourself**: a line that `/connect` installs
the CLI, `scriptsh run <short id>` (the version's, or the playbook's for *Always latest*; the UUID when a response has no
`short_id`) with **Drift check** → `--check` and, when a step needs root, **Run as root** → `--sudo` (on by default), and a
collapsed **Without the CLI** curl line only for a public playbook whose pinned version or moving link is served:
`/r/<short>`, or `/pull/<uuid>` without a short id. The token, report and minisign variants are gone. The version page and
Explore use the same `RunCommand`; `pull-url.ts` is the one builder.

**`feature/fleet-playbook-filter`** (`CHAT_UI_SPEC.md` C44, C45; the backend's `playbook_id` filter, A45): Fleet
takes `?playbook=<uuid>` (`FleetFilter`, `FleetQuery`, `routes.fleet`, and `playbook_id` in `FleetParams` and
`apiPaths.workspaceMachines`). `parseFleetFilter` keeps it only when it is a UUID, since a malformed id would be a
`422` for the whole list; `fleetQuery` carries it through every other change and resets the page. A chip above
the list says *Playbook: <title>* with a clear button (*a playbook* while loading, *a playbook you cannot open* on
any error), and the empty state names the 30-day window instead of the enrolment hint. The title comes from
`getPlaybookTitle` in `features/fleet` under its own key `queryKeys.fleetPlaybook`, because `fleet` may not import
`playbooks` (which reaches `fleet` through `jobs`).

**`feature/create-requests`** (`script-sh/monolith` `PROPOSE_PLAYBOOK_SPEC.md`): a change request has a
`kind`; a **create** (`propose_playbook`) has no playbook until approved (`playbook_id`, `base_version_id`
null), so the row and the request page show its `title` with a **New playbook** badge and no link, every
proposed step reads as added with no missing-base warning, and the decision is **Approve and create**: a
private playbook in the workspace with the approver as author.

**`feature/assistant-operators`** (`docs/planning/CHAT_UI_SPEC.md` PR 1, C27 and C38-C43; `script-sh/monolith`
5a): the first step of the assistant in the web app, with no chat yet. **Operators** and **AI** are tabs of a
*personal* workspace too (`workspaceTabs(role, kind)`, default Operators; `useWorkspaceAdmin` asks for members
and invitations only for an organisation), **Requests** is in the sidebar of every workspace, and the switcher
links to settings for both kinds. `Operator.kind` is `external | assistant`: the assistant is listed first with
*Built in*, a row *The assistant is off* with **Turn on** heads the list when `GET …/assistant` says so, and its
page has no name field (`patchRequest(form, kind)` sends no `name` for it - the server refuses one), no Keys,
and **Turn off the assistant** in place of Revoke (`PUT …/assistant {enabled: false}`, never
`DELETE /operators/{id}`). The audit marks a call with a `session_id` *in a chat*. The AI tab's *Which model does
what* gains **Assistant** (`agent`). `features/assistant` holds only `getAssistant`, `putAssistant`,
`useAssistantState` and `useAssistantSwitch`; `useSwitchWorkspace` is the one definition of switching.

**`feature/assistant-chat`** (`docs/planning/CHAT_UI_SPEC.md` PR 3; `script-sh/monolith` 5b-5d): the chat page at
`/assistant/[sessionId]` (and, until `feature/assistant-home`, `/assistant`) - a list of the person's chats in the current workspace (rename, delete,
load more), the conversation with typed parts rendered as plain text (never HTML, Markdown or links), a composer
(Enter sends, errors keep the text, `429` waits out `Retry-After`, `422 invalid_context` is retried once without
context), Stop, the pause and error sentences, and the free allowance floored to whole cents. Parts live in the
QueryCache (`assistantParts`); `chat-stream.ts` catches up, then follows `GET .../stream` through the new
`apiStream` (connect timeout only) and `parseEventStream`, with a 45 s silence watchdog, backoff and a cursor that
only server parts move. *Working* is judged by `answers_seq` when the server sends it and per part without it.
A `navigate` part is a button validated through one destinations table; `card` parts are interim links with no
fetch. `usd()` moved to `shared/lib/format`. Live navigation, the panel and the context arrive in later PRs.

**`feature/chat-composer`** (`.plans/CHAT_UX_PLAN.md` X1, U1-U4): the composer is one rounded box at the
container width; its textarea grows with the text between one line and 40% of the viewport and then scrolls inside
(`composerSize`), `resize: none`, and the one button sits inside the box at the bottom right: **Send**, or a
**microphone** when the box is blank *and* `onDictate` is passed - nothing passes it yet (voice is X4/X5), so the
box always shows Send, disabled while blank; X5 passes the prop and `composerAction` swaps the button. The
conversation owns its scroller (`useFollowBottom`): pinned means within 80 px of the end (`isPinned`), new parts
scroll only while pinned, a message the person just sent always scrolls and re-pins, typing never scrolls, and
when unpinned a round arrow above the composer (with a dot for parts that arrived below) smooth-scrolls and
re-pins. `handoff` and `tool` parts render as a timeline (`blocksOf`, `StepsTimeline`): an icon per capability
family (`capabilityFamily`), the specialist, a plain description, `refused` in the attention colour; the newest
step of a running turn shimmers with a pulsing dot, and once anything follows it the run folds to *N steps · T s*
(T from the parts' `created_at`, at least 1) that expands on click. Keyframes live in `shared/styles/motion.css`
on tokens only and switch off under `prefers-reduced-motion`. `PartView` still renders a lone `handoff` or `tool`
part, but `Conversation` no longer routes them there. The stylesheet is not in a cascade layer, so a utility
cannot override `textarea:focus-visible` from `primitives.css` without `!`.

**`feature/chat-displays`** (`.plans/CHAT_UX_PLAN.md` X3, U6, U8, U11; the backend's `suggestions`, `chart` and `table`
parts): three new part kinds, each validated client-side in `model/display-parts.ts` and shown as *This part cannot be
shown* when malformed (a pie with two series, a series whose length differs from `x`, a non-finite number, a row whose
width differs from the columns, more than 3 suggestions, any bound exceeded). **Suggestions** are chips under the newest
answer only (`liveSuggestions`: gone once a person part or a part of another turn follows, an unconfirmed message
included); a click is `chat.send(text, null)`, the composer's own path, disabled while working, sending, or whenever the
composer would not take input (`composerOpen`, `useComposerOpen`, with `useCooldown` moved to `model/`). **Charts** are
`shared/ui/chart/series-chart.tsx` on **Recharts 3.11.0** (pinned; its peers accept React 19): colours are
`--chart-cat-1..6` in `tokens.css` for both themes and cycle, the draw animation is off under `prefers-reduced-motion`
(`useReducedMotion`), Recharts is called as a function (`plot()`) so `ResponsiveContainer` sees the chart element, and
*Show as table* swaps to `DataTable` (numbers right-aligned, scrolls inside). Both carry *Drawn by the assistant from:*
the `sources` through the capability labels. Assistant `text` renders through `shared/lib/markdown` (a hand-written
parser to React elements, no dependency, renderer `shared/ui/markdown.tsx`): bold, italics (`*` only, `_` is never emphasis), inline code, fenced code, nested lists, paragraphs, line breaks;
headings become bold lines; a link or image shows only its text; HTML is characters. Person messages stay plain text.

**`feature/assistant-float`** (`.plans/ASSISTANT_FLOAT_PLAN.md` N1, F1, F2, F5-F8; **supersedes PR 5 of
`docs/planning/CHAT_UI_SPEC.md`**, the side panel, and keeps its rules C25, C26, C29/C4, C30 and CP1). Every message
from the page or the window carries `contextOf(pathname, search)` (`usePageContext`): the route read back through the
destinations table, a failing optional param dropped, a failing required one dropping the whole context, `null` on
`/`, `/assistant*`, `/explore*` and unknown routes; a workspace page without `?tab=` says `members`. A live
`navigate` executes (`shouldExecute`, `executeLive` in `model/navigation.ts`) only when it came over the stream, answers
this tab's newest own message (`answers_seq >=` its seq, never null), has not run, passes the allow-list and the chat's
workspace is one the person belongs to; it switches workspace first, the first navigation of a message `push`es and
later ones `replace`. The executor and the floating window are `AssistantFloat` (`widgets/assistant`), passed to
`AppShell`/`ExploreShell` as the `floating` slot by `app/(app)/layout.tsx` and `app/explore/layout.tsx` (widgets may
not import widgets), mounted once on every signed-in route: it watches the chat of the page, else
`panelChat[current workspace]`, through the shared stream controller and QueryCache - no second stream. A navigation
that leaves `/` or `/assistant/*` opens the window (`panelOpen`); arriving on `/` or `/assistant/*` closes it, and
off those pages a round Assistant button reopens it. The window (380x520, bottom-right) is dragged by its header with
pointer events, clamped inside the viewport (`window-position.ts`, re-clamped on resize), remembered in
`localStorage` `sh:assistant:window`, and moves 16 px per arrow key on the header's title button; Expand goes to the
full page of the chat, the cross closes. A first message sent from the window creates the chat in place
(`useChat(…, {onCreated})` sets `panelChat` instead of replacing the route). The context chip of C13 is not built.

**`feature/assistant-cr-card`** (`.plans/ASSISTANT_FLOAT_PLAN.md` N2; `CHAT_UI_SPEC.md` C36g, CP8, S3): a `card` part
`{card: "change_request", params: {change_request_id}}` renders `ChangeRequestCard` (`features/change-requests`,
imported by `part-view.tsx` through its `index.ts`) instead of C51's interim link; other kinds keep theirs. The card
reads the request itself (`useChangeRequest`) and is built from the request page's own `Rationale`, `Changes`,
`Machines`, `Decision` (one implementation of Approve / Approve and create / Reject, its confirmation copy and its
409 handling) and `Outcome` (decided state, link to the new version). **Approve and Reject show only when
`canDecideInCard`**: the person manages the request's workspace (`useWorkspaceRole`), the state is `pending`, and the
larger of the base and proposed sides has at most 30 steps (`exceedsInlineDiff`, `DIFF_SUMMARY_OVER`); over 30 the card
shows the added / removed counts and **Open request**, never the buttons. Decisions are the person's own
`POST /change-requests/{id}/approve|reject`, never the assistant. `Conversation` and `PartView` take `compact`, which
the floating window sets: the diff becomes one line per added, removed or changed step (`describeStep`, exported from
`features/playbooks`) instead of the expandable step cards. The API's identity diff has no "changed" kind; `pairSteps`
(`model/step-pairing.ts`) turns a removal and an addition of the same module and identity (package, service, user,
group or cron name, a path, a sysctl key) into one **changed** step with field-level before and after, only when that
identity is unambiguous on both sides; `command` and `raw_shell` never pair.

**`feature/assistant-dictation`** (`.plans/VOICE_SPEC.md` X5a, X5b; the backend's `POST /assistant/transcribe`, the
`transcribe` purpose and `dictation` in `GET …/assistant`): the AI tab's *Which model does what* gains **Dictation**
(`transcribe`) - only `openai` and `openai_compatible` providers in its select (none: one line, no form), a price per
audio minute (`transcriptionRequest`: at most four decimals, empty is omitted, no token fields) and a line that audio
goes to the provider and script.sh keeps none; usage lines name the purpose and show audio minutes. The composer's
**microphone** replaces Send only for a blank box when `state.dictation?.usable` is true **and** `canRecord()` (secure
context, `getUserMedia`, `MediaRecorder.isTypeSupported('audio/webm;codecs=opus')`; `audio/mp4` waits for the backend's
X4c); `Composer` no longer takes `onDictate` and calls `useDictation` itself. `recorder.ts` is the one place that touches
the browser (`recordingMime`, `canRecord`, `openRecording` with `startedAt`, `ended`, `stop`, `cancel`; every exit stops
every track), `use-dictation.ts` the state machine (`idle | starting | recording | uploading | failed`, an epoch counter so
a late answer after Cancel, unmount, or a workspace change is dropped, one upload when Stop and the auto-stop at
`dictation.max_seconds` coincide, nothing under 0.5 s or with no audio). The clip lives in a ref only - never storage or
an object URL - until success, Cancel or unmount; **Retry** re-posts the same `Blob` for `dictation_rate_limited`,
`dictation_busy`, `audio_upload_timeout`, `ai_rate_limited`, `ai_provider_down`, `ai_allowance_unavailable` and a network
error, and every other code and a `client_timeout` (90 s, longer than the server's worst case, so the request may have
been billed) discards it (`dictationCopy`). The text goes in through `insertAtCaret` at the textarea's selection with one
separating space and a cut at 4000 characters, never into `chat.send`; while recording or uploading the action slot is the
timer, Stop and Cancel (Escape too), Enter sends nothing, and a hidden live region announces recording, ten seconds left,
transcribing and the outcome. `apiUpload` in `shared/lib/http` posts a `FormData` with no `Content-Type` of its own, replays
it after a refresh and reports its deadline as `client_timeout`. The pulsing dot is `.dictation-dot` in `motion.css` and
stops under `prefers-reduced-motion`.

**`feature/assistant-spotlight`** (`.plans/ASSISTANT_SPOTLIGHT_PLAN.md` S1, S2; `script-sh/monolith#87`): a `navigate` part may carry
`focus`, one section of its page (`FOCUS` in `model/destinations.ts`, the backend's table; `focusOf` drops one the page does not
have and the part still navigates). After moving, `requestSpotlight(key, href)` (`shared/lib/spotlight`) waits up to 8 s for
`[data-spotlight="key"]` **on the target pathname** - the page being left may have a section of the same name - scrolls it to the
centre and rings it (`.spotlight`, 2.4 s); `useSpotlightHost` is mounted once by `AssistantFloat`. Sections are marked at their
composition sites with a wrapper `div` (`[data-spotlight]:empty` is hidden, so a section that renders nothing adds no gap). The open
page shows a change: approving a request invalidates its playbook and versions, and a turn ending over the stream invalidates every
active query outside the assistant's own keys. The Steps tab marks steps new to a version that arrived while it was open
(`arrivedIndices`, a multiset difference of `hash_id`s, so a reorder marks nothing) with `.step-land`, scrolls to the first and
pulses the version number.

**`feature/assistant-cards`** (`CHAT_UI_SPEC.md` PR 6, C36a-C36f, C37): `card` parts render real cards instead of C51's interim
link. `widgets/assistant/cards.tsx` is the registry (`renderCard(value, {workspaceId, compact})`, one switch over `CardValue`),
provided by `AssistantPage` and `AssistantFloat` through `CardRendererProvider` (`features/assistant/ui/card-renderer.ts`) and
read by `PartView`; with no provider, or a renderer returning `null`, the interim stays. `change_request` is still rendered by
`PartView` itself. Every card fetches with the person's own endpoints and a `403` / `404` shows only *Not available to you* /
*No longer exists* (`CardUnavailable`, any other failure *This could not be loaded*; `CardPanel` is the shared bordered frame,
both in `shared/ui/card-panel.tsx`, copy under `common.cards`). `machines`: `useMachinesByIds` (moved from change-requests as
`resolveMachines` in `features/fleet`: pages of 200 until every id is found or the list ends, answers `{found, missing}`; a
missing id reads *No longer enrolled*) over the first 10 ids, or `useMachinesBySelector` with `limit` 10 and **See all on
Fleet**. `playbook` and `version` read `playbookQueryOptions` / `versionQueryOptions`; `diff` of two versions is `diffParts`
with `VersionChanges`, or `CompactChanges` (the request card's compact list, moved to `features/playbooks` with `StepCounts`)
when compact, and above `DIFF_SUMMARY_OVER` (30) steps only the counts and **Open compare**; `diff` of a request is
`ChangeRequestDiffCard`. `stats` is `PlaybookStatsCard` over the overview's own `Indicators` (`days` default 30). `jobs`:
`JobsCard` in `features/jobs` (`JobList` with `limit` 5 and **See all**) for a machine or playbook, `JobSource {jobIds}` for
`job_ids` (`getJobsByIds`: the first 10 through `GET /jobs/{id}`, `allSettled` so one gone job keeps the rest and only a total
failure is the card's error), and `ChangeRequestJobsCard` with the request page's `RequestJobs` for a request.
**`feature/float-resize`**: the floating window resizes from every edge and corner (`resizeFrom`: never below 320x360, never
past the viewport; Shift + arrows on the title grow it from the bottom-right, `grow`), and its size is remembered apart from its
position (`sh:assistant:window-size`). A chevron beside the title (`ChatPicker`) lists the person's chats in the workspace and
**New chat**, and sets `panelChat`. The header starts a drag only for a pointer that went down inside its own DOM: a menu is
portalled out of the header but its React events still bubble through it, and capturing them swallowed every click on the menu.
Scrollbars everywhere are a thin rounded thumb on no track and no arrow buttons (`::-webkit-scrollbar` in `primitives.css`,
`--scrollbar-thumb` tokens); the standard `scrollbar-width` / `scrollbar-color` apply only where `::-webkit-scrollbar` is not
supported, because in Chrome they switch the pseudo-elements off and bring the arrows back.

**`feature/reauth`** (`script-sh/monolith#94`, `AUTH_HARDENING.md` D22-D26): the four calls that now need a proof of
ownership - `POST /auth/oauth/{p}/link/start`, `POST /auth/mfa/setup`, `DELETE /users/me/identities/{p}` (a JSON body on
`DELETE`) and `POST /users/me/tokens` - go through one `useProofGate` (`features/account/model`) and `ProofDialog`: the
dialog opens *before* the call, asks for the current password (`has_password`), or for a code - the authenticator or a
recovery code when two-factor is on, else **Email me a code** (`POST /auth/otp/request`) and then the field - and the
call carries `{password}` or `{code}`. Each of the four is `retryOn401: false`: a `401 invalid_credentials` is the wrong
proof, shown on the field, and never a refresh or a sign-out; `429` shows the wait, `403 reauthentication_required` keeps
the same dialog open, any other error closes it and lands on the section. `403 email_unverified` (checked up front for
link start, and read from the server for link start and finish) says to verify first with `ResendVerification`
(`features/auth`). `leaveForProvider(provider, next)` is sign-in only; `leaveToLinkProvider(provider, proof)` links. An
`openai_compatible` provider's form edits `base_url`, and a changed address makes the key required (`422 ai_key_required`
lands on the key field). The verify-email page and the code step of `/login/code` say that a first verification removes
providers, tokens and two-factor (and by code the password and other sessions).

**`feature/org-app`** (`.plans/CONSOLE_UX_PLAN.md` §2-§6; `script-sh/monolith` `ORGANIZATIONS_SPEC` r5 and the handoff):
workspace `kind` is `personal | team` and `workspace.organization` is `{id, name, role} | null`. The switcher groups
*Personal*, *Teams* and one group per organisation (`groupWorkspaces`), shows the organisation tile as a badge on its teams'
mark, and offers **Create team** only; organisations are created in Console. `NEXT_PUBLIC_CONSOLE_URL` (empty = unset)
switches every Console link on: **Console <name>** for organisation owners and admins, **Console** beside the read-only
*Keys provided by <org>* row of a managed team's AI tab, *Several teams? Create an organization* under a standalone team's
Members (owners), and the *For a company* card. They all go through `useOpenConsole`: `POST /auth/handoff`, then the browser
moves to the returned `url` only when it is on Console's origin (`consoleDestination`, which also puts `next` in the
fragment). A team in an organisation adds people from the organisation (`OrganizationMembersSection`, `POST
/workspaces/{id}/members`) and has no email invitation form or key controls (`409 organization_managed`).
`/invite/organization?token=` is `OrganizationInvitationAccept`. `/welcome` (`widgets/welcome`) asks *Only me / With a team /
For a company* once, when `onboarding_intent` is `null` and the person belongs to no team (the proxy for "came through an
invitation"); `FirstServerOffer` sends them there before the connect step, and every answer, skip included (`solo`), is
stored with `PUT /users/me/onboarding-intent`.

`docs/planning/STATE.md` describes the world before any code was written and is kept only for the
reasoning behind stages ① and ②; it is not a current status.

`docs/ARCHITECTURE.md` predates the spec and is only partly valid — `PLANNING.md`
§1.1 lists what is stale in it. `docs/DESIGN_SYSTEM.md` and `docs/COMPONENTS.md`
describe a Notion-styled design; `SPEC.md` §4 and §5 supersede them.
`docs/ROADMAP.md` describes an abandoned plan.

**The token names are Primer-shaped; the values are not Primer.** `tokens.css` keeps the
semantic names (`--bgColor-default`, `--fgColor-muted`, …) every component already uses, and
gives them this product's own values in both themes. Every text pair is at least 4.5:1 —
`docs/planning/TESTS.md` records the arithmetic. A new colour goes into `tokens.css` as a token
and is used as `var(--…)`, never as a literal.

### The routes

| Route | Component | Chrome |
|---|---|---|
| `/` | `AssistantPage` (`widgets/assistant`) — a new chat; the chat list replaces Recent playbooks in the sidebar. Old `/?q=&tag=&page=` bookmarks redirect (307) to `/playbooks` with the same query | — |
| `/playbooks?q=&tag=&page=` | `PlaybookList` — search, tag filter, cards | — |
| `/assistant` | redirects to `/` | — |
| `/assistant/[sessionId]` | `AssistantPage` — one chat: parts, composer, Stop, allowance | — |
| `/playbooks/new` | `PlaybookEditor mode="create"` | — |
| `/playbooks/[id]?view=` | `PlaybookView` — **read-first**: the steps (KPI strip above once anything was downloaded or run, About in the rail); `view=script` swaps them for the compiled script | breadcrumb + tabs, Steps |
| `/playbooks/[id]/edit` | `PlaybookEditor mode="edit"` | breadcrumb only |
| `/playbooks/[id]/run` | `PlaybookRun` — dispatch to machines, then the command | breadcrumb + tabs, Run |
| `/playbooks/[id]/activity` | `PlaybookActivity` — KPIs and charts, jobs, recent runs, who downloaded it | breadcrumb + tabs, Activity |
| `/playbooks/[id]/steps`, `/script`, `/machines` | redirect (307, `legacyPlaybookTab`) to `/playbooks/[id]`, `?view=script` and `/activity` | — |
| `/playbooks/[id]/settings` | `PlaybookSettings` — rename, access, IP rules, tags, danger zone | breadcrumb + tabs, Settings |
| `/playbooks/[id]/versions` | `VersionHistory` | breadcrumb + tabs, Versions |
| `/playbooks/[id]/versions/[versionId]` | `VersionDetail` | breadcrumb + tabs, Versions |
| `/playbooks/[id]/compare?base=&head=` | `VersionCompare` | breadcrumb + tabs, Versions |
| `/playbooks/new?from=<id>` | `PlaybookEditor mode="create" seedFrom` — duplicate | — |
| `/settings` | `AccountSettings` — username (once, if generated), sign-in methods, two-factor, access tokens | — |
| `/explore?q=&tag=&os=&author=&sort=&page=` | `CatalogBrowser` — listed public playbooks, signed in or not | app shell or a public header |
| `/explore/[id]` | `CatalogEntry` — steps, run command, fork | app shell or a public header |
| `/oauth/[provider]` | `OAuthReturn` — where GitHub and Google send the browser back | auth layout |
| `/workspaces/[id]?tab=` | `WorkspacePage` (`widgets/workspace-page`) → `WorkspaceSettings` — six tabs: Members (with rename and deletion at the bottom), Server tokens, Operators, Policy, Notifications (with the activity log), AI (providers with *which model does what* inside, then spending limits). The old `?tab=general` opens Members and `?tab=activity` Notifications | — |
| `/invite?token=` | `InvitationAccept` | — |
| `/invite/organization?token=` | `OrganizationInvitationAccept` | — |
| `/welcome` | `Welcome` (`widgets/welcome`) — the first-run question | full screen |
| `/fleet?q=&selector=&status=&page=` | `FleetList` — the current workspace's machines | — |
| `/fleet/[id]?tab=` | `MachinePage` (`widgets/machine-page`) → `MachineDetail` — facts, labels, revoke, jobs | — |
| `/workspaces/[id]/operators/[operatorId]` | `OperatorPage` — bounds, pause, revoke, keys, audit | — |
| `/requests?state=&page=` | `RequestList` — the current organisation's change requests | — |
| `/requests/[id]` | `RequestDetail` — rationale, every step open as a sentence, machines, the high-impact banner inside Decide, rollout | — |

`(app)/playbooks/[id]/layout.tsx` renders `PlaybookChrome`, which owns the width and
**renders one element tree in every query state** — see CP-9: its header (breadcrumb, title,
tabs) is one slot that is `null` until data arrives, so the page never changes position in the
tree. Widgets: `src/widgets/app-shell/` (the sidebar on every signed-in route, a top bar on
phones) and `src/widgets/auth-showcase/` (the brand half of the sign-in screens).

---

## Git

> ### Never create a commit.
> Write the code, stage it if asked, and **propose** the commit message in the
> response. The human runs `git commit`. The same goes for `git push`,
> `git merge`, `git rebase`, tags, and PR creation — propose, do not execute.

**Commit messages** — Conventional Commits, lowercase subject, imperative mood, no
trailing period, ≤72 chars. Body wrapped at 72, explaining *why* when it is not
self-evident.

**No trailers.** No `Co-Authored-By`. No `Generated with`. No tool attribution of
any kind, anywhere in the message.

Work happens on `feature/*` branches in `.worktrees/`, never directly on `main`.

---

## Code

**Write no comments.** None — not explanatory, not section headers, not `TODO`,
not JSDoc, in any file type. Naming and structure carry the meaning. A Biome
suppression comment is also a comment: when a rule genuinely must be suppressed,
add a scoped override to `biome.json` instead. There are five, each scoped to one
file and each justified on its own merits.

**Layer boundaries**, enforced by Biome:

```
app/       routing & composition only — no business logic
widgets/   composite, cross-feature UI
features/  one bounded slice; cross-feature access via index.ts only
shared/    the leaf — never imports upward
```

Because `shared/` may not import `features/`, four things reach across that line
through registered sinks rather than imports: the access-token store, the
unauthorized handler, the `QueryClient`, and the router. Registration is explicit —
`ensureSessionWiring()`, called by `<SessionBoundary>`. Do not turn it back into
an import side effect.

- Named exports only, except where Next requires a default.
- Filenames `kebab-case`, components `PascalCase`.
- Server Components by default; `'use client'` only where state, effects, or event
  handlers require it.
- `ref` is a normal prop (React 19). No `forwardRef`.
- **No colour literals outside `src/shared/styles/`.** Everything is `var(--…)`.
- No path string literals — use `shared/config/routes.ts`.
- No `fetch` outside `shared/lib/http/`.
- No `lucide-react` import outside `shared/ui/icon.tsx`.
- No `any`. No non-null `!` — restructure instead.

**`docs/` holds specs, plans and decision records — prose only.** No scripts,
no generated output, nothing executable. A one-off script belongs in the
session scratchpad, not in a directory that ships in a pull request.

**Tests: few, each aimed at a way the code can be silently wrong.** Do not test
happy paths the type checker already guarantees. `docs/planning/TESTS.md` records
what is deliberately untested and why. New tests on a critical path should be
mutation-checked: break the code deliberately and confirm exactly one test fails.

**Every commit must pass** `pnpm lint && pnpm typecheck && pnpm test`.

---

## The four things most likely to be got wrong

1. **Concurrent refresh.** The monolith revokes every session for a user when it
   sees a rotated refresh token again — but only past a **10-second grace**
   (`refresh_session.py:29`), and only for a token revoked *by rotation*
   (`:77`); logout, password change, deactivation and reset all write a different
   reason and can never trigger it. So the blast radius of a bug here is one tab
   losing its session, not every device. `refreshOnce()` in
   `shared/lib/http/refresh-lock.ts` is still load-bearing: its retry window is
   `0 ≤ Δ ≤ G − T` measured from **issue** time, and `REFRESH_TIMEOUT_MS` appears
   in that inequality — it is not a tuning knob. Do not add a second code path
   that calls `/auth/refresh`.

2. **Session `status: 'unknown'` is not `'anonymous'`.** Collapsing the two
   bounces every route on every cold load. Handle all three states.

3. **Do not render controls that cannot work.** Ship the feature or omit it — no
   disabled inputs, no "coming soon" rows, no links to dead pages. What the API
   can actually do today is in `../monolith/docs/FRONTEND_INTEGRATION.md`; what it
   cannot is §8 of the same file. `PATCH /users/me` does not
   exist and is not planned; `POST /users/me/username` exists only while `username_claimed` is
   false (an account opened through GitHub or Google). `run_as` is in
   `types.ts` and `schemas.ts` because the server returns it, but the **gate refuses
   it** — do not add a field that writes it.

4. **Spacing is Tailwind's default scale — `4` means 16px.** Until `feature/visual-redesign`,
   `globals.css` redefined the keys 4/8/12/16/24/32/40/48 as pixels while every other key
   kept the default, so `px-4` was 4px beside `px-3` at 12px and text sat against panel edges
   app-wide. The override is gone; do not bring it back. jsdom cannot see spacing, so check a
   layout change in a browser, at phone width too: a grid with no explicit column sizes its
   implicit one to the widest unbreakable child and scrolls the whole page sideways.

---

## Backend conflicts

When the backend blocks, conflicts with, or contradicts what the frontend needs,
**log it** rather than silently working around it. Each entry gets a severity, the
source file and line, what actually breaks, the frontend workaround if one exists,
and the suggested backend fix.

| Document | Purpose |
|---|---|
| `../monolith/docs/BACKEND_ISSUES.md` | the conflict log, re-verified 2026-09-12. Eleven entries are closed and marked ✅; B-04 and B-11 are live. Its last section records the fourteen contract dependencies this client now has |
| `../monolith/docs/FRONTEND_REQUIREMENTS.md` | the original work order. Every milestone has shipped; kept for the reasoning |

**Never change monolith *code* from this repository.** Writing to
`../monolith/docs/` is allowed and expected; everything under
`../monolith/src/` and `../monolith/tests/` is off limits.

---

## Environment

Node 22 and **pnpm**. `corepack enable` without a flag fails with `EACCES` on a
system-owned `/usr/bin`; use
`corepack enable --install-directory ~/.local/bin && corepack install -g pnpm@10`.

```bash
pnpm install
pnpm dev            # localhost:3000
pnpm test           # vitest
pnpm test:e2e       # playwright; needs ../monolith running
```

`.env.local`, from `.env.example` — `env.ts` refuses to boot without the first; the second is
optional (the MCP address shown when an operator's key is created, and the address of Console, `NEXT_PUBLIC_CONSOLE_URL`, which switches the Console links on; empty counts as unset):

```
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_MCP_URL=http://localhost:8001/mcp
```

The monolith's dev `.env` needs two overrides, both of which fail silently if
missing:

```
PUBLIC_BASE_URL=http://localhost:3000   # else emailed links point at the API and
                                        # the three ?token= routes are unreachable
REFRESH_COOKIE_SECURE=false             # else the cookie is dropped over plain http
```

Start the backend with `cd ../monolith && make up`. With `EMAIL_BACKEND=console`,
emailed links are printed to the API log:
`docker compose logs -f api | grep -A6 'Email to'`.

**Image.** `Dockerfile` builds Next's `standalone` output into a non-root runtime. Everything the
build reads is a build argument, because Next inlines `NEXT_PUBLIC_API_URL` into the bundle and
collects the logo route's page data at build time: `NEXT_PUBLIC_API_URL`, the optional
`NEXT_PUBLIC_MCP_URL` (`MCP_ORIGIN` in the repository variables) and the three `GCS_LOGO_*`.
The image is therefore per environment. `.github/workflows/release.yml` publishes it to GHCR from
`main` using the repository variables of the same names (`API_ORIGIN` for the URL) and deploys
over SSH only when `DEPLOY_ENABLED` is `true` — the stack and the runbook are
`../monolith/docs/DEPLOY_SPEC.md`. `ci.yml` runs lint, typecheck, test and build on every PR.

**Deployment constraint:** the frontend and API must share a registrable domain in
every environment (`app.script.sh` + `api.script.sh`). The refresh cookie is
`SameSite=Strict`, so a preview URL pointed at the production API will never
receive it.

**`feature/assistant-home`** (`docs/planning/CHAT_UI_SPEC.md` PR 4, C46-C50): `/` opens the assistant and the
playbook list lives at `/playbooks`. `routes.home()` takes no parameters and means *home / landing* (wordmark,
not-found pages, sign-in landings, the switcher, *go home* links); `routes.playbooks({q, tag, page})` is the list
and every link that carries or clears a filter uses it. `routes.assistant()` is gone. `legacyPlaybookList` in
`shared/config/routes.ts` answers the `/playbooks` address for an old `/?q=&tag=&page=` bookmark and
`app/(app)/page.tsx` redirects with 307; a bare `/` is the assistant. In the sidebar the Assistant item is active on
`/` and `/assistant/*`, Playbooks on `/playbooks`.

**`feature/ux-structure`** (`.plans/UX_REVIEW.md` problems 2, 4, 6 and the workspace page): a playbook has five tabs -
Steps, Run, Versions, Activity, Settings - and opens on its steps; Overview folded into Activity, Script became the
`?view=script` toggle on Steps, and the old `/steps`, `/script`, `/machines` redirect. Every step row reads as one
sentence (`stepSentence`, `playbooks.sentence.*`, rendered by `StepSentenceText` with the values in `<code>`); the copy
avoids *run* / *выполн* / *запуст* because `playbook-copy.test.ts` forbids them outside its exempt namespaces. The
request page shows every step open, and the high-impact banner (`confirm_phrase` present) heads Decide.

**`feature/boards`** (`docs/planning/UI_OVERHAUL_PLAN.md` U1, U2, U4): the playbook's first tab is **Overview**, a **board** of
blocks the person arranges. `shared/ui/board` is domain-free: a 12-column CSS grid (`grid-flow-row-dense`, container
queries so a span narrows with the page) on **fixed rows** of `--board-row-height` (48 px, exactly a block header), so every
block's height is a whole number of rows (3-14), blocks in one row share their edges, a folded block is one row, and content
that does not fit scrolls inside its block. Spans are 3/4/6/8/12. *Customize* turns on dragging by the grip
(`@dnd-kit/sortable`, keyboard too), resizing by the right edge (width, ← →) and the bottom edge (rows, ↑ ↓), hiding and
**Add block**; outside it each block folds from its header. The default sizes are chosen so the default rows close with no
gaps. The layout is pure functions in
`board-layout.ts` (`reconcile` keeps the saved order, drops unknown ids, puts a block new to the registry after its nearest
saved predecessor, clamps spans to `minSpan` and rows to 3-14, survives corrupt storage) saved per user in `localStorage`
`sh:board:<board>:<user id>` behind `LayoutStore`, so a server store can replace it. A block is one `WidgetDefinition`
(`id`, icon, title, one-line description, optional `hint` for a `HelpTip`, spans, `available(context)`, `Summary`, `Body`);
`flush` blocks wrap their body in `EmbeddedPanels`, which makes any existing `Panel` drop its frame and its `PanelHeader`
title, so a panel becomes a block without changes (`useEmbedded` hides an inner duplicate title). The playbook board is
`features/playbooks/ui/overview-board.tsx`: Steps, Run it yourself, Facts, Safety review, Step types (donut), Usage (tiles
with sparklines), Runs per day, Jobs, Versions (a timeline of six), and, hidden by default, Who fetched it and Run reports.
Export, Fork and Duplicate moved into a `…` menu. New in `shared/ui`: `Tooltip`, `HelpTip`/`Popover` (Radix), `StatusPill`,
`Tag`, `chart/donut`, `chart/composition-bar`, `chart/meter`, `chart/sparkline`.

**`feature/chat-models`** (`.plans/CHAT_MODES_MODELS_SPEC.r4.md` §13, console stage 2c; the backend's chat-model allow-list and
per-message `model` / `effort`): the composer's options gain a **model picker** (`ModelPicker`: only `usable` entries of
`GET …/assistant` `models`, grouped by provider with the platform first, a static label when there is one) and an **effort**
menu (*Default · Low · Medium · High*, only when the chosen entry's `efforts` is non-empty). The choice (`HeldChoice`: mode,
targets, model, effort) lives in `useChatChoice` and is stored per workspace in `localStorage` `sh:assistant:choice:<workspace
id>`; every render passes it through `restoreChoice(stored, status)` (an unusable or unlisted model → the default, which is
sent as no `model`; an effort the effective model does not offer → none; a mode not offered → Normal; targets only in
Playbook). A `422 ai_model_not_allowed` / `ai_effort_unsupported` keeps the text, refetches the status (so the restore drops
the choice) and shows one sentence. A person bubble names its model and effort when it sent one. The AI tab loses the
`agent` row of *Which model does what*; **Assistant models** (`ChatModelsSection`) lists the allow-list (star = default,
remove, the unusable reason kept) and **Add models** opens `ModelBrowser`: providers with their catalogue state and
**Refresh** (`429` → wait a minute), the platform entry, and a card grid with search and filter chips. Selection spans
providers; a model that cannot call tools cannot be picked, an unknown tool calling needs the paid test ticked, a model
without a price (anything but OpenRouter) needs both prices, and an unknown effort may be asked for. **Add** posts the picks
one by one; a refused one stays selected with its reason on its card.

**`feature/machine-insight`** (`script-sh/monolith` `docs/MACHINE_INSIGHT_PLAN.md` PR 5, §3.4; the backend's metrics and alerts):
`features/metrics` draws a machine's load - the Overview tab of `/fleet/[id]` opens with six tiles (CPU, memory, swap, load,
fullest disk, network), four area charts and the disks as bars, over `?range=` (`1h 6h 24h 7d 30d`, `parseRange` falls back to
24h; the range lives in the URL through `routes.fleetMachine(id, {range})`). A point whose `values` is `null` is a gap: `rowsOf`
turns it into a row of nulls and every chart has `connectNulls={false}`, and `sparkSegments` splits a sparkline at a gap, so
nothing is drawn across an outage. Units are bytes per second; the 7d and 30d rollups carry no cached memory. Fleet's list gains
CPU, memory and disk *now* (only while the machine is online), a 24 h CPU sparkline from one `GET /fleet/metrics/sparklines`
per page (at most 100 ids) and a red dot while an alert is firing. `features/alerts`: settings get an **Alerts** tab (admins; a
personal workspace too) listing the rules with add, edit (the metric is fixed), mute for 1 h / 8 h / 24 h / 7 d, unmute and
remove; a `silent` rule has no threshold or minutes (`requestOf` sends `>`, 0, 0 whatever the form held), a mount point only
belongs to a disk or inode rule, and the labels are checked by the server alone. The bell beside the workspace switcher counts the
*firing* alerts of the current workspace (refreshed each minute) and links each to its machine; a muted rule still shows there,
it only stops notifying. `fleet` imports `metrics` and `alerts` through their indexes, neither imports `fleet`.

**`feature/insight-inventory`** (`script-sh/monolith` `docs/MACHINE_INSIGHT_PLAN.md` PR 8, §4.3; the backend's inventory): `features/inventory`.
`/fleet/[id]?tab=inventory` shows the last deep scan: when it ran and how long it took, **Rescan** for editors (`POST /machines/{id}/scan`,
the agent picks it up at its next heartbeat, so the button says *requested* and stays off), a reboot warning, a section that failed named
with its reason, and one table per section (Packages with an update column that marks security updates, Python, Node, Containers,
Images) with a client-side filter and at most 500 rows shown. A machine with no scan yet (`404`) says so and still offers Rescan.
`/fleet/search?q=&kind=&version=&page=` finds a package, library or container across the current workspace: results are grouped by
`(kind, name)` with a bar per version counting machines (a machine holding one version in two places counts once) and a link per hit
to that machine's Inventory. `parseSearchFilter` drops a kind or version comparison the server would answer with `422`. The existing
Packages and Services tabs stay as they were. `fleet` imports `inventory` through its index; `inventory` does not import `fleet`.


**`feature/insight-recommendations`** (`script-sh/monolith` `docs/MACHINE_INSIGHT_PLAN.md` PR 12, §6.3): `features/recommendations`.
`/fleet/[id]?tab=recommendations` lists a machine's findings grouped security, updates, cleanup, maybe unused, exposure, each with its
confidence and the evidence the rule used; editors can **Dismiss** one (it returns when the evidence changes) and tick the findings that have
a step to **Draft** them: `POST /machines/{id}/recommendations/draft` runs the whole gate and returns `targets`, and **Create playbook** posts
exactly those steps and targets through `postPlaybook` (exported by `playbooks`). Advice rows (no `step`) and dismissed ones can never be
ticked. The Fleet page shows a one-line summary of `GET /workspaces/{id}/recommendations/summary`. `fleet` imports `recommendations`
through its index; `recommendations` imports `playbooks` only through its index and never `fleet`.
