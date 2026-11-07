# Operators and change requests in the web app (A4.3)

**Written:** 2026-11-03. **Status:** approved by spec-critic on round 3 (r2 rejected: the key surviving an unmount; r1 rejected: the diff's step identity, a
client selector rule that does not exist, the MCP address missing from the image, the key left in the
mutation cache, no critical paths, no merge order; thirteen advisories, each answered below).

The backend of A4.1 (`script-sh/monolith#61`, `OPERATORS_SPEC.md`), A5 (`#62`, `MCP_SPEC.md`) and A4.2
(`#63`, `CHANGE_REQUESTS_SPEC.md`) lets an AI agent hold its own key, read the fleet over MCP and
**propose** changes that a person approves. Nothing in the web app shows any of it: an admin creates
operators with `curl`, and a proposal is invisible until someone asks the API. This adds the two
surfaces a person needs - managing operators, and the inbox where proposals are judged.

**Depends on** `script-sh/monolith#61`, `#62` and `#63`, all on `main` (`76b434d`). The contract is
`../monolith/docs/FRONTEND_INTEGRATION.md` (*Operators*, *Change requests*) and `../monolith/docs/openapi.json`.

## Facts (verified in the code, 2026-11-03)

- `workspaceTabs(role)` (`features/workspaces/ui/workspace-settings.tsx:372`) gives a viewer or editor
  `members` and an admin `members, general, machines, policy, notifications, activity`; a personal
  workspace's page explains organisations instead of tabs. `app/(app)/workspaces/[id]/page.tsx`
  renders `WorkspaceSettings` directly.
- `diffSteps` (`features/playbooks/model/version-diff.ts`) keys a step by `hash_id` + context over
  `StepResponse = {index, hash_id, payload, context}` (`features/playbooks/api/types.ts:106`).
