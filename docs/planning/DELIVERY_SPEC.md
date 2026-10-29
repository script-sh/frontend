# Spec: `pull-delivery` — the delivery surface

Spec version: **1**
Date: 2026-10-24
Task id: `pull-delivery` (no tracker key exists; branch slug used, as `REDESIGN_SPEC.md` does)
Branch: `feature/pull-delivery`, worktree `.worktrees/pull-delivery`, branched from `main`
Governs: the client half of `../monolith/docs/PIPELINE_SPEC.md`. The contract it implements is
`../monolith/docs/FRONTEND_INTEGRATION.md` §3 `A`/`P`, amended there on 2026-10-24.
Amends: **`REDESIGN_SPEC.md` §7.2** — the Settings tab gains a third section above the danger
zone. Nothing else in that document is reopened.

---

## 1. Why this exists

`curl https://platform/pull/<id> | bash` is the product. The backend has served it since
`monolith` `b925ecb`. This client does not mention it anywhere, and one of its tests actively
forbids mentioning it:

```ts
const FORBIDDEN = /\bcurl\b|\/pull\b|\bexecute\b|\brun\b|запуст|выполн/i
```

That guard was correct while the endpoint did not exist — CLAUDE.md's third rule is *do not
render controls that cannot work*. The endpoint exists now, so the guard is the thing standing
in the way, and narrowing it is a deliberate act recorded in §7, not a deletion.

---

## 2. Evidence this is built on

Every shape below was read off the running stack on 2026-10-24, not transcribed from a document.
Per `CONTRACT_PROBES.md`'s standing rule, these observations outrank the source when they
disagree.

| Probe | Observed |
|---|---|
| `GET /playbooks/{id}` | top level gains `visibility`, `latest_link_enabled` |
| `GET /playbooks/{id}`, `GET /versions/{id}`, `GET /playbooks/{id}/versions` | every version object gains `pullable` |
| `PATCH /playbooks/{id}/access` with `{}` | `200`, returns the playbook summary **including `current_version`** |
| `GET /pull/{version_id}` | `200`, `text/x-shellscript; charset=utf-8`, `cache-control: private, no-cache`, `ETag` |
| `GET /pull/{playbook_id}` with the latest link **on** | `200`, `cache-control: no-store` |
| `visibility: private` | **both** forms answer `404` on the very next request |
| back to `public` | `200` on the very next request |

The last two are the reason §4.3 exists: revocation of access is immediate and total, and an
owner who copies a link while private has copied something that works for nobody, themselves
included.

---

## 3. Decisions

| # | Decision |
|---|---|
| **D1** | The pull command is shown as a **copyable one-liner**, not as a bare URL. The URL alone leaves the user to remember the pipe; the product's whole claim is the one-liner |
| **D2** | The **pinned** form is the default everywhere. It is immutable and always available; the moving form is opt-in and defaults off, so making it the headline would mostly render a link that 404s |
| **D3** | When `latest_link_enabled` is true, the playbook page offers **both** forms behind a two-option switch, pinned selected. Each carries one line saying what it does — not a tooltip, because the difference decides whether a rerun picks up changes |
| **D4** | A version with `pullable: false` shows **no command at all** and says why: it predates the gate and must be republished. Rendering a command that answers `409` would be rendering a control that cannot work |
| **D5** | A version with `revoked_at` set shows no command either, and says the link is dead permanently |
| **D6** | A **private** playbook still shows the command, with a standing notice that it currently answers `404` for everyone. Hiding it would be worse: the owner needs to know the link exists and is frozen, and `visibility` is one click away in Settings |
| **D7** | Access controls live in **Settings**, not on the read page. They are configuration, and `REDESIGN_SPEC.md` §7.2 already put every mutating playbook-level control there |
| **D8** | `visibility` is a `Select`, not a toggle. Two named states read better than a switch whose off position has to be guessed, and `Select` already exists |
| **D9** | The latest-link control is **only rendered when the playbook is public**. A private playbook's moving link answers `404` whatever the flag says, so the control would be inert — CLAUDE.md's third rule again |
| **D10** | The pull base URL is derived from `env.apiUrl`, not from `routes.ts`. `/pull` is an API-host path, not an app route; it belongs beside `apiBase` |
| **D11** | Copy feedback is a transient label swap on the button itself for 2 s, with no toast. There is no toast system, and adding one for this is scope |
| **D12** | `navigator.clipboard` can **reject** (permission denied) and can be **absent entirely** (`undefined` on an insecure origin, and in jsdom). Both are no-ops: the command stays on screen and selectable, and there is no error flash. The absence case was missed in the first draft of this spec and crashed the click handler — it is written out here because the two failures look alike and only one of them is a rejected promise |