- **monolith#63 as amended (commit `5d43d86`)**: a proposal's steps are stored **canonically** - the
  payload as a version stores it (defaults filled, normalised), its `hash_id` and `index`, the context
  with empty values dropped and `{}` as `null`. `GET /change-requests/{id}` answers `base_steps` and
  `proposed_steps` in that same shape `[{index, hash_id, payload, context}]`, `base_steps: null` when
  the base version is gone, plus `base_targets`, `base_context` and the proposal's `targets` and
  `context` (`null` = keep the playbook's). A step the agent left alone therefore carries the base
  step's `hash_id`, payload and context (`test_a_proposed_step_left_unchanged_reads_exactly_like_its_base_step`).
- The operator `selector` is a **string** in requests (`role=web,env=prod`) and an **object**
  (`{"role": "web"}`) in responses (`routers/operators.py:44`, `:79`). The client has no selector
  validation of its own (`features/fleet/model/fleet-filter.ts:26` trims; `job-actions.tsx:78` sends
  as typed); the server answers `422 invalid_operator` with `fields` naming `selector`.
- There is no `GET /operators/{id}`; an operator is read from `GET /workspaces/{id}/operators`.
- `Job.requested_by` is a user or `null` (`features/jobs/api/jobs.ts:29`); the API adds
  `requested_by_operator: {id, name} | null` and `change_request_id`.
- `NOTIFICATION_EVENTS` (`features/workspaces/api/notifications.ts:4`) lists what a channel
  subscribes to; the API adds `change_request.opened` and `change_request.decided`.
- The image inlines `NEXT_PUBLIC_*` at build: `Dockerfile:10-14` takes `NEXT_PUBLIC_API_URL` as a
  build argument, `.github/workflows/release.yml:45` passes it from `vars.API_ORIGIN`.
- A `useMutation` keeps its last result in TanStack Query's **MutationCache** until it is reset or
  garbage-collected (5 minutes by default), separately from the QueryCache.
- No capability of risk `act` exists; `GET /capabilities` lists `{name, summary, risk}`.
- A rollout's skipped `out_of_scope` means outside the machine token's scope **or** outside the
  operator's selector (`machine_jobs/use_cases.py:219-220`).
- Fleet lists at most 200 machines a page; an operator addresses at most `max_machines` (≤ 500).

## Decisions

### Operators (admins of an organisation)

| # | Decision | Reason |
|---|---|---|
| **U1** | The organisation page gets an **Operators** tab after Machines, admins only: `workspaceTabs('admin')` = `members, general, machines, operators, policy, notifications, activity`. `WorkspaceSettings` takes an `operatorsTab` slot; a new `widgets/workspace-page` composes `features/workspaces` and `features/operators`, and the route renders the widget - as `widgets/machine-page` does for fleet and jobs, so neither feature imports the other's UI | Workspace-wide controls live together; no cycle between features |
| **U2** | The tab leads with **freeze**: a switch *Freeze all operators* whose confirmation says every queued operator job and waiting rollout is cancelled; when frozen, a critical notice heads the tab. Then one row per operator: name (links to its page), state, risk ceiling, bounds summary (*all machines* or the selector as `key=value`, *all playbooks* or *N playbooks*, *all capabilities* or *N*), the last time any key was used. Revoked operators come last, muted | The emergency control must not hide in a row |
| **U3** | **New operator** opens a dialog: name; risk ceiling **Read** or **Propose**; capabilities (*everything up to the ceiling*, or a checklist from `GET /capabilities` filtered to it); machines (*all* or a selector typed as `key=value,…`, **not validated in the client** - the server's `invalid_operator` lands on the field, U7); playbooks (*all* or chosen from the workspace's); **Limits** collapsed under a summary line, the four numbers with the server's bounds and defaults, **opened** whenever it holds an error | The bounds the server enforces; one source of truth for the selector rule |
| **U4** | Creating answers the key **once**: a panel with the key, Copy, the warning it will not be shown again, and **Connect an agent** - the `claude mcp add …` command and the Claude Desktop JSON with the key filled in. The key lives only in that mutation's result: the creating mutations (new operator, new key) have `gcTime: 0`, so the MutationCache drops the result as soon as no component observes it - on close **and** on any unmount (navigation, back button) - and the close also calls `reset()`. Nothing writes the key to the QueryCache, storage or the URL. **New key** uses the same panel | A key in a cache outlives its moment |
| **U5** | The MCP address is `NEXT_PUBLIC_MCP_URL` (optional, absolute, no trailing slash): `env.ts` reads it - an **empty value counts as unset**, since `release.yml` passes `vars.MCP_ORIGIN` and an unset repository variable arrives as `""` - `.env.example` names it, the `Dockerfile` takes it as a build argument, and `CLAUDE.md`'s *Image* paragraph lists it. Unset, the snippets say `https://mcp.<your domain>/mcp` and a line says to ask whoever runs the platform for the address | The client cannot derive another origin; a guess would be confidently wrong |
| **U6** | An operator's page, `/workspaces/[id]/operators/[operatorId]` (found in the workspace's list; not there = the not-found state): the U3 form with **Save** - a `PATCH` carrying every field the form shows, *all* sent as an explicit `null`, `limits` whole, the selector object shown and sent as `key=value,…`. An operator whose ceiling is **act** (possible through the API) shows **Act** as a third, selected choice, so Save never lowers it. **Pause** / **Resume**, **Revoke** (confirmation: its keys stop at once, its pending requests are withdrawn and its waiting rollouts and queued jobs cancelled; no undo), its keys (prefix, created, last used, **Revoke** per key, **New key** while under five live), its **audit** (time, capability, outcome, code, duration; newest first, 20 a page). A revoked operator's page is read-only | One place per operator; the audit is what an admin reads after something went wrong |
| **U7** | Errors: `operator_name_taken` on the name; `invalid_operator`'s `fields` on their fields (`limits` opens Limits); `operator_limit`, `key_limit` beside the button; `operator_not_paused` refetches; `operator_revoked`, `operator_not_found`, `operator_key_not_found` refetch with a notice | As every other form here |

### Change requests (members read, admins decide)