| **D13** | For an **Alpine** version the panel prints `apk add bash curl` above the command. Added after the scripts were first *executed*: a fresh Alpine has neither, busybox `ash` being its shell by design, and every compiled script is bash. Without the line the first thing an Alpine user sees is `bash: not found`. The precondition is a separate `<code>` rather than a prefix on the command — `PIPELINE_SPEC.md` §9 lists that as the alternative, and it is the customer's choice |

### Deliberately out of scope

- Any **re-read of gate findings**. `PIPELINE_SPEC.md` §11 question 2 is open; nothing stores
  them, so there is nothing to render. `pullable` is the only signal that exists.
- **IP allow/deny** (`playbook_ip_rules`) — Phase 3, not built in the API.
- A **pull counter** or any telemetry. Nothing records a pull.
- Changing the editor. `run_as` is in `types.ts` and `schemas.ts` but no field writes it, so the
  gate's refusal of that key is unreachable from this client; confirmed by grep, left alone.

---

## 4. Surfaces

### 4.1 `PullPanel` — new, `features/playbooks/ui/pull-panel.tsx`

One component, used in two places, driven entirely by props so it has no query of its own.

```ts
type PullTarget = { kind: 'pinned'; versionId: string } | { kind: 'latest'; playbookId: string }

type PullPanelProps = {
  playbookId: string
  versionId: string
  pullable: boolean
  revokedAt: string | null
  visibility: 'public' | 'private'
  latestLinkEnabled: boolean
}
```

Rendering is a total function of three booleans, in this order — the order is the contract,
because a revoked *and* unpullable version must read as revoked:

| Condition | Renders |
|---|---|
| `revokedAt !== null` | the revoked notice, no command |
| `!pullable` | the not-checked notice, no command |
| otherwise | the command block |

The command block holds, in order: the switch (only when `latestLinkEnabled && visibility === 'public'`),
the one-liner in a `<code>` element, a copy button, and — when `visibility === 'private'` — the
private notice.

### 4.2 Where it is mounted

| Route | Target |
|---|---|
| `/playbooks/[id]` | above the step list, under the draft banner; pinned to `current_version.id` |
| `/playbooks/[id]/versions/[versionId]` | above the step list; pinned, and the switch never appears — a historical version has no moving form |

The playbook page is where the switch can appear. `VersionDetail` passes
`latestLinkEnabled: false` unconditionally, because the moving link does not point at the version
being viewed and offering it there would be a lie.

### 4.3 `AccessSection` — new, `features/playbooks/ui/access-section.tsx`

Mounted in `PlaybookSettings` between `RenameSection` and `DangerZone`. Two controls:

- `visibility` — `Select`, values `public` / `private`, applied on change.
- `latest_link_enabled` — a checkbox, rendered only when `visibility === 'public'` (D9).

Each write is a `PATCH /playbooks/{id}/access` carrying **only the changed field**, which matches
the endpoint's own semantics: an omitted field is left alone rather than reset. Sending both
would turn two independent toggles into a last-writer-wins pair, which is the defect
`PIPELINE_SPEC.md` row 29 pins on the server side — the client must not reintroduce it above the
API.