| # | Decision | Reason |
|---|---|---|
| **U8** | In an **organisation**, the sidebar gets **Requests** under Fleet with the number of **pending** requests as a badge above zero (`GET …/change-requests?state=pending&limit=1`, `total`, every 30 s and on focus). A personal workspace gets no Requests, as it gets no Operators tab | A proposal waits on a person, who must see it; nothing to show where none can be created |
| **U9** | `/requests?state=&page=` lists the current workspace's requests, 20 a page, newest first. A row: the playbook's title, the operator's name, the first line of the rationale (≤ 140 characters), the state, the rollout state when there is one, when it was opened | The inbox reads like the other lists |
| **U10** | The filter is **Pending** (`state=pending`, default) or **All** (no `state`) | The API filters by one state; "decided" would be three requests merged |
| **U11** | `/requests/[id]`: the playbook (linked), the operator (linked to its page for an admin), when opened, the state; the **rationale** as plain text, whitespace kept, labelled *Written by the agent*; **What changes**: `diffSteps(base_steps, proposed_steps)` drawn as the compare view draws two versions, plus targets (`base_targets` → `targets`) and context (`base_context` → `context`, `null` meaning unchanged) when they differ; with `base_steps: null`, the proposed steps alone under *The version it was proposed against is gone*. **Where it runs**: the machines by name, or *Publish only* | The person judges the change against what is live, and knows who wrote what |
| **U12** | Names of rollout machines come from the workspace's machine list, read page by page (200 each) until every id is found or the list ends; an id not found reads as the id with *no longer enrolled* | A rollout may name up to 500 machines |
| **U13** | A pending request shows admins **Approve and publish** and **Reject**, each with an optional note (≤ 500). Approve's confirmation says it publishes the next version **with you as its publisher** through the usual checks and approval and, with machines, that the worker then applies it to N machines **as the operator**. Others see *Waiting for an admin* | The person publishes; the operator reaches the machines |
| **U14** | Approval errors: `change_request_stale` explains the playbook changed since and offers **Reject**; `change_request_decided` refetches; `gate_failed`, `policy_violation`, `version_unchanged` show the server's message and keep the buttons | Three answers, three different next steps |
| **U15** | States: *Pending*; *Approved* (who, when, note, the version it became, linked); *Rejected* (who, when, note); *Withdrawn* (by the agent or because its operator was revoked or its playbook deleted or moved - the API does not say which, so the label says *Withdrawn* only); *Superseded* with a link to `superseded_by` | Every state the API sends renders |
| **U16** | The rollout: *Publish only*; *Waiting to roll out* - and, when the version's approval (`GET /versions/{version_id}/approval`) is `pending`, *waiting for a second admin to approve version N*, N from `GET /versions/{version_id}` (`version_number`); *Rolled out* with the jobs (machine linked to its Fleet page, state, outcome, the jobs feature's per-step summary); *Cancelled* or *Failed* with the reason and the skipped machines. Polling: every 3 s while a job is queued or running or the rollout waits on the worker; every 30 s while it waits for a second admin; not at all otherwise | What happened after the click answers "did it work"; hours of four-eyes are not polled at 3 s |
| **U17** | One exhaustive table maps rollout reasons - `version revoked`, `version rejected`, `version superseded`, `playbook moved`, `operators frozen`, `operator paused`, `operator revoked`, `out of scope`, `no machine could take it`, `nothing to roll out` - and one maps skip reasons with this feature's own words (`out_of_scope`: *outside its token's playbooks or the operator's machines*; `revoked`; `no_job_channel`; `already_queued`). An unknown value shows the server's text | A new reason never renders blank or misleads |
| **U18** | Text an **agent** wrote - the rationale and every string in proposed steps - renders as text: no Markdown, no HTML, no autolinking; a URL in it is not a link | A model's text is untrusted input on a page an admin trusts |

### Elsewhere

| # | Decision | Reason |
|---|---|---|
| **U19** | A job requested by an operator reads *by <operator> (agent)* where a person's reads *by <username>*, and links to its change request when it has one | An operator's job is never nobody's |
| **U20** | `NOTIFICATION_EVENTS` gains `change_request.opened` and `change_request.decided`, labelled | A channel can be told a proposal waits |

## Layout in code

- `features/operators/` - `api/` (operators, keys, events, freeze, capabilities), `model/` (form ↔
  request, bounds summary, error mapping), `ui/` (tab, dialog, key panel, page). `index.ts` exports
  `OperatorsTab`, `OperatorPage`.