### 4.4 `version-row.tsx`

A version with `pullable: false` gains a `Badge tone="attention"`. Without it the only way to
discover an unservable version is to open it.

---

## 5. Data layer

| File | Change |
|---|---|
| `api/types.ts` | `pullable: boolean` on `VersionResponse` and `VersionSummaryResponse`; `visibility: VisibilityValue` and `latest_link_enabled: boolean` on `PlaybookSummaryResponse`; new `AccessRequest` |
| `api/set-access.ts` | **new** — `patchPlaybookAccess(id, body)` |
| `model/pull-url.ts` | **new** — `pullUrl(target)` and `pullCommand(target)` |
| `shared/config/env.ts` | `pullBase` beside `apiBase` |
| `model/use-playbook-settings.ts` | an access mutation, with the same `setQueryData` + invalidate shape the rename already uses |

`PlaybookResponse` inherits the two new playbook fields through its existing
`Omit<PlaybookSummaryResponse, 'current_version'>`, so it needs no separate edit. That is worth
stating because it is the kind of thing a reviewer checks for and does not find.

---

## 6. Copy

New namespace `playbooks.delivery.*` in `en.json` and `ru.json`, and `playbooks.settings.access.*`
for the Settings section. Both locales carry every key; the existing parity test covers that.

The delivery strings are the first in this client allowed to say `curl`, `/pull`, "run" and
"запустить" — see §7.

---

## 7. The guard test, narrowed rather than deleted

`model/playbook-copy.test.ts` asserts that no string under `playbooks.*` claims a capability the
client does not have. The capability now exists, but only inside two namespaces. The guard is
therefore re-scoped to **exempt `playbooks.delivery` and `playbooks.settings.access`, and to keep
checking everything else** — so a stray "run this playbook" in, say, the editor toolbar is still
caught.

This is the point of the change and the reason it is written down: a guard that is deleted the
first time it fires was never a guard. Its mutation is row 5 of §8.

---

## 8. Test plan

Few tests, each aimed at a way this can be silently wrong, each pinned by a mutation that reds it
alone.

| # | Under test | Mutation that must red it |
|---|---|---|
| 1 | A revoked **and** unpullable version reads as revoked, not as unchecked | swap the two branches in `PullPanel` |
| 2 | `pullable: false` renders **no** command string anywhere in the subtree | render the command and only add the notice |
| 3 | A private playbook still renders the command **and** the private notice | hide the command when private |
| 4 | Toggling the latest link sends `{ latest_link_enabled }` **only** — no `visibility` key | send the whole access object |
| 5 | The copy guard still fires on a forbidden word outside the two exempt namespaces | exempt all of `playbooks` instead of the two subtrees |
| 6 | The switch is absent when `latestLinkEnabled` is false, and absent on `VersionDetail` even when the playbook has it on | render the switch whenever the playbook allows it |
| 7 | The pull URL is built from `env.apiUrl`, not from the app origin | compose it from `window.location.origin` |
| 8 | An Alpine version shows `apk add bash curl`, and the command is still the command | never render the precondition |
| 9 | A Debian-family version shows no precondition | render it for every target |

Rows 2 and 3 are deliberately a pair: they are the two halves of D4/D6 and a single test of
"renders something" would pass on either mistake.

---

## 9. Rollback

Additive. No migration, no stored state, no change to an existing request shape. Reverting the
branch removes the surface and leaves every endpoint untouched; links already copied by a user
keep working, because they are served by the API and were never the client's to issue.

---

## 10. Open question

**One, and it is the customer's.** D3 shows both link forms behind a switch when the moving link
is enabled. The alternative is to show only the form the owner last chose and move the other
behind Settings. The switch is more honest and slightly busier; it was chosen because the
difference between pinned and moving decides whether a rerun picks up changes, and that is not a
detail to bury. Reversing it costs the switch and one copy string.