- `features/change-requests/` - `api/` (adapter maps a `null` step context to `{}` to fit
  `StepResponse`), `model/` (row summary, reason tables, polling interval), `ui/` (list, detail,
  decision, pending badge). `index.ts` exports `RequestList`, `RequestDetail`, `PendingRequestsBadge`.
  It imports `diffSteps` and the compare view's step rows from `features/playbooks` and the step summary
  from `features/jobs`, each through its `index.ts`.
- `widgets/workspace-page` (U1). `widgets/app-shell` renders `PendingRequestsBadge`.
- `CLAUDE.md`: the routes table, a branch paragraph, and `NEXT_PUBLIC_MCP_URL` in *Image* and *Environment*.
- Routes `routes.requests()`, `routes.request(id)`, `routes.operator(workspaceId, operatorId)`; `apiPaths`
  for every endpoint; i18n in `en.json` and `ru.json`.

## Critical paths

| Path | Decision | What breaks silently | Test |
|---|---|---|---|
| Key shown once | U4 | the key survives in the MutationCache or a query | after close: no QueryCache or MutationCache entry holds the key, nothing in storage; **unmounting the panel without closing it** leaves no MutationCache entry holding the key (fails without `gcTime: 0`) |
| Edit an operator | U6 | omitting a field instead of `null` keeps a bound the admin removed; a partial `limits` resets the rest to defaults; an `act` operator lowered | form → body: *all* = `null`, `limits` whole, selector object ↔ string round-trips, `act` kept |
| Approve | U13/U14 | Approve shown to a non-admin or on a decided request; a stale answer read as a failure | buttons only for admin + pending; stale renders its message with Reject |
| Diff | U11 | an unchanged step shown as removed + added | `diffSteps` on the API's canonical shape keeps a step with equal `hash_id` and context; a context-only change is not kept |
| Agent text | U18 | a rationale renders markup or a link | `<b>x</b>` and `https://evil.example` render as characters, no element, no anchor |
| Reasons | U17 | a new or known reason renders blank | every table entry has a label in both locales; unknown shows its text |
| Polling | U16 | 3 s polling for hours, or none while jobs run | interval for each case of U16 |
| Error mapping | U3/U7 | a field error lost in a closed section | `invalid_operator` on `limits` opens Limits and shows it |

## Tests that must exist

- **U1** `workspaceTabs('admin')` has `operators` after `machines`; viewer and editor do not.
- The critical-path tests above.
- **U5** with `NEXT_PUBLIC_MCP_URL` unset or empty the snippet holds the placeholder, set it holds the URL.
- **U12** an id missing from every page reads as *no longer enrolled*.
- **U19** a job with `requested_by_operator` reads as the operator's and links to its request.
- **e2e** against the running stack: an admin creates an operator in the UI and copies its key; an
  agent opens a request over MCP with that key; the Requests badge shows 1; the admin approves; the
  request shows the version it became.

## As built

- **New operator is an inline form**, not a dialog: the project has no general dialog, only
  `ConfirmDialog`, and the machine-token section already creates in place. The key panel replaces the
  form when it answers.
- **`gcTime: 0` is what clears the key**, not `reset()`: a reset mutation stays in the MutationCache with
  its result until garbage collection; both key tests fail without `gcTime: 0`.
- The component test harness moved to `shared/lib/test/render-with-providers.tsx`, so tests of one
  feature do not reach into another's internals.
- The compare view's change list became `VersionChanges` (playbooks), and `diffParts` diffs any two
  `{steps, targets, context}`; the request page uses both through `features/playbooks`' `index.ts`.
- `stepSummary`, `jobBadge` and `isLive` are exported by `features/jobs` for the request page's jobs.
- The e2e test calls MCP's `tools/call` directly: the server is stateless and needs no `initialize`.

## Rollout and rollback

Frontend only; merges after `script-sh/monolith#63`. Rollback is reverting the merge: the API keeps
working without these pages. `MCP_ORIGIN` is a new optional repository variable.

## Out of scope

Editing a request; `act` capabilities; per-operator usage charts; a request's diff inside the
playbook's own pages; phone-width layouts (desktop only).
