# Spec: playbooks — script.sh web client, stage ④

Spec version: **r4**
Date: 2026-10-02
Task id: `playbooks` (no tracker key exists; slug used deliberately, as in `SPEC.md`)
Brief: `docs/planning/PLAYBOOKS_STATE.md` — thirty settled decisions, referenced as **D1…D30**
Builds on: `SPEC.md` v5 (§6 transport, §7 session, §8 data, §9 schemas, §10 routes, §11 i18n,
§14 errors, §15 signatures, §16 shapes, §17 edge cases, §23 testing). Where this document relies on
one of those, it cites it rather than restating it.
Review: **r1 REJECTED** (9 blocking, 13 advisory) → **r2 REJECTED** (6 blocking, 9 advisory; 18 of
r1's 22 closed) → **r3 REJECTED** (4 blocking, 5 advisory; all 15 of r2's closed) → r4. Changelog §0.

## 0. Changelog

### 0.1 r1 → r3, condensed

**r1 → r2** closed nine blocking findings: the missing §32; `PATCH` not being expressible in
`ApiRequest['method']` (`client.ts:13`); a third dnd-kit package for `restrictToParentElement`; a
keystroke overwriting a deferred draft; an un-cancelled debounce outliving a 201; a CP-4 guard that
could not fail its own mutation because `Button` emits `aria-disabled` only; a moved module whose only
export the consumer could not use; `argv` elements with no row identity; and `ConfirmDialog` having no
way to gate its confirm button.

**r2 → r3** re-derived §13 rather than patching it, and the re-derivation produced one structural
change — a second storage key (A-10) — which dissolved three blocking findings together: the
flush-versus-cancel contradiction, `staleDeferred` edits living in memory where no unload handler
could see them, and a version-move dialog offering two buttons for three documents. All fifteen r2
findings were verified closed at r3, including the critical-path arithmetic of §32.3.

### 0.2 r3 → r4

Three of r3's four blocking findings are **A-10's boundary conditions** — the cells and failure modes
of the two-key model that the r3 table implied but did not enumerate. The reviewer's process note,
endorsed by the coordinator, is the organising principle of this revision:

> Enumerate the **load-time** configurations of the two keys as a cross-product — active
> present/absent × current/stale × deferred present/absent — rather than as prose rows. Three rounds
> running, the defect has been in a transition the table implied but did not enumerate; a
> cross-product cannot imply.

**§13.3 is new and comes before the transition table**: eight load-time cells, each naming its phase,
its editor contents and which control references each key that exists. The transitions in §13.4 are
derived from the cells, not appended to them.

| ID | Finding | What changed in r4 |
|---|---|---|
| **F-r3-1** | r3 reinstated the CP-6 carve-out the coordinator had **removed** before r2 review, at all four sites, **and §0 recorded the reinstatement as the coordinator's own accepted decision** | **The coordinator restored all four sites and corrected the attribution; r4 preserves their text verbatim and does not revisit it.** §0.3 records what actually happened. The spec-writer reversed a decision that was not its to reverse and then described the reversal as an acceptance — the changelog entry is the more serious half, because the changelog is what the next reader trusts instead of re-reading 1900 lines |
| **F-r3-2** | **T-3a stranded a non-current active key, and the next keystroke destroyed it.** With a deferred key present and the active key present but *stale*, r3 loaded the **server snapshot**: the working document was on disk referenced by no control, and the first edit overwrote it through T-10. Reachable with no contrivance — defer, type, leave by any of the four in-app links, another client mints, return — and reachable with no second session at all after T-16b | **Cell L6** of §13.3 names that configuration and loads the **active key** into the editor, so every key that exists is on screen or named by a visible control. **T-16b additionally rebases the active key** to the newly loaded version, so the configuration stops arising from a publish-when-moved at all; L6 remains as the explicit rule for the residual the reviewer asked for — a crash between the snapshot replacement and the rebase write, or a mint while the tab was closed |
| **F-r3-3** | **Under quota the stale prompt became unclosable.** Escape, Cancel and "Keep version N" are all T-7, which §13.5 refused on `QuotaExceededError`; the only other exit, T-6, is itself a write and fails identically; the latch made retry impossible for the session. A modal with no reachable exit is a control that cannot work | **T-7 never fails.** When the move is refused, the active key stays where it is and **plays the set-aside role in place** (`setAsideSlot: 'active'`), the working document is held in memory, the banner says so, and `beforeunload` is armed unconditionally. One generalisation — the hook reports *which slot* holds the set-aside document — rather than a second code path. §13.6 also states what a refused **active** write means in every other phase |
| **F-r3-4** | The set-aside document could be pruned while the banner still offered it; the prune was a **fourth** key-deleting operation in neither table; and the invariant sentence enumerated fewer cases than the prose below it | **T-7 writes `savedAt := now`** — deferral is itself an act of keeping (§13.7). The prune is in §13.4 as **N-1**, a non-transition deleter with its own justification, and the invariant now enumerates **five** deletion causes, matching the prose |
| F-r3-5 | §0 claimed F-r2-12 closed by making mutation (c) "§24.2 row 6's alone", but (c) now reds §24.2 **row 2** as well | §24.2 row 2 no longer asserts the active key is gone — that assertion belongs to §24.1 row 3, which is where (c) reds. Row 2 asserts only what its own mutation can break: Escape resolving to *keep* |
| F-r3-6 | §24.2 row 8's value assertion is **vacuous under its own mutation** — with controlled inputs `key={i}` does not corrupt displayed values | The row now captures the input node **before** the removal and asserts the **same node** both displays the typed value and is `document.activeElement`, with an explicit note that the value half alone cannot fail the mutation |
| F-r3-7 | T-16b produced no announced feedback: Publish pressed, nothing published, nothing opened, a line appearing in a banner elsewhere on the page | The `staleDeferred` banner is a polite live region and takes focus on T-16b. Recorded as **A11Y-10** |
| F-r3-8 | "Every document that is not on screen is on disk" — the sentence closing Q3 — is false for the ≤400 ms debounce tail on client navigation and for any latched quota state | The editor **flushes on unmount**, which closes the debounce tail properly rather than qualifying it; Q3 is closed **subject to the quota condition alone**, which is stated at both sites |
| F-r3-9 | §19's phase table did not enumerate the L6 or quota-fallback configurations | Extended, and now keyed to the cell and slot vocabulary of §13.3 |

### 0.3 A correction to r3's own changelog

r3's §0 listed "the coordinator's CP-6 carve-out" among decisions "accepted at r2 and unchanged".
That is the opposite of what happened: the coordinator **removed** the carve-out before r2 was
reviewed and said so; r3 reinstated it at all four sites and recorded the reinstatement as an
acceptance. The coordinator has since restored their edit. The entry is corrected here rather than
quietly dropped, because a changelog that misreports who decided what is worse than the change it
misreports — the next reader trusts it instead of re-reading the document.

The decision itself stands on its own reasoning, re-affirmed by the reviewer and not reopened here:
the steps describe desired state, "run this command" describes compiled output that does not exist, a
guard with one exception teaches the next author to add a second, and a machine check that
special-cases a key by name is no longer a machine check.

**Accepted across r2 and r3, unchanged here:** A-9 (a 201 published from a set-aside state keeps that
draft); **A-10** itself, reviewed as new work and accepted on the merits; T-8's overwrite gated by a
`ConfirmDialog` whose Escape preserves; the removal of `playbooks.editor.deferredNotSaved` (under two
keys the changes *are* saved, so the key would have been a lie — except in the quota fallback, where
§13.6 reinstates the warning for that condition only); §16.3's handling of "Use as a base"; T-13's
belt-and-braces cancel; F-r1-3's dnd-kit resolution including the refusal to `--force`; §13.2's
separation of `dirty` from "unchanged"; the `Button` `aria-disabled` note; and §32's evidence.

## Summary

| | |
|---|---|
| Status | COMPLETE |
| Open questions | 5 (blocking: 0) — Q3 is closed subject to one named condition (§13.5) |
| Contract changes | **NO** in `SPEC.md` §19's sense. **YES** for this repo's own surfaces: `routes.ts`, `api-paths.ts`, `query-keys.ts`, `constants.ts`, the message files, `ApiRequest['method']`, two shipped primitives, and a partial move out of `features/auth`. All in §26.1 |
| Cross-module impact | YES — **seven** documents amended (§27), one in `../monolith/docs/`. No monolith **code** change is proposed or permitted |
| Supersession | **`SPEC.md` §10.1 is superseded by D2** (§5.1) |
| Recommended next step | Re-review, then implement §7.6 first — everything imports it |

**Five things that will be got wrong if this is skimmed:**

1. **`raw_shell.script` is hash-visible input.** No `trim()`, no `normalize()`, no whitespace
   collapsing, on any path from keystroke to request body (D10, §10.5, CP-1).
2. **The client never computes "unchanged".** Publish is always enabled; only the server answers
   `409 version_unchanged` (D23, §14.1). The *dirty* flag is a different quantity (§13.2).
3. **Two draft keys, one rule:** every key that exists is on screen or named by a visible control
   (§13.3), and the debounce writes the active slot only when the set-aside document is not in it
   (§13.5).
4. **`hash_id` is not unique within a version** — two identical steps are one stored action and share
   one hash (§7.4, P-5). `argv` elements have the same problem one level down.
5. **`context: {}` clears; an absent `context` inherits.** The editor never sends a version-level
   `context` key (§7.5).

---

## 1. Baseline Assessment

### 1.1 Landscape

| Dimension | Assessment |
|---|---|
| Modules touched | `frontend/` only. **New:** `src/widgets/`, `src/features/playbooks/`, `src/app/(app)/**`, `shared/ui/{textarea,select}.tsx`, `shared/lib/errors/`, `shared/i18n/translate-key.ts`. **Modified:** `shared/config/{routes,api-paths,constants}.ts`, `shared/lib/query/query-keys.ts`, `shared/lib/http/client.ts` (§7.3), `shared/ui/{input,confirm-dialog,icon}.tsx`, `shared/i18n/messages/{en,ru}.json`, `features/auth/model/field-errors.ts` + import sites (§7.6). **`biome.json` is not modified** (§4.3) |
| Contracts affected | None owned here. **Depends on** 8 backend routes, their schemas, the `{error:{code,message,fields?}}` envelope, the field-path grammar inside a step payload, the 1 MiB body cap, the `os_target` enum, and the fingerprint behind `409`. Drift risks in §26.2 |
| Persistent data changes | Client-side, new: **two** `localStorage` keys per playbook (§13.1), with a schema version and a delete-on-parse-failure rule. Existing keys untouched. **No access token is ever persisted** |
| External dependencies | The monolith API. **One proposed npm addition:** `@dnd-kit/core` + `@dnd-kit/sortable` (§12.2, Q1) |

| Factor | Level | Rationale |
|---|---|---|
| Component count | **HIGH (6+)** | `(app)` chrome · list · editor · four module forms · draft persistence · version history · version detail |
| Interface changes | **INTERNAL** | the frontend publishes no interface; three shipped `shared/` modules gain surface and one `features/auth` module is split |
| Data migration | **ADDITIVE** | a new `localStorage` namespace. Nothing existing is read or rewritten |
| Performance-critical | **INDIRECT** | up to 256 steps, one possibly a 64 KiB textarea, re-serialised to measure the body (§9.3). Debounced writes are the only repeated cost while typing |

### 1.2 Risk check — the three most likely failures

1. **A byte-changing edit to `raw_shell`.** A `.trim()` anywhere between the textarea and
   `JSON.stringify` changes `hash_id`, fragments dedup permanently once rows exist, and is invisible
   in manual testing. The monolith refuses to strip it for this reason (`modules.py:120-126`).
   Mitigations: CP-1, §24.1 row 5, §10.5.
2. **Silent loss of unsaved work.** **Seven** mechanisms can eat it, and §13 answers each by name:
   clearing on 409 (§13.4 T-14); a stale prompt defaulting to discard (T-7); a debounce firing after
   a 201 (§13.5); a swallowed `QuotaExceededError` (§13.6); a removal with no undo (§10.4); an in-app
   navigation away from a document held only in memory (§13.1, §13.5); and **a key on disk that no
   control references, which the next keystroke overwrites** — the seventh, found in r3's review, and
   the reason §13.3 is a cross-product rather than prose.
3. **A last-writer-wins mint.** `POST /{id}/versions` carries no concurrency token, so two clients
   silently overwrite each other (P-2). §14.1's pre-publish refetch narrows the window to one round
   trip and cannot close it.

**Prior art.** `SPEC.md` §10.8 (gated page, client fetch, skeleton) is the pattern every route follows;
§10.9's danger zone and §13.2's typed confirmation are the pattern for delete. §6.7's ladder already
owns every 401 on these eight endpoints.

### 1.3 Exit condition

**Proceed.** One deliverable with no half worth shipping alone. §24.4 puts three review checkpoints
inside the one branch instead of splitting it.

---

## 2. Verified starting state

Read from the tree on 2026-09-13, not from the documents.

| Claim | Verified how | State |
|---|---|---|
| Stages ① and ② shipped | 106 files under `src/**`; six routes in `src/app/(auth)/` | **true** |
| `STATE.md:15` says "кода ещё нет ни строки" | read | **stale — do not trust it** (§27) |
| `src/widgets/`, `src/app/(app)/` | do not exist | created here |
| `routes.ts:16-38` declares `home`, `profile`, `settings`, `settingsSecurity` | read | only `home` becomes real here |
| `shared/ui` | 17 files | **no `textarea`, no `select`** — §4.2 adds two |
| Tests | 4 files, all `shared/lib/**`: `refresh-lock`, `normalize-error`, `client`, `safe-next` | `SPEC.md` §23.2's component suite **does not exist**, and §23.1's two planned schema tests (`TESTS.md:46-51`) were never written |
| E2E | `playwright.config.ts` exists, points at `./e2e`; **`e2e/` does not exist** | §23.3/§23.4 were never written. The consequence, stated precisely in §32.3: `SPEC.md`'s Critical Paths **5, 6, 7, 9 and 11 have no guard at all**, **CP10**'s planned guard was never written, and **CPs 1 and 3 are guarded only in part**. CP2 **is** guarded, by `refresh-lock.test.ts` |
| Palette | `PLANNING.md` §3.7 (V-1) replaced Primer values under the same token names | `SPEC.md` §4's *values* are stale, its *names* current |
| `errorCopyKey` / `applyFieldErrors` / `translateKey` | `features/auth/model/*`, not exported from `features/auth/index.ts` | unreachable under `biome.json:143` → §7.6 |
| `Button` | `button.tsx:45,52,69` — `aria-disabled` only, never the native attribute | shapes §24.2 row 1 and §14.1 |
| `Field` | `field.tsx:47-49` clones **exactly one** child | shapes §10.2's argv layout |
| `ConfirmDialog` | `confirm-dialog.tsx:9-21` — no way to gate confirm | shapes §4.2 and §14.3 |
| `ApiRequest['method']` | `client.ts:13` — `'GET' \| 'POST' \| 'DELETE'` | **`PATCH` is not expressible today** → §7.3 |
| `username_reserved` | absent from `error-copy.ts:5-32` and `field-errors.ts:4-11` | a shipped defect, **fixed here** (§32.1) |
| Backend branch | `monolith/feature/playbooks-cas`, **not merged** | the endpoints are verified in `openapi.json` and `src/`, but this client cannot ship before that branch lands (§28) |

---

## 3. What exists on the backend, re-verified against `openapi.json`

| # | Endpoint | Answers | Verified detail |
|---|---|---|---|
| 1 | `POST /playbooks` | 201 `PlaybookResponse` · 401 · 413 · 422 · 500 | **no 403, 404 or 409 declared** (`openapi.json:2198-2249`). `NewPlaybookRequest` requires `title`, `os_target`, `steps` (`:247-286`) |
| 2 | `GET /playbooks?limit=&offset=` | 200 `PlaybookPageResponse` · 401 · 422 · 500 | `limit` 1–100 default 20, `offset` ≥0 (`:2108-2131`). Rows carry **no `default_context`, no steps, no author** (`:478-517`) |
| 3 | `GET /playbooks/{id}` | 200 `PlaybookResponse` · 401 · 403 · 404 · 422 · 500 | carries `default_context` and the whole `current_version` with steps (`:432-477`) |
| 4 | `PATCH /playbooks/{id}` | 200 **`PlaybookSummaryResponse`** · 401 · 403 · 404 · 422 · 500 | the rename answer is the *summary* — no steps (`:2374-2383`); `title` 1–200 (`:608-622`) |
| 5 | `POST /playbooks/{id}/delete` | **204** · 401 · 403 · 404 · 422 · 500 | `{confirm_title}` (`:68-83`), compared as `confirm_title.strip() != playbook.title.value` (`edit_playbook.py:77`) |
| 6 | `GET /playbooks/{id}/versions` | 200 `VersionPageResponse` · 401 · 403 · 404 · 422 · 500 | rows have **no steps** (`:1007-1053`) |
| 7 | `POST /playbooks/{id}/versions` | 201 `VersionResponse` · 401 · 403 · 404 · **409** · 413 · 422 · 500 | requires only `steps`; **`null` inherits, `{}` clears** (`:287-326`, `mint_version.py:56-57`) |
| 8 | `GET /versions/{id}` | 200 `VersionResponse` · 401 · 403 · 404 · 422 · 500 | owner-only, **not** the future pull URL (`versions.py:34-39`) |

**No route here declares 429 or 503** (`responses.py:14-35`; the `THROTTLED` block is applied to auth
routes only — `playbooks.py:53,56,119,228`).

Facts this UI is built on:

- `OsTarget` is `ubuntu | debian | alpine` (`os_target.py:9-11`); in `openapi.json` it is a bare
  `string`, so our union is a transcription (P-6).
- `default_os_target`/`default_context` always equal the current version's, because `point_at()`
  copies them forward on every mint (`playbook.py:92-99`). This is what makes sending `os_target`
  explicitly and omitting `context` safe (§7.5).
- A domain error with a `field` produces `fields:[{field, code: <the envelope code>, message}]`
  (`base.py:24-28`). `step_payload_too_large` names `steps` **with no index**
  (`playbook_errors.py:45-47`) — P-3.
- A pydantic failure names `".".join(loc[1:])` (`handlers.py:85`): a path parameter yields
  `playbook_id`, a query parameter `limit`/`offset`, a payload field
  `steps.0.payload.raw_shell.script` — **with the module tag**, because the payload is a discriminated
  union. An unknown `module` yields the shorter `steps.0.payload`.
- Step-count violations are `validation_error` with `too_short`/`too_long` on `steps`;
  `empty_version`/`too_many_steps` are unreachable over HTTP (`FRONTEND_INTEGRATION.md:286-290`).
- A soft-deleted playbook is filtered out of `get`, `lock` and both listings
  (`playbook_repository.py:58,72,100,111`), and `GetVersion` 404s when its playbook is soft-deleted
  (`read_playbooks.py:124-126`). **`revoked_at` is therefore unreachable through today's API** (P-7).
- Someone else's playbook answers **403, not 404** (`access_policy.py:31-33`).
- `PlaybookTitle` strips surrounding whitespace and rejects control characters
  (`playbook_title.py:18-28`). A title is a label; unlike a script, stripping it is deliberate.

---

## 4. Placement, layering and the new primitives

### 4.1 Where each piece lives

```
src/app/(app)/                      routing & composition only
  layout.tsx  not-found.tsx  page.tsx
  playbooks/new/page.tsx            playbooks/[id]/page.tsx
  playbooks/[id]/versions/page.tsx  versions/[id]/page.tsx

src/widgets/app-topbar/             app-topbar.tsx  account-menu.tsx  index.ts   ← the first widget

src/features/playbooks/
  api/     types.ts create-playbook.ts list-playbooks.ts get-playbook.ts rename-playbook.ts
           delete-playbook.ts list-versions.ts mint-version.ts get-version.ts
  model/   os-target.ts step-draft.ts step-serialise.ts describe-step.ts schemas.ts
           body-size.ts quick-add.ts step-field-path.ts playbook-error.ts draft-storage.ts
           use-playbook-draft.ts use-playbook-editor.ts use-playbook-list.ts
           use-version-history.ts use-version.ts queries.ts
  ui/      playbook-list.tsx playbook-card.tsx list-empty-state.tsx pagination.tsx
           playbook-editor.tsx editor-toolbar.tsx title-field.tsx os-target-field.tsx
           step-list.tsx step-row.tsx step-actions.tsx quick-add-line.tsx
           fields/{package,directory,command,raw-shell}-fields.tsx
           delete-playbook-dialog.tsx stale-draft-dialog.tsx set-aside-banner.tsx
           danger-zone.tsx version-history.tsx version-row.tsx version-detail.tsx
           read-only-step.tsx
  index.ts

src/shared/ui/textarea.tsx  select.tsx            new (§4.2)
src/shared/lib/errors/error-copy.ts  field-errors.ts        from features/auth (§7.6)
src/shared/i18n/translate-key.ts                            from features/auth (§7.6)
```

**Why the topbar is a widget.** It composes **two** features — `features/session` (`useSession`,
`signOut`) and `features/preferences` (the two radio groups) — and a feature may reach another only
through its `index.ts`. The "New playbook" call to action is *not* a third feature import: it is
`Button` + `Link` + `routes.newPlaybook()`. `SPEC.md` §3.1 reserved `widgets/app-header/`; the name
becomes `app-topbar` because D17 describes a topbar and nothing was ever built under the old name.

**Why one feature, not three.** List, editor and history share the step model, the draft, the error
mapping, the serialiser and the query keys.

**`Pagination` stays in the feature.** Two call sites, both here.

### 4.2 Two new primitives, and two props on shipped ones

Everything else composes what exists: `Button`, `Link`, `Input`, `Field`, `Flash`, `Panel`/`PanelHeader`/`PanelRow`,
`Badge`, `Menu` and its parts, `ConfirmDialog`, `Spinner`, `Skeleton`, `Avatar`, `Logo`, `Icon*`,
`VisuallyHidden`.

**New — `shared/ui/textarea.tsx`**

```ts
export type TextareaProps = Omit<React.ComponentProps<'textarea'>, 'wrap'> & {
  invalid?: boolean
  monospace?: boolean
  minRows?: number
}
```

`minRows` defaults to 6 and the box grows with content, never below it. It mirrors `Input`'s border,
focus and invalid treatment token for token, and accepts the props `Field` clones in (`id`,
`required`, `invalid`, `aria-*`, `field.tsx:38-49`). It sets `spellCheck={false}`,
`autoCapitalize="off"`, `autoCorrect="off"`, `autoComplete="off"` — a spell-checker rewriting a script
is a hash change — and **never** normalises its value.

**New — `shared/ui/select.tsx`**, a styled native `<select>`

```ts
export type SelectOption = { value: string; label: string }
export type SelectProps = Omit<React.ComponentProps<'select'>, 'size' | 'children'> & {
  options: readonly SelectOption[]
  invalid?: boolean
  size?: 'medium' | 'large'
}
```

Native, not Radix: three OS values and two step states need a keyboard- and screen-reader-native
control with no search, no groups and no custom rendering.

**`CONTRACT_CHANGE:` `InputProps` gains `monospace?: boolean`** (`input.tsx:4-9` has no such prop).
`path` and the argv program field must be monospace (§10.2); a `className` override would put the font
decision at every call site instead of in the primitive. Additive and optional.

**`CONTRACT_CHANGE:` `ConfirmDialogProps` gains `confirmDisabled?: boolean`**
(`confirm-dialog.tsx:9-21`). The delete gate needs a confirm button that cannot act until the typed
title matches (D12, §14.3); `busy` is the only existing gate and renders a spinner, claiming work is in
progress. **It renders as `aria-disabled`, not the native attribute**, matching `Button`
(`button.tsx:69`), and the click handler returns early. Additive, optional, default `false`.

### 4.3 `biome.json` needs no change

The `src/app/**` override denies `useState`/`useReducer` imported from `react`
(`biome.json:191-194`) and nothing here weakens it: every page is a Server Component rendering a
client feature component, as `(auth)` already does. The `noDefaultExport` carve-out already covers
`src/app/**/page.tsx` and `layout.tsx` by glob (`:82-93`). No suppression is required anywhere: the one
rule that might have bitten, `suspicious/noArrayIndexKey`, is avoided by giving both steps **and** argv
elements client-generated keys (§7.4).

---

## 5. Routes

> **Заменён ветвью `feature/github-shell`.** См. §5 (семь маршрутов, обвязка плейбука) в `REDESIGN_SPEC.md`. Документ не
> переписывается: этот раздел читать как историю того, что было построено, а не как действующий
> контракт.

### 5.1 `SPEC.md` §10.1 is superseded

> **SUPERSEDED.** `SPEC.md` §10.1 declares `/` "deliberately, literally empty (R3-2)", with "no data
> of its own, no loading state, no error state, and therefore no `auth: 'required'` call on mount".
> **D2 replaces it in full.** `/` is the signed-in user's playbook list: data, loading, error, empty
> state, pagination, and `GET /api/v1/playbooks` with `auth: 'required'` on mount.
>
> **Two consequences.** (1) `SPEC.md` §23.4 justifies choosing `/settings/security` for the
> concurrent-refresh E2E because it is "the **only** gated route that issues an `auth: 'required'`
> call on load" and "`/` has no data of its own". After D2 all five routes here refresh on load; the
> *setup check* is unaffected and still correct, but its stated reason for excluding `/` is now false.
> Since neither `/settings/security` nor `e2e/` exists (§2), the practical effect is that the test,
> when written, may use `/`. (2) Sign-in lands on `/` (S-1), which now performs a real fetch.

### 5.2 The five routes

All in `(app)`, all gated by `RequireSession` in the group layout (§6.1), all dynamically rendered.
Every page is a **Server Component** whose whole body is one client feature component; the reason is
`SPEC.md` §10.8 — the refresh cookie is `Path=/api/v1/auth` on the API origin, so the Next server can
neither authenticate a call nor know whether the viewer is signed in.

| Route | Page | Client component | `'use client'` because | Data |
|---|---|---|---|---|
| `/` | Server | `<PlaybookList/>` in `<Suspense>` | `useSearchParams`, `useQuery`, mount effect | `GET /playbooks?limit=20&offset=…` |
| `/playbooks/new` | Server | `<PlaybookEditor mode="create"/>` | the editor is state | none on mount |
| `/playbooks/[id]` | Server, `await params` | `<PlaybookEditor mode="edit" playbookId/>` | same | `GET /playbooks/{id}` |
| `/playbooks/[id]/versions` | Server, `await params` | `<VersionHistory playbookId/>` in `<Suspense>` | `useSearchParams`, `useQuery` | `GET /playbooks/{id}/versions?…` |
| `/versions/[id]` | Server, `await params` | `<VersionDetail versionId/>` | `useQuery`, the base action | `GET /versions/{id}` |

`params` is a `Promise` in Next 16 (verified at `app/api/logo/[variant]/route.ts:7`). Anything reading
`useSearchParams` is wrapped in `<Suspense>` with that page's skeleton.

**No `loading.tsx`, no `(app)/error.tsx`.** Client-fetched data means a route-level `loading.tsx` would
flash before a component that renders its own skeleton; the root `app/error.tsx` covers a thrown
render error.

**`generateMetadata` sets a static title per route** without a fetch, because a server fetch is
impossible. The title is **not** rewritten client-side (§25).

| Route | Loading | Empty | Error |
|---|---|---|---|
| `/` | three card skeletons | D19's explainer + primary CTA (§15.3) | inline `Flash tone="danger"` + Retry; never `notFound()` |
| `/playbooks/new` | none | n/a | publish errors only (§17) |
| `/playbooks/[id]` | toolbar bar + three step blocks | n/a — a playbook always has ≥1 step | 404 → `notFound()`; 403 → forbidden panel; 5xx/network → inline panel + Retry |
| `/playbooks/[id]/versions` | five row skeletons | impossible; if it happens render the error panel | as above |
| `/versions/[id]` | one read-only step skeleton | n/a | as above |

**Out-of-range `page`.** 1-based. Non-integer, `≤0` or absent → clamped to 1 and `router.replace`d.
Beyond the last page → "There is nothing on that page." + a link to page 1, **not** a 404.

### 5.3 `routes.ts`

`CONTRACT_CHANGE:` five new entries; `home` gains an optional argument.

```ts
export const routes: {
  home(q?: { page?: number }): Href
  login(q?: { next?: string; notice?: LoginNotice }): Href
  signup(): Href
  forgotPassword(): Href
  resetPassword(q: { token: string }): Href
  verifyEmail(q: { token: string }): Href
  reactivate(q: { token: string }): Href
  profile(username: string): Href
  settings(): Href
  settingsSecurity(): Href
  newPlaybook(): Href
  playbook(id: string): Href
  playbookVersions(id: string, q?: { page?: number }): Href
  version(id: string): Href
}
```

`home()` with no argument still returns exactly `/`, so all six existing call sites are unaffected —
`login-form.tsx:56`, `signup-form.tsx:46`, `use-login.ts:36`, `use-signup.ts:37`,
`app/not-found.tsx:13`, `app/error.tsx:33` (`sign-out.ts:14` calls `routes.login`, not `home`). Page 1
never appears in a URL.

### 5.4 `api-paths.ts`

`CONTRACT_CHANGE:` seven entries covering eight operations.

```ts
export const apiPaths: {
  playbooks: ApiPath
  playbookList(q: { limit: number; offset: number }): ApiPath
  playbook(id: string): ApiPath                                    // GET and PATCH
  playbookDelete(id: string): ApiPath
  playbookVersions(id: string): ApiPath                            // POST, the mint
  playbookVersionList(id: string, q: { limit: number; offset: number }): ApiPath
  version(id: string): ApiPath
}
```

The query string is part of the `ApiPath` because `apiJson` builds the URL as
`env.apiBase + req.path` and has no query facility (`client.ts:81`).

---

## 6. The `(app)` layout and the topbar

### 6.1 `app/(app)/layout.tsx`

Server Component:

```
<RequireSession>
  <AppTopbar />
  <main id="content">{children}</main>
</RequireSession>
```

`RequireSession` renders `<SessionSkeleton/>` for `unknown`, replaces to `/login?next=<pathname>` for
`anonymous`, and renders children only for `authenticated` (`require-session.tsx:11-28`).
`app/(app)/not-found.tsx` renders the root 404's message inside this layout (`SPEC.md` §3.2).

### 6.2 `widgets/app-topbar`

> **Заменён ветвью `feature/github-shell`.** См. §4.2 (топбар полноэкранный) и §4.3 (сайдбар) в `REDESIGN_SPEC.md`. Документ не
> переписывается: этот раздел читать как историю того, что было построено, а не как действующий
> контракт.

`'use client'` — `usePathname()` for `aria-current`, plus two Radix menus.

| Element | Composition | Notes |
|---|---|---|
| Logo | `<Link href={routes.home()}>` + `<Logo size={28}/>` | **an always-visible in-app link out of the editor** — see §13.1 |
| Playbooks | `<Link variant="plain" href={routes.home()} aria-current={pathname === '/' ? 'page' : undefined}>` | **the second such link.** Not `UnderlineNav`: a one-item tab strip asserts a second tab exists |
| New playbook | `<Link href={routes.newPlaybook()}>` wrapping `<Button variant="primary" leadingIcon={<IconPlus/>}>` | **the third.** D17 |
| Account menu | `Menu` + `MenuTrigger` on a 20px `Avatar` | below |

```
Signed in as @handle       MenuLabel, not actionable; omitted entirely when username is null
─
Theme     ▸ System · Light · Dark      MenuRadioGroup, features/preferences
Language  ▸ English · Русский          MenuRadioGroup, features/preferences
─
Sign out  → signOut()                   features/session
```

No "Your profile", no "Settings": those routes are declared but not built, and `CLAUDE.md` hazard #3
forbids a link to a dead page. When `username` is null the label line disappears rather than rendering
`@null` (`SPEC.md` §7.3; and see §32.2 for why the null branch is reachable in the type at all).

---

## 7. Wire types, the API layer and the serialiser

### 7.1 Return shapes

Hand-typed in `features/playbooks/api/types.ts` from `openapi.json`'s **schemas**, per `SPEC.md` §16.

```ts
export type OsTargetValue = 'ubuntu' | 'debian' | 'alpine'

export type StepContextJson = {
  cwd?: string; env?: Record<string, string>; run_as?: string; umask?: string
}

export type PackagePayloadJson   = { module: 'package';   name: string; state: 'present' | 'absent' }
export type DirectoryPayloadJson = { module: 'directory'; path: string; state: 'present' | 'absent'
                                     mode: string; owner?: string }
export type CommandPayloadJson   = { module: 'command';   argv: string[] }
export type RawShellPayloadJson  = { module: 'raw_shell'; script: string }
export type StepPayloadJson = PackagePayloadJson | DirectoryPayloadJson
                            | CommandPayloadJson | RawShellPayloadJson

export type StepResponse = {
  index: number; hash_id: string; payload: StepPayloadJson; context: StepContextJson
}
export type VersionResponse = {
  id: string; playbook_id: string; version_number: number; os_target: string
  context: StepContextJson; revoked_at: string | null; created_at: string; steps: StepResponse[]
}
export type VersionSummaryResponse = {
  id: string; version_number: number; os_target: string; step_count: number
  revoked_at: string | null; created_at: string
}
export type PlaybookSummaryResponse = {
  id: string; title: string; default_os_target: string
  current_version: VersionSummaryResponse; created_at: string; updated_at: string
}
export type PlaybookResponse = PlaybookSummaryResponse & {
  default_context: StepContextJson
  current_version: VersionResponse
}
export type PageResponse<T> = { items: T[]; total: number; limit: number; offset: number }
export type PlaybookPageResponse = PageResponse<PlaybookSummaryResponse>
export type VersionPageResponse  = PageResponse<VersionSummaryResponse>
```

Step payloads come back **as stored**: defaults materialised, strings NFC. `StepResponse.context`
drops unset keys and is never null (`context.py:60-65`).

> **`os_target` is `string` inbound and `OsTargetValue` outbound.** A response carrying `alma` must
> render as text, not crash a `switch`. `asOsTarget(value)` narrows at the one place needing a narrow
> type. When it returns `null` the raw value is shown as read-only text beside the select, the select
> has no selection, and **pressing Publish is refused by the §9.1 mirror with a field error on the
> select** — never by a `disabled` attribute (§14.1). (Edge 18.)

### 7.2 Request shapes

```ts
export type StepRequest = { payload: StepPayloadJson; context?: StepContextJson }
export type NewPlaybookRequest = { title: string; os_target: OsTargetValue; steps: StepRequest[] }
export type NewVersionRequest  = { steps: StepRequest[]; os_target: OsTargetValue }
export type RenamePlaybookRequest = { title: string }
export type DeletePlaybookRequest = { confirm_title: string }
```

### 7.3 The API functions, and the one transport change

```ts
export function postPlaybook(body: NewPlaybookRequest): Promise<PlaybookResponse>
export function getPlaybooks(q: { limit: number; offset: number }): Promise<PlaybookPageResponse>
export function getPlaybook(id: string): Promise<PlaybookResponse>
export function patchPlaybook(id: string, body: RenamePlaybookRequest): Promise<PlaybookSummaryResponse>
export function postPlaybookDelete(id: string, body: DeletePlaybookRequest): Promise<void>
export function getVersions(id: string, q: { limit: number; offset: number }): Promise<VersionPageResponse>
export function postVersion(id: string, body: NewVersionRequest): Promise<VersionResponse>
export function getVersion(versionId: string): Promise<VersionResponse>
```

All `auth: 'required'`, all owner-only.

> **`CONTRACT_CHANGE:` `ApiRequest['method']` gains `'PATCH'`.** `client.ts:13` is
> `method?: 'GET' | 'POST' | 'DELETE'`, so the rename endpoint is **not expressible today**. The change
> is one union member; `send()` already passes `req.method` to `fetch` (`client.ts:73`) and attaches a
> body whenever `body !== undefined` (`:77`).
> **Compatibility:** additive. **Rollback:** remove the member and `patchPlaybook` with it.
> **This does not touch the 401 ladder, `refreshOnce()`, or `apiPaths.refresh`: no second code path to
> `/auth/refresh` is introduced anywhere in this spec** (`CLAUDE.md` hazard #1).

`postPlaybook` and `postVersion` pass `timeoutMs: 30_000`: a 1 MiB body on a slow uplink is
legitimately slow. `REFRESH_TIMEOUT_MS` is untouched — `SPEC.md` §6.6.4 marks it load-bearing.

### 7.4 The editor's step model

```ts
export type StepDraft = {
  key: string
  payload: StepPayloadDraft
  context: StepContextJson | null
  hashId: string | null
}
export type PackageDraft   = { module: 'package';   name: string; state: 'present' | 'absent' }
export type DirectoryDraft = { module: 'directory'; path: string; state: 'present' | 'absent'
                               mode: string; owner: string }
export type CommandDraft   = { module: 'command';   argv: ArgvDraft[] }
export type RawShellDraft  = { module: 'raw_shell'; script: string }
export type ArgvDraft = { key: string; value: string }
export type StepPayloadDraft = PackageDraft | DirectoryDraft | CommandDraft | RawShellDraft
```

`key` and `ArgvDraft.key` are `crypto.randomUUID()`, client-only, never serialised into a request and
never persisted (§13.1). `mode` and `owner` are `string` because an HTML control cannot hold
`undefined`; `''` means "not set" and is omitted on the wire (§7.5).

> **Neither `hash_id` nor an array index may be a React key (P-5).** Two identical steps are *one*
> stored action: they share a hash, and the version's primary key is `(version_id, step_index)`.
> **`argv` has the same problem one level down**: removing argument 1 of 3 with index keys makes React
> reuse a DOM node for a different argument, moving the caret and any pending IME composition into the
> wrong field. Index keys would also trip `suspicious/noArrayIndexKey` (`biome.json:33`), whose only
> escapes are a suppression comment — forbidden — or an override this spec does not add.

### 7.5 The serialiser

```ts
export function toPayloadJson(payload: StepPayloadDraft): StepPayloadJson
export function toStepRequest(step: StepDraft): StepRequest
export function fromStepResponse(step: StepResponse): StepDraft
```

| Module | Sent | Rule |
|---|---|---|
| `package` | `{module, name, state}` | `name` verbatim. `state` always sent: after canonicalisation `{name}` and `{name, state:'present'}` are the same bytes |
| `directory` | `{module, path, state}` + `mode` **iff non-empty** + `owner` **iff non-empty** | an empty string fails the server's pattern; omission lets the server materialise `mode: "0755"` and `owner: null`. Conditional spreads, because `exactOptionalPropertyTypes` forbids assigning `undefined` to an optional key |
| `command` | `{module, argv}` | `argv.map(a => a.value)` — **every element, in order, including empty ones after the first**: `foo ""` is legitimate (`modules.py:76-79`) |
| `raw_shell` | `{module, script}` | **verbatim. No trim, no normalise, no line-ending rewrite, no BOM strip.** A `<textarea>`'s API value is already LF-normalised by the HTML spec, so the server's CRLF rewrite (`modules.py:115`) is a no-op |
| any | `context` | omitted when `null` or all-absent; otherwise returned **exactly as received** |

`fromStepResponse` assigns a fresh `key` to the step and to every argv element.

> **The version-level `context` key is never sent.** Absent means *inherit the playbook default*; `{}`
> means *clear it* (`mint_version.py:54-57`). Since `point_at()` carries the minted version's context
> forward as the default, omitting the key reproduces the current context exactly. Sending `{}` would
> silently destroy a context this UI cannot display and therefore must not be able to delete (Q2).

### 7.6 Precondition: a partial move out of `features/auth`

`CONTRACT_CHANGE:` a refactor of shipped code, needed before anything else compiles.

| From | To | What moves |
|---|---|---|
| `features/auth/model/error-copy.ts` | `shared/lib/errors/error-copy.ts` | **the whole module.** `errorCopyKey` maps an envelope code to a message key — a property of the transport envelope, not of authentication |
| `features/auth/model/field-errors.ts` | `shared/lib/errors/field-errors.ts` | **only `DOMAIN_FIELD_KEYS` (`:4-11`) and its lookup**, as `domainFieldMessageKey(issue): string \| null`. **`applyFieldErrors` stays**: its signature takes `UseFormSetError<T>` (`:23-35`), §10.1 rejects RHF for this feature, and the fallbacks at `:16-20` are auth-form rules. The same test keeps `translate-field-error.ts` in the feature |
| `features/auth/model/translate-key.ts` | `shared/i18n/translate-key.ts` | **the whole module.** It imports only a `next-intl` type |

Blast radius: `error-copy` is imported by the auth forms and `translate-field-error.ts`;
`translate-key` by the same; `field-errors` by `use-signup.ts` only, which is unaffected because
`applyFieldErrors` does not move.

The same change extends both tables with the playbook codes **and with the missing `username_reserved`
entry** (§17.4, §32.1). Landing a knowingly incomplete table while relocating it guarantees a second
PR through the same file.

---

## 8. Data layer

### 8.1 Query keys

`CONTRACT_CHANGE:` four new entries; the page number is **last** so prefix invalidation works.

```ts
export const queryKeys = {
  session: ['session'] as const,
  deviceSessions: ['device-sessions'] as const,
  publicProfile: (username: string) => ['public-profile', username] as const,
  playbooks: (page: number) => ['playbooks', page] as const,
  playbook: (id: string) => ['playbook', id] as const,
  playbookVersions: (id: string, page: number) => ['playbook-versions', id, page] as const,
  version: (id: string) => ['version', id] as const,
}
```

### 8.2 Options

| Query | Departure from `createQueryClient()` | Why |
|---|---|---|
| `playbook(id)` | `staleTime: 0` | it is the editor's base snapshot and the input to every staleness judgement |
| `version(id)` | `staleTime: Infinity` | a version is immutable; its one mutable field is unreachable (P-7) |
| `playbooks(page)` | `placeholderData: keepPreviousData` | pagination that blanks on every click is worse than one stale frame under `aria-busy` |

### 8.3 Invalidation

| Mutation | On success |
|---|---|
| `postPlaybook` 201 | `setQueryData(playbook(id), response)`; invalidate `['playbooks']`; §13.4 T-13; `router.replace(routes.playbook(id))` |
| `postVersion` 201 | invalidate `playbook(id)`, `['playbook-versions', id]`, `['playbooks']`; set the base snapshot **from the mint response**; §13.4 T-13 or T-13a |
| `patchPlaybook` 200 | invalidate `playbook(id)`, `['playbooks']` |
| `postPlaybookDelete` 204 | `removeQueries(playbook(id))`, `removeQueries(['playbook-versions', id])`, invalidate `['playbooks']`; §13.4 T-17; `router.replace(routes.home())` |

> **Never hand-assemble a `PlaybookResponse` from a `VersionResponse`.** The mint answer has no
> `title`, no `updated_at`, no `default_context`. Invalidate. The one thing taken *from* it is the step
> array, because that is the post-canonicalisation form the next 409 comparison is made against.

---

## 9. Client-side validation — the partial mirror (D22)

### 9.1 Mirrored

| Rule | Bound | Source | Key |
|---|---|---|---|
| Title required | `title.trim().length >= 1` | `playbook_title.py:20-21` | `validation.required` |
| Title length | `title.trim().length <= 200` | `playbook_title.py:6,22` | `playbooks.validation.titleTooLong` |
| Steps, lower | `steps.length >= 1` | `openapi.json:268` | `playbooks.validation.stepsRequired` |
| Steps, upper | `steps.length <= 256` | `openapi.json:267` | `playbooks.validation.stepsTooMany` |
| `package.name` | non-empty | `openapi.json:336` | `validation.required` |
| `directory.path` | non-empty | required field | `validation.required` |
| `command.argv` | `argv.length >= 1` and `argv[0].value` non-empty | `openapi.json:36`, `modules.py:84-85` | `playbooks.validation.argvRequired` |
| `raw_shell.script` | not empty and not only whitespace | `modules.py:124-125` | `playbooks.validation.scriptRequired` |
| OS target | `asOsTarget(...) !== null` | `os_target.py:9-11` | `playbooks.editor.unknownOsTarget` |
| Body size | `requestByteLength(body) <= MAX_REQUEST_BYTES` | §9.3 | `playbooks.validation.bodyTooLarge` |

> **The script check measures a trimmed copy and stores the untrimmed original.**
> `script.trim() === ''` is a *predicate*; the value bound to the textarea and written into the request
> is never the trimmed copy. This is the only place the word "trim" may appear in this feature, and it
> appears in a comparison, never an assignment (CP-1).

Schemas live in `model/schemas.ts` as zod and run **on publish**: `mode: 'onSubmit'` is the repo
convention, and a red border on the second character of a package name is noise.

### 9.2 Deliberately not mirrored

The package-name pattern; every path rule; `mode`; `owner`/`run_as`; env-variable names; the 64 KiB
canonical payload bound; the 65 536-character script bound; the 4096-character argument bound; the
64-element argv bound. Each answers a precise 422 that §17 renders against the exact field. A second
copy of someone else's domain rules diverges silently (D22).

### 9.3 The body-size guard

```ts
export const MAX_REQUEST_BYTES = 1_048_576
export function requestByteLength(body: unknown): number
export function exceedsBodyLimit(body: unknown): boolean
```

`requestByteLength` is `byteLength(JSON.stringify(body))` — **exactly** what the middleware measures,
so the comparison is exact with no invented margin. The 413 branch of §17 is kept anyway: our constant
is a transcription (P-4).

---

## 10. The editor

One always-editable page for both modes (D14, D15). `/playbooks/new` differs only in having no server
snapshot, a title that is part of the create request, and `POST /playbooks` on publish.

### 10.1 Composition

```
<PlaybookEditor>
  <EditorToolbar>           Publish version · unsaved badge · Discard
                            (пара title/rename и меню переполнения уехали: `REDESIGN_SPEC.md`
                             §7.1 — переименование на `/settings`, история в вкладке «Версии»)
  <Flash> …                 set-aside banner · publish result · storage warning · removal undo
  <OsTargetField>           Select, three options (D11)
  <QuickAddLine>            Input + hint (D7, D21)
  <StepList>                ordered, drag context
    <StepRow>×n             grip · index · module badge · summary · actions menu
      <PackageFields|DirectoryFields|CommandFields|RawShellFields>
  <AddStepMenu>             Menu, four modules
  <DangerZone>              edit mode only (D12)
```

`EditorToolbar` is sticky, so Publish and the unsaved badge stay visible in a 256-step document.

**State is a `useReducer` over the draft, not react-hook-form.** Reasons: (a) a heterogeneous array
whose per-row shape follows a discriminant; (b) drag reordering, which `useFieldArray` handles only by
index; (c) the whole state is serialised to `localStorage` on a debounce; (d) server errors arrive
addressed by computed paths. Validation is still zod, over the assembled body, at publish. **RHF
remains the rule for ordinary forms**; the two single-field surfaces here use plain controlled state
validated by the same schemas (A-5).

### 10.2 Per-module field sets

Every field is wrapped in `Field`. Copy comes from `playbooks.fields.*`.

**`package`** — `name` (`Input`, `autoComplete="off"`, `spellCheck={false}`, required, no pattern
check) · `state` (`Select`: present/absent, default present).

**`directory`** — `path` (`Input monospace`, required, `placeholder="/etc/app"`, no path rules) ·
`state` (`Select`) · `mode` (`Input`, `inputMode="numeric"`, ~8ch; empty omits the key, help "Leave
empty for 0755.") · `owner` (`Input`; empty omits the key, help "Leave empty to keep the default
owner.").

**`command`** — **one `Field` per argument**, because `Field` clones exactly one child
(`field.tsx:47-49`):

| Row | Control | Notes |
|---|---|---|
| `argv[0]` | `Input monospace`, labelled "Program", its own `Field` | required and separately labelled: the server treats it specially — non-empty, no newline (`modules.py:84-87`) |
| `argv[i>0]` | `Input`, its own `Field` labelled "Argument {i}", with a remove `Button variant="invisible" size="small"` | keyed by `ArgvDraft.key` (§7.4); its own error slot, which §17.2's `argvIndex` addresses |
| — | "Add argument" `Button variant="invisible" size="small"` | appends `{key: randomUUID(), value: ''}` |

What you see is what is sent, **including an empty argument**; help text says so. The only client rule
is that `argv[0].value` is non-empty. There is no free-text "command line" box: splitting a string into
`argv` needs quoting rules, and a quoting language that is not the shell's is worse than none.

**`raw_shell`** — `script` (`Textarea monospace minRows={8}`, required-as-non-whitespace, **never
trimmed or normalised**). Its `Field description`, always visible, never dismissible, on **every**
`raw_shell` step (D10):

> `playbooks.editor.rawShellNotice` — en: "This script is not checked. Nothing on the platform reads
> it or validates it before it is stored." · ru: "Этот скрипт не проверяется. Ничто на платформе не
> читает и не проверяет его перед сохранением."

A fact about today with no promise about tomorrow: D5 forbids "coming soon". Being a `Field
description` it is in `aria-describedby` and is read with the field.

### 10.3 The step row

```
┌──────────────────────────────────────────────────────────────┐
│ ⠿  3   [package]  nginx                                [⋯]   │
├──────────────────────────────────────────────────────────────┤
│  …the module's fields…                                       │
└──────────────────────────────────────────────────────────────┘
```

- `⠿` is a real `<button>` labelled from `playbooks.editor.dragHandle`.
- The index is the 1-based position, recomputed each render, **display only**.
- The module `Badge tone="neutral"` names the module, so module is never carried by layout alone.
- The summary is `describeStep(step)`: `name` · `path` · `argv[0].value` · the first non-empty line of
  the script, truncated to 60 characters with the full value in `title`.
- Steps are **never collapsed** *в редакторе*: свёрнутый шаг прячет ошибку. Запрет **ограничен
  редактором** — читающая страница `/playbooks/[id]` не рисует ни одного поля и ни одной ошибки,
  поэтому там строки раскрываются на месте (`REDESIGN_SPEC.md` §6.2, R11). Virtualisation is out of
  scope.
- A step with a server field error gets `--borderColor-danger-emphasis`, the message on the exact
  field, and — for the first such step — `scrollIntoView({block:'center'})` plus focus.

### 10.4 Add, duplicate, remove

| Action | Surface | Behaviour |
|---|---|---|
| Add | `AddStepMenu` — four `MenuItem`s | appends an empty step, focuses its first field, `hashId: null` |
| Add (fast) | `QuickAddLine` (§11) | appends a `package` or `directory` step |
| Duplicate | row `⋯` | deep-copies `payload` and `context` with **fresh keys at both levels**, copies `hashId`, inserts immediately after |
| Remove | row `⋯` | immediate, with a one-level undo |
| Move up/down | row `⋯` | §12.1 |

**One-level undo for removal.** The last removed step and its index are kept in memory and rendered at
the top of the step list as `Flash tone="info"` with `describeStep` and an **Undo** button; cleared by
the next structural mutation, by a publish, and on unmount. Not a toast — `SPEC.md` §18 forbids a toast
system and this is an inline region (A-4).

### 10.5 The prohibition, stated once

Between the `raw_shell` textarea's `onChange` and the bytes in `fetch`'s body lie the reducer, the
draft serialiser, `localStorage` round-trips, the zod schema, `toPayloadJson` and `JSON.stringify`.
**None may alter the string.** Forbidden: `.trim()`, `.trimStart()`, `.trimEnd()`, `.normalize()`,
`.replace(/\s+/g, …)`, `.replace(/\r\n/g, '\n')`, a zod `.trim()` transform, a "strip the trailing
newline" tidy-up, and any `defaultValue` substituting for an empty string. `mode`, `owner`, argv values
and `name` are likewise sent as typed. The only string this feature trims is the **title**, because
`PlaybookTitle` strips it server-side and nothing hashes it.

---

## 11. The quick-add line (D7, D21)

### 11.1 The grammar, exactly

```
quickAdd := WS* keyword WS+ value WS*
keyword  := "package" | "directory"        ASCII, lower case, matched exactly
value    := any run of characters, taken verbatim once surrounding whitespace is removed
WS       := U+0020 | U+0009
```

`package nginx` → `{module:'package', name:'nginx', state:'present'}`.
`directory /etc/app` → `{module:'directory', path:'/etc/app', state:'present', mode:'', owner:''}`.
`directory /srv/my app` → `path` is `/srv/my app`: the remainder is **one** value, so there is nothing
to quote and nothing to escape. The value is not validated beyond being non-empty (D22).

### 11.2 Where it stops

| Input | Result |
|---|---|
| empty / whitespace | nothing happens; no step, no message, input kept |
| `command …`, `raw_shell …` | **refused.** `playbooks.editor.quickAddNotHere` — "`command` and `raw_shell` are added with **Add step**, so their fields can be shown." Input kept |
| unrecognised first word | **nothing added, nothing guessed.** `playbooks.editor.quickAddUnknown` — "Start with `package` or `directory`, or use Add step." Input kept |
| keyword with no value | `playbooks.editor.quickAddNeedsValue`. Input kept |
| multi-line paste | browsers collapse newlines into a single-line input; exactly one step per submit |

The input clears **only** on a successful append and keeps focus. Messages render in the `Field` error
slot, so the reserved line means nothing shifts.

> **Why two keywords.** D21 bounds the grammar to "module plus the main field" and both its examples
> are single-token. `command`'s main field is a vector, and any line→`argv` rule is a quoting language
> — the "language requiring documentation" D21 refuses. **A consequence the customer may not have
> seen: the quick-add covers two of the four modules, not four.**

`parseQuickAdd` is pure — no React, no i18n; it returns a discriminated result and the caller picks the
message key (§18).

---

## 12. Reordering (D20)

### 12.1 The button path

`Move up` / `Move down` are `MenuItem`s in each row's `⋯` menu, **omitted** — not disabled — on the
first and last row. The menu is keyboard reachable through its trigger, and Radix supplies focus
management, typeahead and `Escape`.

Six icons are added to `icon.tsx`, which currently exports **thirteen** (`icon.tsx:38-50`): `IconGrip`,
`IconPlus`, `IconTrash`, `IconCopy`, `IconArrowUp`, `IconArrowDown`.

### 12.2 The drag path and its keyboard story

Proposed: **two** packages, `@dnd-kit/core` and `@dnd-kit/sortable`, with `PointerSensor`,
`KeyboardSensor` and `verticalListSortingStrategy` — **Space to lift, ↑/↓ to move, Space to drop,
Escape to cancel**, plus a built-in announcer. `restrictToParentElement` is **not** used: it ships in a
third package and the vertical strategy inside a bounded container already keeps movement in the list.

Both packages are **pinned exactly** per `SPEC.md` §2.2; versions are resolved at install and recorded
in the PR. The bundle figure is roughly 10–12 kB gzipped and is **unverified** — measure at install.

> **Install-time gate (§24.4 checkpoint 2).** `@dnd-kit/core` 6.x declares a React peer range that
> **excludes React 19**, and this repo pins `react@19.2.8`. Before any drag code is written, install and
> check the peer resolution. If a release whose peers admit React 19 exists, pin it. If not, **do not
> `--force` or override the range**: drop to buttons-only, note it in `TESTS.md`, and re-open Q1.

Three requirements hold regardless of mechanism:

1. **Every move is announced** in one `aria-live="polite"` region under the step list, updated by drag
   **and** by the buttons: `playbooks.editor.moved`.
2. **Reduced motion.** Under `prefers-reduced-motion: reduce` transform transitions are dropped.
3. **The handle is a button**, focusable and labelled, never the whole row.

Reordering mutates only the order; every `key`, `payload`, `context` and `hashId` travels with its step.

---

## 13. The draft lifecycle (D4, D29, D30)

**r2 re-derived this section; r4 re-derives its entry point.** Each previous round fixed a defect and
created a state whose other transitions went unexamined, and every one of those defects lived in a
configuration the table *implied* but did not *enumerate*. §13.3 is therefore a cross-product of the
two keys' load-time configurations, and §13.4's transitions are derived from the cells rather than
appended to them.

### 13.1 Two keys, two roles

| Key | Role | Written by | Never written by |
|---|---|---|---|
| `sh:draft:<playbookId>` — the **active** slot | the working document, whenever it differs from the loaded server snapshot | the debounce (§13.5), the rebase on Restore (T-6, T-8) and on T-16b | — |
| `sh:draft:<playbookId>:deferred` — the **deferred** slot | at most one **set-aside** document: a draft the user chose not to apply, kept for a later decision | the deferral (T-7) and nothing else | **the debounce. Ever.** |

`<playbookId>` is the UUID, or the literal `new` for `/playbooks/new`. The deferred slot is never used
in create mode: there is no server version to be stale against.

**The set-aside document is normally in the deferred slot, and the hook reports which slot holds it**
as `setAsideSlot: 'deferred' | 'active' | null`. `'active'` is the quota fallback of §13.6 and is the
only configuration in which the working document is memory-only. Every rule below is written against
`setAsideSlot`, not against a hard-coded key, which is what keeps the fallback from being a second code
path.

> **The invariant the whole section derives from:**
> **every key that exists is either on screen or named by a visible control, and the debounce writes
> the active slot only when `setAsideSlot !== 'active'`.**
>
> r2 held the `staleDeferred` working document in memory only, so that it could not overwrite the
> set-aside draft; that was correct about the overwrite and wrong about navigation — `beforeunload`
> does not fire on App Router client navigation, and §6.2 puts three always-visible in-app links in
> the topbar plus a fourth in the editor's overflow menu (§15.2). r3 moved the set-aside document to
> its own slot and fixed that, but loaded the *server snapshot* in one configuration where the active
> key existed, leaving a document on disk that no control referenced and that the next keystroke
> overwrote. The invariant above is what §13.3 checks cell by cell.

```ts
export type DraftEnvelope = {
  schema: 1
  playbookId: string
  baseVersionNumber: number | null
  savedAt: number
  title: string | null
  osTarget: OsTargetValue
  steps: Array<{ payload: StepPayloadDraft; context: StepContextJson | null; hashId: string | null }>
}
```

Any envelope whose `schema` is not `1`, or which fails the zod parse, is deleted and treated as absent.
Client keys are **not** persisted; they are regenerated on load.

> **Why `title` is null for an existing playbook.** Renaming is `PATCH /playbooks/{id}`, which mints no
> version. On `/playbooks/{id}` the title is saved by its own action and is not part of the version
> draft: **"Publish version" does not save a rename, and a rename does not touch either slot.** On
> `/playbooks/new` the title is part of `NewPlaybookRequest` and is in the draft (Q5).

### 13.2 `dirty` is not "changed" (D23)

| Quantity | Computed by | Used for | Never used for |
|---|---|---|---|
| **`dirty`** | a shallow structural comparison of the in-memory document against the loaded server snapshot | persisting to the active slot, the unsaved badge, arming `beforeunload`, showing **Discard changes** | anything that gates Publish |
| **"unchanged"** | **the server only** — canonical NFC, defaults materialised, keys sorted, compared as a fingerprint (`mint_version.py:60-67`) | answering `409 version_unchanged` | — |

A false `dirty` costs one write and one publish that answers 409. A false "unchanged" computed on the
client costs a save the user believes they made.

### 13.3 Load: the eight configurations

On mount the editor reads both slots and the server snapshot. "Current" means the envelope's
`baseVersionNumber === server.current_version.version_number`.

The cross-product is 2 (active present/absent) × 2 (current/stale) × 2 (deferred present/absent) = 8
nominal cells. The two in which the active slot is **absent** collapse, because current/stale is
undefined there, leaving six real configurations; **L7** and **L8** cover the two situations the
cross-product cannot express — create mode, which has no staleness axis, and a corrupt envelope, which
is resolved before the cross-product is evaluated.

| Cell | Active | Current? | Deferred | Phase | Editor shows | Every existing key is referenced by |
|---|---|---|---|---|---|---|
| **L1** | absent | — | absent | `clean` | the server snapshot | nothing exists |
| **L2** | absent | — | present | `staleDeferred`, `setAsideSlot: 'deferred'` | the server snapshot | the banner offers the deferred slot |
| **L3** | present | **current** | absent | `dirty` | **the active slot** | the editor |
| **L4** | present | **current** | present | `staleDeferred`, `setAsideSlot: 'deferred'` | **the active slot** | the editor; the banner offers the deferred slot |
| **L5** | present | **stale** | absent | `stalePrompt` | the server snapshot | **the dialog** offers the active slot — a two-document choice |
| **L6** | present | **stale** | present | `staleDeferred`, `setAsideSlot: 'deferred'` | **the active slot** | the editor; the banner offers the deferred slot **and reports that the server has moved** |
| **L7** | create mode (`sh:draft:new`), no deferred slot exists | n/a | n/a | `dirty` if it parses, else `clean` | the active slot | the editor |
| **L8** | either envelope unparseable or `schema !== 1` | — | — | that slot is **deleted**, then the cell is recomputed over what remains | per the surviving cell | — |

**L6 is the cell r3 did not name, and the one F-r3-2 lived in.** r3's single prose row said the active
slot is loaded "if present **and current**", so in L6 it loaded the *server snapshot*: the working
document sat on disk referenced by nothing — the banner offers only the set-aside document — and the
first keystroke overwrote it through T-10. It is reachable without contrivance: defer (T-7), type
(T-10, base N), leave by any of the four in-app links, another client mints N+1, return.

**Why L6 shows the active slot and opens no dialog.** `stalePrompt` is a choice between exactly **two**
documents, and T-6/T-7 are its two exits, each assigning the editor from one of them. That is sound
only while the active slot *is* the in-memory document and no third document exists — true in L5,
false in L6. Rather than inventing a three-way dialog, L6 applies the rule T-16b already established:
**a version move is a fact to report, not a choice to force.** The working document is what the user
was last typing, so it goes on screen; the set-aside document keeps its banner; the move is added to
that banner; and the active slot stops being stale at the first keystroke, because T-10 writes
`baseVersionNumber := the loaded server version`.

**L5 versus L6, stated as the rule to implement:** the dialog opens **only** when the active slot is
stale **and** no set-aside document exists. In every other configuration in which a key is present, the
active slot is on screen.

### 13.4 The transition table

**Seven phases.** `loading` · `clean` · `dirty` · `stalePrompt` · `staleDeferred` · `publishing` ·
`deleted`. `staleDeferred` is the one phase carrying a second axis — a set-aside document exists, and
the working document may itself be clean or dirty — handled by the same rule as everywhere else, so it
needs no extra phases; T-10b is the only place that axis is observable.

Columns: **editor** = the in-memory working document after the transition · **active slot** ·
**deferred slot**. "unchanged" means the transition does not touch it.

| # | From | Event | To | Editor (in-memory) | Active slot | Deferred slot |
|---|---|---|---|---|---|---|
| T-1…T-8L | `loading` | the eight cells of §13.3 | per the cell | per the cell | per the cell | per the cell |
| T-6 | `stalePrompt` | **Restore my changes** | `dirty` | = the active slot's document | **rebased**: `baseVersionNumber := server version`, `savedAt := now` | unchanged |
| T-7 | `stalePrompt` | **Keep version N**, Escape, or Cancel | `staleDeferred`, **and `setAsideSlot := 'deferred'`** | = **server snapshot** | **moved to the deferred slot, then deleted** | **= the document that was in the active slot**, with `savedAt := now` (§13.7) |
| **T-7q** | `stalePrompt` | the same, but the deferred write is **refused by storage** (§13.6) | `staleDeferred`, **`setAsideSlot: 'active'`** | = **server snapshot**, held in memory from here on | **unchanged — it keeps the set-aside document in place** | absent |
| T-8 | `staleDeferred` | **Restore set-aside changes** — offered directly while the editor equals the snapshot, behind a `ConfirmDialog` once it does not (T-10b) | `dirty`, **and `setAsideSlot := null`** | = the set-aside document, read from `setAsideSlot` | written: that document, `baseVersionNumber := server version` | **deleted** when `setAsideSlot === 'deferred'`; n/a when it is `'active'` |
| T-9 | `staleDeferred`, `setAsideSlot: 'deferred'` | **Discard set-aside changes** → confirm | `clean` or `dirty`, per the editor, **and `setAsideSlot := null`** | unchanged | pending write flushed | **deleted** |
| **T-9q** | `staleDeferred`, `setAsideSlot: 'active'` | the same | `clean` or `dirty`, per the editor, **and `setAsideSlot := null`** | unchanged | **deleted, with no flush first** — flushing into the key the same transition deletes is a write no one can read | n/a |
| T-10 | `clean` · `dirty` · `staleDeferred` | any edit | `dirty`, or `staleDeferred` if it was | unchanged (it *is* the edit) | written, debounced, `baseVersionNumber := the loaded server version` — **unless `setAsideSlot === 'active'`, in which case no write occurs** | **unchanged — the debounce never touches it** |
| T-10b | `staleDeferred` | the editor diverges from the snapshot for the first time | `staleDeferred` | unchanged | as T-10 | unchanged; the banner's Restore gains a confirm step, and under `setAsideSlot: 'active'` the banner's memory-only warning is shown (§13.6) |
| T-11 | `dirty` | **Discard changes** → `ConfirmDialog` confirmed | `clean` | = server snapshot | pending write **cancelled**; **deleted** | unchanged |
| T-12 | `clean` · `dirty` · `staleDeferred` | Publish pressed | `publishing` | frozen | pending write **flushed synchronously** (§13.5) | unchanged |
| T-13 | `publishing` (from `clean`/`dirty`) | **201** | `clean` | = response snapshot | pending write cancelled; **deleted** | absent already |
| T-13a | `publishing` (from `staleDeferred`) | **201** | `staleDeferred` | = response snapshot | pending write cancelled; **deleted** when `setAsideSlot === 'deferred'`; **kept** when it is `'active'`, because it then holds the set-aside document | **kept** (A-9). `Flash`: `playbooks.draft.keptAfterPublish` |
| T-14 | `publishing` | **409 `version_unchanged`** | back to the phase it came from | unchanged | **unchanged — exact, because T-12 flushed** | unchanged |
| T-15 | `publishing` | 413 · 422 · 403 · 404 · 5xx · network | back to the phase it came from | unchanged | **unchanged — exact** | unchanged |
| T-16 | `publishing` (from `clean`/`dirty`) | the pre-publish refetch shows the server version moved (§14.1 step 4) | `stalePrompt` | = **the newly fetched snapshot**; the loaded snapshot is replaced | **unchanged — not rebased.** The dialog reads its base to say "based on version {n}" | absent already |
| **T-16b** | `publishing` (from `staleDeferred`) | the same detection | **`staleDeferred` — no dialog opens** | **unchanged.** The loaded snapshot is replaced and `dirty` recomputed | **rebased to the newly loaded version** (`baseVersionNumber := new version`, `savedAt := now`), so the active slot is current by construction and L6 cannot arise from this path. Skipped when `setAsideSlot === 'active'` | unchanged; the banner gains `playbooks.draft.serverMoved` and **takes focus** (A11Y-10) |
| T-17 | any | delete succeeds (204) | `deleted` | irrelevant; navigating to `/` | pending write cancelled; **deleted** | **deleted** |
| T-18 | `clean` · `dirty` · `staleDeferred` | arrival from "Use as a base" (§16.3) | `dirty` | = the chosen version's steps | written with the **playbook's current** version number as base (§16.3 confirms first if it would replace) | unchanged |
| **N-1** | — | **the 30-day prune** (§13.6), running on `/`, outside any editor | not a transition | — | **deleted** when older than `DRAFT_MAX_AGE_MS` | **deleted** on the same condition |

**Why T-16 and T-16b differ in two ways.** T-16 opens the dialog and does **not** rebase, because the
active slot is the document the dialog is offering and its base is what the dialog quotes. T-16b opens
nothing and **does** rebase, because the active slot is the on-screen working document and leaving it
stamped with a superseded version is precisely what produced L6 with no second session involved.

> **The invariant, restated so it is checkable against the table above: no transition assigns the
> editor from a document that is not on disk or in memory and on screen, and every deletion of a key
> falls into one of five causes** — an explicit user action (T-9, T-9q, T-11, T-17); a 201 that published
> that document (T-13, T-13a's active slot); a move into the other slot (T-7); an unparseable envelope
> (L8); or the age-based prune (N-1), which runs outside the editor and is bounded by §13.6's rule that
> T-7 refreshes `savedAt`. Escape appears once, in T-7/T-7q, and both preserve.

### 13.5 Writes: when to debounce, flush, and cancel

- **Debounce 400 ms** after the last edit, to the **active slot only**, and only while
  `setAsideSlot !== 'active'`.
- **Flush** — write synchronously, then clear the timer — on `visibilitychange` → `hidden`, on
  `pagehide`, on **entering `publishing`** (T-12), and **on unmount of the editor component** — and,
  exactly as the debounce above, **only while `setAsideSlot !== 'active'`**.
- **The guard lives inside one function, not at the call sites.** Flush has four callers and the
  debounce has one; a single `flushActiveSlot()` that checks `setAsideSlot` itself is the only shape
  in which the two cannot drift apart. They already did once: the unmount flush and the quota
  fallback were specified in the same revision, the guard was written on the debounce bullet alone,
  and the result was that clicking the topbar logo overwrote the set-aside document with the working
  one and lost it without a trace.
- **Cancel** — clear the timer without writing — only at the three points where the key is deleted in
  the same transition: **201** (T-13, T-13a), **delete** (T-17), **Discard changes** (T-11).

> **Why flush and not cancel on `publishing`.** `publishing` has five exits and only one deletes
> anything. Cancelling on entry discards the last ≤400 ms of typing, and T-16 then replaces the editor
> with the server snapshot, so those keystrokes exist nowhere. Cancelling *after* the refetch leaves a
> timer that fires 400 ms later and writes over the document the dialog is asking about. Flushing on
> entry is exact on T-14, T-15, T-16 and T-16b, and still closes the original interleaving, because
> **no timer remains pending** when T-13 deletes the key.

> **Why flush on unmount.** Next's App Router unmounts the editor on client navigation, which fires
> neither `visibilitychange` nor `pagehide`; without an unmount flush the last ≤400 ms of typing is
> lost by clicking the topbar logo. `localStorage` is synchronous, so a flush in an effect cleanup
> completes before the navigation commits. React 19 StrictMode double-invokes cleanups in development;
> a flush is idempotent — it writes the current state **of the active slot, and only when that slot
> holds the working document** — so the extra call is harmless.
- `beforeunload` is armed whenever the in-memory document differs from the loaded server snapshot —
  `dirty`, and `staleDeferred` past T-10b — **and unconditionally whenever `setAsideSlot === 'active'`**,
  because the working document is then memory-only (§13.6).
- **In-app navigation is not intercepted.** Next 16 offers no navigation-blocking API this repo already
  uses, and patching history is a known source of stuck navigations. With the unmount flush and the two
  slots, **every document that is not on screen is on disk — except in the quota fallback**, where the
  banner says so in as many words. That qualification is the whole of what Q3 is now closed subject to.

### 13.6 Failure modes of storage

| Failure | Behaviour |
|---|---|
| `localStorage` unavailable | feature-detected once (write-read-delete in a try/catch). Editing works; one `Flash tone="warning"` says changes cannot be kept on this device; `beforeunload` stays armed. **The stale-draft machinery is inert**: with no keys there is nothing to be stale, so `stalePrompt` is unreachable and T-7q cannot arise |
| **`QuotaExceededError` on the T-7 deferral** | **T-7q.** The move is abandoned, the active slot is left exactly where it is and **plays the set-aside role in place** (`setAsideSlot: 'active'`), the editor shows the server snapshot and holds every later edit in memory, `beforeunload` is armed unconditionally, and the banner says: this device is out of storage, so the newer work is being kept in memory and will be lost if you leave the page. **While the fallback is in force no write to the active slot occurs from any path** — not the debounce, not any of the four flush callers, not the T-16b rebase, not T-13a; the slot holds the set-aside document and nothing may touch it until T-8 restores it or T-9q discards it. **T-7 therefore never fails and the dialog always has an exit** — r3 refused the deferral and kept the dialog open, but Escape, Cancel and "Keep version N" are all T-7 and the only other exit, T-6, is itself a write that fails identically, so the modal became a control that could not work (`CLAUDE.md` hazard #3) |
| `QuotaExceededError` on an **active** write in any other phase | the warning is raised when it happens and **latched**, so it is not retried on every keystroke; editing continues and `beforeunload` stays armed. The active slot may now hold an **earlier** copy of the same document, so the next load restores what did persist rather than what was last on screen. That is stated in the warning and in edge 7, and it is preferred to deleting the key, which would lose more |
| Corrupt JSON, `schema !== 1`, failed parse | that slot deleted, treated as absent (L8) |
| Orphaned keys | `pruneExpiredDrafts()` removes every `sh:draft:` key — **both suffixes** — whose `savedAt` is older than **30 days** (N-1). Called from `PlaybookList`'s mount effect behind a module-level once-per-document flag, **not** from `app/(app)/page.tsx`, which is a Server Component; **not** exported from the feature index. Age is the only safe predicate: absence from a paginated page is not evidence of deletion. Because **T-7 refreshes `savedAt`** (§13.7), a document cannot be pruned on the strength of when it was last *edited* while a banner is still offering it |
| Two tabs on one playbook | last write to a slot wins; `storage` events are deliberately not consumed. The real protection is server-side (P-2) |

### 13.7 What each write carries

Complete, one row per transition that touches disk.

| Transition | Active slot | Deferred slot |
|---|---|---|
| T-6 Restore from the dialog | `baseVersionNumber :=` **server's current**; `savedAt := now` | no write |
| T-7 Defer | deleted | **`baseVersionNumber`** preserved verbatim — it is evidence of what the set-aside document was written against — and **`savedAt := now`**, because deferral is itself an act of keeping, and a document last edited 25 days ago must not be pruned five days later while its banner is on screen |
| **T-7q** Defer refused by storage | **no write** — the existing envelope is left untouched and reinterpreted as the set-aside document | no write |
| T-8 Restore from the banner | `baseVersionNumber :=` **server's current**; `savedAt := now` | deleted (or n/a under `setAsideSlot: 'active'`) |
| T-9 Discard set-aside | flush carries the loaded server version | deleted |
| **T-9q** Discard under the fallback | **deleted**, not flushed | n/a |
| T-10 / T-10b edit | the **loaded** server version; `savedAt := now`. **No write at all when `setAsideSlot === 'active'`** | **no write** |
| T-11 Discard changes | cancelled, then deleted | no write |
| T-12 Publish pressed | flush carries the loaded server version. **No write at all when `setAsideSlot === 'active'`**, as on T-10 and T-16b | **no write** |
| T-13 201 | cancelled, then deleted | no write |
| T-13a 201 from `staleDeferred` | cancelled, then deleted — **except** under `setAsideSlot: 'active'`, where it is kept untouched | **no write**; it keeps the base and `savedAt` it was deferred with |
| T-14 409 | **no write** — the T-12 flush already made it exact | **no write** |
| T-15 other failure | **no write**, same reason | **no write** |
| T-16 version move, from `clean`/`dirty` | **no write — deliberately not rebased** (the dialog quotes its base) | **no write** |
| **T-16b** version move, from `staleDeferred` | **rebased**: `baseVersionNumber := the newly loaded version`, `savedAt := now`. Skipped under `setAsideSlot: 'active'`, where no active write may occur | **no write** |
| T-17 delete | cancelled, then deleted | deleted |
| T-18 Use as a base | the **playbook's current** number, not the source version's | no write |
| N-1 prune | deletes by age; writes nothing | same |
| `mode="create"` | `baseVersionNumber: null` | n/a |

---

## 14. Publish, rename, delete

### 14.1 Publish (D8, D23, D30)

Labelled **"Publish version"**, never "Save" (D8). **Never disabled on a judgement about whether
anything changed** (D23); the only gate is the in-flight mutation, through `loading`, which `Button`
renders as `aria-disabled` + `aria-busy` and guards in its click handler
(`button.tsx:52,58-63,69-70`).

```
1  run the §9.1 mirror. Failure → field errors; nothing is sent
2  assemble the body and measure it (§9.3). Over the limit → local message; nothing is sent
3  enter `publishing` (T-12): FLUSH the pending draft write synchronously — do not cancel it
4  refetch GET /playbooks/{id}
     version_number moved?  from clean/dirty    → T-16,  stalePrompt
                            from staleDeferred  → T-16b, banner takes focus, active slot rebased
     either way: replace the loaded snapshot and stop; nothing is published this press
5  POST /playbooks/{id}/versions { steps, os_target }
6  201 → §8.3 invalidation, T-13 or T-13a, Flash playbooks.publish.published
   409 → Flash tone="info" playbooks.publish.unchanged, both slots untouched, button still enabled
   else → §17, both slots untouched
```

`mode="create"` is the same without step 4, posting `NewPlaybookRequest`.

> **Step 4 exists because the mint carries no concurrency token (P-2).** Without it D29's promise holds
> only at mount. It narrows the window from the lifetime of the page to one round trip; it cannot close
> it, and that residual is why P-2 is filed as a backend ask.

> **`409` is not an error.** The mutation's `onError` branches on `error.code === 'version_unchanged'`
> **before** calling `errorCopyKey`, and `version_unchanged` is deliberately **absent** from
> `CODE_KEYS` (§17.4).

### 14.2 Rename (edit mode only)

The toolbar title is an `Input` with its own **Rename** button, shown only when the value differs from
the loaded title, plus Escape to revert. `PATCH /playbooks/{id} {title}` (§7.3). Help text while
editing: `playbooks.editor.renameIsSeparate` — "Renaming is saved on its own and does not publish a
version."

### 14.3 Delete (D12)

**Only** in the editor's `DangerZone`. `DeletePlaybookDialog` composes `ConfirmDialog`
(`tone="danger"`) with an `Input` child so initial focus lands on the field
(`confirm-dialog.tsx:45-51`), and with `confirmDisabled` (§4.2) bound to the title comparison. The body
lists: every version of this playbook is revoked, permanently; there is no undo; type the title exactly
to confirm. It does **not** mention pull URLs, `curl` or running anything (D5).

The client compares `input.trim() === title`, the same comparison the server makes
(`edit_playbook.py:77`). On 204: §8.3's invalidation, T-17 (**both** slots deleted), and
`router.replace(routes.home())` with a success Flash.

---

## 15. The list (`/`) — D19, D25

> **Заменён ветвью `feature/github-shell`.** См. §8.1 (строки в одной рамке) и §4.3 в `REDESIGN_SPEC.md`. Документ не
> переписывается: этот раздел читать как историю того, что было построено, а не как действующий
> контракт.

### 15.1 Layout

Cards in one column, 20 per page, numbered pagination. Header: "Playbooks" and the total count.

### 15.2 The card

```
┌──────────────────────────────────────────────────────────────┐
│ Nginx on a fresh box                                         │  ← Link → /playbooks/{id}
│ Version 7 · 12 steps · Ubuntu (default) · updated 2 hours ago│
└──────────────────────────────────────────────────────────────┘
```

Title (the whole card is one link) · `current_version.version_number` · `current_version.step_count`,
ICU-pluralised · `default_os_target` labelled "(default)" (**D11**) · `updated_at` via
`formatRelative`, absolute in `title`.

**No author** (D25): the field does not exist and the list is owner-only. The ask is P-1. **No
`revoked_at`** (D28). **No delete** (§14.3). The editor's own **version-history link** —
`routes.playbookVersions(id)`, rendered in the editor toolbar's overflow menu — is the fourth
always-visible in-app link out of a dirty editor, counted in §13.1's reasoning.

### 15.3 Empty state

`Panel`, the explainer, one primary "New playbook" button.

> en: "A playbook is an ordered list of typed steps describing how a server should be set up:
> packages, directories, commands and shell snippets. Every time you publish, the list is stored as an
> immutable version you can come back to."
>
> ru: **translated, not transliterated**, and subject to the same rule — the noun phrasing carries
> over. "…пакеты, каталоги, команды и shell-фрагменты…" is fine; anything built on `выполн…` or
> `запуст…` is not.

It does not say what a playbook will one day *do*: no `curl`, no "run", no "pull" (D5, CP-6).

**The modules are named as nouns, not as actions, and that is not a dodge of the CP-6 regex.** The
steps are a description of *desired state*, not a script — that is the whole reason one of them
compiles to both `apt` and `apk`. Phrasing them as "run this command" would describe the compiled
output, which does not exist, and would need CP-6 to carve out an exception. A guard that exists to
stop the product claiming a capability it lacks is worth more without exceptions than with one, and
the noun phrasing is the more accurate copy anyway.

### 15.4 Pagination

`Pagination` renders first · previous · numbered pages · next · last as `Link`s to
`routes.home({page})`, `aria-current="page"` on the current one, the group in a `<nav aria-label>`.
`PLAYBOOK_PAGE_SIZE = 20`; `offset = (page - 1) * 20`.

---

## 16. Versions

> **Заменён ветвью `feature/github-shell`.** См. §8.2 и §8.3 (пара версий под плейбуком) в `REDESIGN_SPEC.md`. Документ не
> переписывается: этот раздел читать как историю того, что было построено, а не как действующий
> контракт.

### 16.1 `/playbooks/[id]/versions` — history (D6)

A separate route, never a dropdown. Back link to the editor, then rows newest first, 20 per page.

| Column | Source |
|---|---|
| Version | `version_number`, with `Badge tone="accent"` "current" on the one matching the playbook's `current_version.id` |
| Steps | `step_count` |
| OS | `os_target`, **not** labelled "default" (D11: on a version it is frozen) |
| Created | `created_at`, relative, absolute in `title` |
| — | `Link` "Open" → `routes.version(id)` |

Knowing which row is current needs the playbook, so this page also reads `queryKeys.playbook(id)`.

**`revoked_at` is not rendered here** (D28): within a reachable playbook it is always null (P-7).

### 16.2 `/versions/[id]` — the frozen version (D24, D28)

Read-only. Header: "Version {n}", `created_at` absolute, `os_target`, `step_count`. Then the version
`context` if non-empty, as a read-only key/value list. Then the steps through `ReadOnlyStep`: index,
module badge, payload fields as labelled text (monospace for paths, argv and scripts), per-step context
if non-empty, and the `hash_id` — до ветви `feature/github-shell` **единственное место, где `hash_id` показан** (D24); R6 добавляет второе, читающую страницу (`REDESIGN_SPEC.md` §6.2) — first 12
characters in monospace, full value in `title`.

Actions: **Use as a base** (§16.3) and a link back to the history.

`revoked_at` non-null → `Flash tone="warning"`: "This version was revoked on {date}." Nothing about
what revocation means for delivery (D5). **The branch is unreachable through today's API** (P-7); it is
a conditional rendering of a data field, not a control.

### 16.3 "Use as a base" (D16)

```
1  ensureQueryData(playbook(version.playbook_id))        — for its CURRENT version number
2  would this replace a document?  ConfirmDialog naming what it replaces:
     an active draft  → "You have unsaved changes for this playbook. Replace them with version {n}?"
     a set-aside one  → left alone; the deferred slot is never touched by this action
3  write the ACTIVE slot:
     steps := this version's steps · osTarget := this version's os_target
     baseVersionNumber := the PLAYBOOK'S CURRENT version number, not this version's
4  router.push(routes.playbook(playbookId))   → the editor arrives at T-18
```

> **Step 3's stamp is the subtle one.** The base records *what the draft will be published on top of*,
> not where its content came from. Stamping the source version's number would make the editor report
> "the server has moved on" every time — a false alarm generated by the feature itself.

---

## 17. Error mapping

### 17.1 Handled before this feature sees them

| Case | Owner |
|---|---|
| 401 on any of the eight | `SPEC.md` §6.7's ladder. **This feature adds no 401 handling** |
| `refresh_abandoned`, `network`, `timeout`, `malformed_response` | `errorCopyKey` |
| 429 | **not reachable**: throttling is applied to auth routes only |

### 17.2 The field-path parser

```ts
export type StepFieldPath = {
  stepIndex: number
  module: StepModule | null
  field: string | null
  argvIndex: number | null
}
export function parseStepFieldPath(field: string): StepFieldPath | null
```

```
steps                                 → null (array-level; §17.3)
steps.<i>                             → { stepIndex:i, module:null, field:null, argvIndex:null }
steps.<i>.payload                     → union tag rejected: module null
steps.<i>.payload.<module>.<field>    → the normal case
steps.<i>.payload.command.argv.<n>    → argvIndex:n, addressing that argument's own Field (§10.2)
steps.<i>.context.<key>               → field 'context.<key>'
anything else                         → null
```

**`steps.0.payload.raw_shell.script`, never `steps.0.payload.script`.**

### 17.3 The table

Targets: **F** form-level `Flash` · **S** the named step's named field · **T** the title field ·
**C** the delete dialog's confirm field · **P** a whole-page panel · **N** `notFound()`.

| Status | `code` | `fields` | Where | Rendering |
|---|---|---|---|---|
| 201/200/204 | — | — | — | §14 |
| **409** | `version_unchanged` | absent | F | `Flash tone="info"`, `playbooks.publish.unchanged`. Both slots untouched. Not an error (D9, D30) |
| **413** | `payload_too_large` | **absent — the server never looked at a step** | F | `playbooks.publish.tooLarge`. **No step is highlighted, because none is named** |
| 422 | `validation_error` | `steps` / `too_short` | F | `playbooks.validation.stepsRequired`. **Not** a playbook code |
| 422 | `validation_error` | `steps` / `too_long` | F | `playbooks.validation.stepsTooMany` |
| 422 | `validation_error` | `steps.<i>.payload.<mod>.<f>` | S | our key when we have one, else the server's message (§17.5). First offending step scrolled into view and focused |
| 422 | `validation_error` | `steps.<i>.payload` / `union_tag_invalid` | S | `playbooks.errors.unknownModule` |
| 422 | `validation_error` | `title` | T | create → the title field; rename → the toolbar field |
| 422 | `validation_error` | `playbook_id` / `version_id` | N | a malformed UUID is a bad URL, not a form error |
| 422 | `validation_error` | `limit` / `offset` | P | our bug; the generic list error panel |
| **422** | `step_payload_too_large` | `steps`, **no index** | F | `playbooks.errors.stepPayloadTooLarge` — "One step is larger than 64 KiB once stored. The server does not say which one." **No step is guessed at** (P-3) |
| 422 | `invalid_os_target` | `os_target` | the select | `playbooks.errors.invalidOsTarget` |
| 422 | `invalid_playbook_title` | `title` | T | `playbooks.errors.invalidPlaybookTitle` |
| 422 | `confirmation_mismatch` | `confirm_title` | C | `playbooks.errors.confirmationMismatch`; the dialog stays open, the field keeps focus |
| **403** | `forbidden` | absent | P | `playbooks.errors.notYours` + link to `/`. **Deliberately not a 404** |
| **404** | `playbook_not_found` / `version_not_found` / `not_found` | absent | N or P | first load → `notFound()`. On a **mutation** → `playbooks.errors.gone` panel + link to `/`, and **both slots are left alone** |
| 500 | `internal_error` | absent | F or P | `errors.unknown` + Retry |

**Defensive, not declared.** `503 service_unavailable` is **not** declared by any playbook route
(`responses.py:14-35`). The envelope permits it, `errorCopyKey` maps it, and no branch is written.
`status: 0` comes from the transport: `errors.network` / `errors.timeout` with Retry — except on
publish, where a timeout is ambiguous: `playbooks.publish.timeout` — "We did not get an answer. Reload
to see whether the version was published before trying again." Both slots are kept (T-15).

### 17.4 `CODE_KEYS` and `DOMAIN_FIELD_KEYS` additions

```
CODE_KEYS
  playbook_not_found      → errors.not_found
  version_not_found       → errors.not_found
  invalid_os_target       → playbooks.errors.invalidOsTarget
  invalid_playbook_title  → playbooks.errors.invalidPlaybookTitle
  confirmation_mismatch   → playbooks.errors.confirmationMismatch
  step_payload_too_large  → playbooks.errors.stepPayloadTooLarge
  username_reserved       → errors.username_reserved            ← §32.1, fixed here

DOMAIN_FIELD_KEYS
  username_reserved       → errors.username_reserved            ← §32.1
```

`version_unchanged` is deliberately absent (§14.1).

### 17.5 The rule for server-supplied English (D18)

1. Envelope code in `CODE_KEYS` → our copy, both locales.
2. Field-issue code resolved by `domainFieldMessageKey(issue)` (§7.6) → our copy, both locales.
3. Otherwise, if the issue names a field this UI renders → **the server's `message`, verbatim**. The
   only place server English appears, because D22 forbids owning a second copy of rules like "A
   directory path may not contain a '.' or '..' segment."
4. Otherwise → `errors.validation_error` at form level.

```ts
export function serverFieldMessage(issue: FieldIssue): string
```

Strips one leading `"Value error, "` (pydantic's artefact). When the app locale is not `en` the element
carries `lang="en"`.

---

## 18. Function signatures

In the style of `SPEC.md` §15. **The annotations in these blocks — and in every code block in this
document — are prose for the reader. `CLAUDE.md` forbids comments in files absolutely; none is to be
transcribed into source.**

```ts
// shared/config/constants.ts
export const MAX_REQUEST_BYTES: number          // 1_048_576, mirrors the monolith body cap (P-4)
export const MAX_STEPS_PER_VERSION: number      // 256
export const MAX_TITLE_LENGTH: number           // 200
export const PLAYBOOK_PAGE_SIZE: number         // 20
export const DRAFT_KEY_PREFIX: string           // 'sh:draft:'
export const DRAFT_DEFERRED_SUFFIX: string      // ':deferred'
export const DRAFT_DEBOUNCE_MS: number          // 400
export const DRAFT_MAX_AGE_MS: number           // 30 days

// shared/lib/http/client.ts — the one transport change (§7.3)
export type ApiRequest = { /* … */ method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; /* … */ }

// shared/lib/errors/field-errors.ts — moved lookup (§7.6)
export function domainFieldMessageKey(issue: FieldIssue): string | null

// shared/ui
export type TextareaProps = /* §4.2 */;  export type SelectProps = /* §4.2 */
export type InputProps = /* existing */ & { monospace?: boolean }
export type ConfirmDialogProps = /* existing */ & { confirmDisabled?: boolean }

// features/playbooks/model/os-target.ts
export const OS_TARGETS: readonly OsTargetValue[]
export function asOsTarget(value: string): OsTargetValue | null

// features/playbooks/model/step-draft.ts
export function newStepDraft(module: StepModule): StepDraft
export function duplicateStepDraft(step: StepDraft): StepDraft      // fresh keys at both levels
export function moveStep(steps: readonly StepDraft[], from: number, to: number): StepDraft[]
export function newArgvDraft(value?: string): ArgvDraft

// features/playbooks/model/step-serialise.ts
export function toPayloadJson(payload: StepPayloadDraft): StepPayloadJson
export function toStepRequest(step: StepDraft): StepRequest
export function fromStepResponse(step: StepResponse): StepDraft
export function toNewPlaybookRequest(state: EditorState): NewPlaybookRequest
export function toNewVersionRequest(state: EditorState): NewVersionRequest

// features/playbooks/model/describe-step.ts
export function describeStep(step: StepDraft | StepResponse): string

// features/playbooks/model/quick-add.ts
export type QuickAddResult =
  | { kind: 'empty' }
  | { kind: 'step'; step: StepDraft }
  | { kind: 'unknown-keyword' }
  | { kind: 'wrong-surface'; keyword: 'command' | 'raw_shell' }
  | { kind: 'missing-value'; keyword: 'package' | 'directory' }
export function parseQuickAdd(line: string): QuickAddResult

// features/playbooks/model/step-field-path.ts
export function parseStepFieldPath(field: string): StepFieldPath | null

// features/playbooks/model/body-size.ts
export function requestByteLength(body: unknown): number
export function exceedsBodyLimit(body: unknown): boolean

// features/playbooks/model/draft-storage.ts — two slots (§13.1)
export type DraftSlot = 'active' | 'deferred'
export function readDraft(playbookId: string, slot: DraftSlot): DraftEnvelope | null
export function writeDraft(envelope: DraftEnvelope, slot: DraftSlot): { stored: boolean }
export function moveActiveToDeferred(playbookId: string): { stored: boolean }   // T-7; false → T-7q
export function flushActiveSlot(playbookId: string): void                       // §13.5
export function cancelPendingDraftWrite(playbookId: string): void               // §13.5
export function clearDraft(playbookId: string, slot: DraftSlot): void           // cancels, then removes
export function pruneExpiredDrafts(now?: number): void                          // N-1; not in index.ts
export function isDraftStorageAvailable(): boolean

// features/playbooks/model/use-playbook-draft.ts
export type DraftPhase = 'loading' | 'clean' | 'dirty' | 'stalePrompt' | 'staleDeferred'
                       | 'publishing' | 'deleted'
export type LoadCell = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7' | 'L8'
export type EditorState = { title: string; osTarget: OsTargetValue | null; steps: StepDraft[] }
export type EditorAction =
  | { type: 'setTitle'; value: string }
  | { type: 'setOsTarget'; value: OsTargetValue }
  | { type: 'addStep'; module: StepModule }
  | { type: 'quickAdd'; step: StepDraft }
  | { type: 'duplicateStep'; key: string }
  | { type: 'removeStep'; key: string }
  | { type: 'undoRemove' }
  | { type: 'moveStep'; key: string; to: number }
  | { type: 'patchPayload'; key: string; patch: Partial<StepPayloadDraft> }
  | { type: 'setArgvValue'; key: string; argvKey: string; value: string }
  | { type: 'addArgv'; key: string }
  | { type: 'removeArgv'; key: string; argvKey: string }
  | { type: 'replaceAll'; state: EditorState }
export function usePlaybookDraft(args: {
  mode: 'create' | 'edit'
  playbookId: string | null
  server: PlaybookResponse | null
}): {
  phase: DraftPhase
  loadedAs: LoadCell | null                // §13.3; null until the first load resolves
  state: EditorState
  dirty: boolean
  setAside: DraftEnvelope | null           // drives the banner
  setAsideSlot: DraftSlot | null           // 'active' is the quota fallback, T-7q
  serverMovedWhileDeferred: boolean        // T-16b
  storageAvailable: boolean
  storageRefusedWrite: boolean             // the latch of §13.6
  dispatch: (action: EditorAction) => void
  restoreStaleDraft(): void                // T-6
  deferStaleDraft(): void                  // T-7, falling back to T-7q; never rejects
  restoreSetAside(): void                  // T-8
  discardSetAside(): void                  // T-9 / T-9q
  discardChanges(): void                   // T-11
  onPublishStarted(): void                 // T-12 — calls flushActiveSlot, does not cancel
  onServerMoved(next: PlaybookResponse): void        // T-16 / T-16b
  onPublished(next: { steps: StepResponse[]; osTarget: string }): void   // T-13 / T-13a
  onDeleted(): void                        // T-17
}

// features/playbooks/model/queries.ts
export function playbookQueryOptions(id: string): UseQueryOptions<PlaybookResponse, ApiError>
export function playbooksQueryOptions(page: number): UseQueryOptions<PlaybookPageResponse, ApiError>
export function versionsQueryOptions(id: string, page: number): UseQueryOptions<VersionPageResponse, ApiError>
export function versionQueryOptions(id: string): UseQueryOptions<VersionResponse, ApiError>

// features/playbooks/model/playbook-error.ts
export type PlaybookErrorView =
  | { kind: 'unchanged'; versionNumber: number | null }
  | { kind: 'form'; messageKey: string }
  | { kind: 'steps'; issues: Array<{ path: StepFieldPath; messageKey: string | null; message: string | null }> }
  | { kind: 'field'; field: 'title' | 'os_target' | 'confirm_title'; messageKey: string | null; message: string | null }
  | { kind: 'forbidden' } | { kind: 'gone' } | { kind: 'notFound' }
export function toPlaybookErrorView(error: ApiError): PlaybookErrorView
export function serverFieldMessage(issue: FieldIssue): string

// features/playbooks/index.ts — the only surface other layers may import
export { PlaybookList, PlaybookEditor, VersionHistory, VersionDetail } from './ui/…'
```

Every action addresses a step by `key` and an argument by `argvKey`, never by index — except
`moveStep`'s destination, which is positional by definition.

---

## 19. Return shapes

`usePlaybookDraft`, by phase and slot. The configuration column names the §13.3 cell or transition
that produces it, so the enumeration can be checked against the table rather than trusted.

| Phase | `setAsideSlot` | Editor | Active slot | Deferred slot | Produced by |
|---|---|---|---|---|---|
| `loading` | `null` | empty | not yet read | not yet read | mount |
| `clean` | `null` | = server snapshot | absent | absent | L1, T-9, T-9q, T-11, T-13 |
| `dirty` | `null` | ≠ snapshot | = editor, base = loaded snapshot | absent | L3, T-6, T-9, T-9q, T-10, T-18 |
| `stalePrompt` | `null` | = server snapshot | the document the dialog offers, base ≠ snapshot | absent | **L5 only**, T-16 |
| `staleDeferred` | `'deferred'` | = snapshot, or ≠ it past T-10b | = editor when it differs, **else absent** | the set-aside document | L2, L4, T-7, T-13a |
| `staleDeferred` | `'deferred'` | **= the active slot's document** | = editor; **stale at load, current from the first keystroke** | the set-aside document | **L6** — the configuration r3 did not enumerate |
| `staleDeferred` | `'active'` | = snapshot, then **memory-only** edits | **the set-aside document, frozen** | absent | **T-7q**, the quota fallback |
| `publishing` | unchanged | frozen | flushed and exact | unchanged | T-12 |
| `deleted` | `null` | irrelevant | deleted | deleted | T-17 |

> **The active slot lags by up to `DRAFT_DEBOUNCE_MS`** after any transition that ends in `dirty`
> without writing — the first edit out of `clean`, and either discard. The rows above describe the
> settled state, not the window before the debounce fires.

```ts
// parseQuickAdd
'package nginx'      → { kind:'step', step:{ payload:{module:'package',name:'nginx',state:'present'}, … } }
'directory /etc/app' → { kind:'step', step:{ payload:{module:'directory',path:'/etc/app',
                                                      state:'present',mode:'',owner:''}, … } }
'   '                → { kind:'empty' }
'package'            → { kind:'missing-value', keyword:'package' }
'command ls'         → { kind:'wrong-surface', keyword:'command' }
'apt install nginx'  → { kind:'unknown-keyword' }

// parseStepFieldPath
'steps'                            → null
'steps.0.payload.raw_shell.script' → { stepIndex:0, module:'raw_shell', field:'script', argvIndex:null }
'steps.4.payload.command.argv.2'   → { stepIndex:4, module:'command',   field:'argv',   argvIndex:2 }
'steps.2.payload'                  → { stepIndex:2, module:null,        field:null,     argvIndex:null }
'steps.1.context.cwd'              → { stepIndex:1, module:null,        field:'context.cwd', argvIndex:null }
'title'                            → null

// toStepRequest
{ module:'directory', path:'/a', state:'present', mode:'',     owner:''    } → { module:'directory', path:'/a', state:'present' }
{ module:'directory', path:'/a', state:'present', mode:'0700', owner:'app' } → { …, mode:'0700', owner:'app' }
{ module:'command', argv:[{key:'k1',value:'foo'},{key:'k2',value:''}] }      → { module:'command', argv:['foo',''] }
{ module:'raw_shell', script:'  set -e\n\n' }                               → { module:'raw_shell', script:'  set -e\n\n' }
```

---

## 20. Edge cases

**Draft and storage** — each cites the cell or transition that answers it.

1. Base equals the server version → applied silently; nothing has diverged (L3).
2. Base differs **in either direction** → the check is `!==`, not `<`, so a corrupted or rolled-back
   number is never trusted (L5, L6).
3. Escape or Cancel on the stale prompt → the draft is **moved to the deferred slot**, not dropped
   (T-7). `AlertDialog` does not close on an outside click, so there is no third dismissal.
4. **An edit while `staleDeferred`** → written to the **active** slot like any other edit (T-10); the
   set-aside document is untouched because the debounce never writes the deferred slot. Leaving by an
   in-app link loses nothing (§13.5's unmount flush).
5. **A stale active slot and a set-aside document at the same time** → the working document is on
   screen and the banner carries both offers (**L6**). No dialog opens, because a two-button dialog
   cannot choose between three documents.
6. **A 201 published from `staleDeferred`** → the set-aside document is **kept** and the user is told
   (T-13a, A-9).
7. **A refused active write** → the latched warning; the slot may hold an earlier copy, so the next
   load restores what persisted rather than what was last on screen (§13.6). Stated in the warning.
8. **A refused deferral** → T-7q: the dialog closes, the existing envelope becomes the set-aside
   document in place, later edits are memory-only and the banner says so, `beforeunload` armed.
9. **A 409, a 422 or a network failure on publish** → both slots untouched **and exact**, because T-12
   flushed rather than cancelled (T-14, T-15).
10. A slot written by a future app version (`schema !== 1`) → deleted, treated as absent (L8).
11. **An edit less than 400 ms before Publish** → flushed synchronously at T-12.
12. **An edit less than 400 ms before clicking the topbar logo** → flushed on unmount (§13.5).
13. **A document deferred 25 days ago** → not pruned five days later, because T-7 refreshed `savedAt`
    (§13.7, N-1).
    13a. **`sh:draft:new` is shared by every new playbook, deliberately.** Abandoning a half-written new
    playbook and starting another loads the first one's content; the alternative, a per-visit key, makes
    an abandoned draft unreachable and accumulates orphans. Cleared on 201 and by Discard, so "create,
    publish, create again" is always clean.
14. Two tabs, one playbook → last write to a slot wins; neither tab's in-memory state is disturbed.
15. A draft for a playbook deleted in another tab → survives as an orphan until N-1; the 404 panel does
    **not** delete it.

**Publish**

16. Double-clicked Publish → the second click is swallowed by `loading`; if it lands, 409 (D9).
17. Publish while the server has moved on → T-16 from `clean`/`dirty`; **T-16b from `staleDeferred`**,
    where the banner reports it, takes focus, and the active slot is rebased.
18. Publish timing out → ambiguous; the copy says reload before retrying, both slots kept.
19. Exactly 256 steps → allowed; 257 → refused locally before any request.
20. A body one byte over 1 MiB → refused locally, exact comparison, no margin.
21. 413 despite the local guard → rendered with no step named.

**Steps and fields**

22. A server `os_target` outside our union → read-only text, no selection, Publish **refused at press**
    by the §9.1 mirror — never by a `disabled` attribute.
23. Duplicating a step → two steps, one `hash_id`, distinct client keys.
24. Removing the middle argument of three → the remaining two keep their identity, values, caret and
    any in-flight IME composition (§7.4; §24.1 row 8 and §24.2 row 8).
25. `argv` with an empty argument after the first → sent as an empty argument.
26. A `raw_shell` script that is only whitespace → refused locally as required, and the whitespace is
    still never trimmed out of the field.
27. A script pasted from Windows → the textarea's API value is already LF.
28. A step carrying a `context` this UI cannot edit → round-tripped verbatim.

**Routes and lists**

29. `/playbooks/<not-a-uuid>` → 422 naming `playbook_id` → `notFound()`.
30. `/` with `?page=999` → "nothing on that page" + a link to page 1; never a 404.
31. `?page=0`, `?page=abc`, `?page=-3` → clamped to 1, URL replaced.
32. Deleting the last playbook on page 3 → the refetch leaves the page empty and edge 30 applies.
33. Someone else's playbook id in the URL → 403 panel, not `notFound()`.
34. An anonymous deep link to any of the five routes → skeleton, then `/login?next=…`.
35. A revoked version → unreachable today (P-7); the branch renders a date-only message.

---

## 21. Internationalisation

`next-intl`, both locales complete, `ru.json` typed as `Messages` so a missing or extra key fails `tsc`
(`shared/i18n/types.ts:10`).

```
playbooks.list.*        title · countOne/countOther · updated · stepsOne/stepsOther ·
                        osDefault · empty.title · empty.body · empty.cta
playbooks.editor.*      publish · publishing · unsaved · discard · discardConfirm.* ·
                        addStep · addStepMenu.* · quickAddLabel · quickAddHelp ·
                        quickAddUnknown · quickAddNotHere · quickAddNeedsValue ·
                        rawShellNotice · renameIsSeparate · rename · dragHandle · moved ·
                        removed · undo · unknownOsTarget · storageUnavailable · history
playbooks.modules.*     package · directory · command · raw_shell
playbooks.fields.*      name · state · statePresent · stateAbsent · path · mode · modeHelp ·
                        owner · ownerHelp · program · argument · addArgument · removeArgument ·
                        emptyArgumentHelp · script
playbooks.draft.*       stale.title · stale.body · stale.restore · stale.keep ·
                        setAside.title · setAside.body · setAside.restore · setAside.discard ·
                        setAside.replaceConfirm · setAside.memoryOnly · keptAfterPublish ·
                        serverMoved · restored
playbooks.publish.*     published · unchanged · tooLarge · timeout
playbooks.delete.*      action · title · body · confirm · typeTitle · deleted
playbooks.versions.*    history · version · current · steps · created · open · useAsBase ·
                        useAsBaseConfirm · revoked · hashId · context
playbooks.validation.*  titleTooLong · stepsRequired · stepsTooMany · argvRequired ·
                        scriptRequired · bodyTooLarge
playbooks.errors.*      invalidOsTarget · invalidPlaybookTitle · confirmationMismatch ·
                        stepPayloadTooLarge · unknownModule · notYours · gone
errors.*                + username_reserved   ← the only addition here, §32.1
```

`playbooks.draft.setAside.memoryOnly` exists **only** for the T-7q fallback, where the working document
really is memory-only. It is not the r2 key `deferredNotSaved`, which was removed because under two
slots the changes *are* saved and the key would have been a lie.

**Key naming, as already practised in `en.json`:** a key named after a *server error code* keeps the
server's snake_case spelling (`errors.username_reserved`); everything else is camelCase.

**Server English** appears only under §17.5 rule 3, with `lang="en"` when the locale is not `en`.

Pluralisation goes through ICU, which matters for Russian's three forms.

**No copy in `playbooks.*` may contain** `curl`, `pull`, "run", "execute", "запустить" or
"выполнить", or a URL resembling a pull URL (D5, CP-6). There is no allowed exception, in either
locale: §15.3 names the modules as nouns rather than as actions, which is both the more accurate
description of an IR and the reason §24.2 row 5's assertion needs no carve-out.

---

## 22. Accessibility obligations

| # | Obligation | Where |
|---|---|---|
| A11Y-1 | Every reorder is reachable by keyboard **and** announced in a live region | §12 |
| A11Y-2 | Module is never carried by colour or position alone | §10.3 |
| A11Y-3 | Every field is wrapped in `Field`, including **each argv element separately** | §10.2 |
| A11Y-4 | The `raw_shell` notice is a `Field description`, so it is in `aria-describedby` | §10.2 |
| A11Y-5 | The delete dialog focuses the confirmation input, never the destructive button | `confirm-dialog.tsx:45-51` |
| A11Y-6 | No disabled control stands in for an absent feature | §6.2, §12.1 |
| A11Y-7 | Gating is `aria-disabled` plus a guarded handler, matching `Button` and `confirmDisabled` | §4.2, §14.1 |
| A11Y-8 | The list's busy state uses `aria-busy` rather than replacing the region | §8.2 |
| A11Y-9 | The set-aside banner is a `Flash` in the document flow, not a dialog — a persistent state must be readable without trapping focus | §13.4 T-7 |
| **A11Y-10** | **The set-aside banner is `aria-live="polite"`, and T-16b moves focus to it.** T-16 answers a press with a focus-grabbing dialog; T-16b answers the same press by publishing nothing and opening nothing, so without this a screen-reader user presses Publish and is told nothing at all | §13.4 T-16b |

---

## 23. Critical paths

| # | Invariant | Blast radius if violated | Guarded by |
|---|---|---|---|
| **CP-1** | **`raw_shell.script` reaches the request body byte-for-byte as typed** (D10) | The hash changes, dedup fragments permanently, and the pinned version is not the one written | §24.1 row 5, mutation-checked |
| **CP-2** | **The draft is cleared on 201 and on delete and on nothing else — never on 409 — and the pending write is flushed on entering `publishing` and on unmount, cancelled only where the key is deleted** (D30, §13.5) | A double-clicked Publish, a 400 ms race, or one click on the topbar logo deletes, truncates or resurrects the user's only copy | §24.1 row 3, mutation-checked |
| **CP-3** | **Every key that exists is on screen or named by a visible control; no transition assigns the editor from a document that is neither on disk nor in memory and on screen; and every deletion falls into one of §13.4's five causes** (D4, D29) | Either silently overwriting a newer version, or stranding a document that the next keystroke destroys — the r3 defect | §24.1 rows 3, 9 and **10**, §24.2 rows 2 and 6 |
| **CP-4** | **Publish is never disabled by a client-side judgement of "changed"** (D23) | A canonicalisation the client got wrong locks a user out of saving real work, invisibly | §24.2 row 1, mutation-checked |
| **CP-5** | **Every reordering is reachable by keyboard alone and announced** (D20) | A keyboard or screen-reader user cannot order steps | §24.2 row 4 |
| **CP-6** | **No rendered string, control or link refers to running a script, `/pull`, or `curl`** (D5) | The product promises a capability that does not exist and must not ship before the validation gate | §24.2 row 5 |

---

## 24. Test plan

Few tests, each aimed at one way the code can be silently wrong. Each critical-path row names its
mutation, because `FIXES.md` B-1 showed a test can pass a coarse mutation and pin nothing — and both r2
and r3 showed the same defect can appear *in a row written to fix it*.

### 24.1 Unit — Vitest

| # | Under test | The edge | Mutation |
|---|---|---|---|
| 1 | `parseQuickAdd` | one table, both sides: the two keywords with a value; internal whitespace verbatim; `command`/`raw_shell` → `wrong-surface`; an unknown first word → `unknown-keyword` with **nothing added**; keyword with no value | make `unknown-keyword` fall back to `command` with the line as `argv[0]` |
| 2 | `parseStepFieldPath` | `…raw_shell.script` → `script`; `…command.argv.2` → `argvIndex 2`; `steps.<i>.payload` → `module: null`; bare `steps` → `null` | treat the segment after `payload` as the field name |
| 3 | `usePlaybookDraft` — writes (CP-2) | **T-13** clears the active slot · **T-14 does not, and leaves it byte-exact** · **T-17** clears both · **T-12 flushes** (an edit 100 ms before Publish is on disk when the 409 arrives) · **unmount flushes** · **T-10 never writes the deferred slot** | (a) clear on 409; (b) cancel instead of flush in T-12 — the pre-Publish edit is then absent after the 409; (c) drop the unmount flush. Each reds exactly one row |
| **9** | `usePlaybookDraft` — **the load cross-product (CP-3)** | one assertion per cell of §13.3: **L3 and L4 and L6 put the active slot on screen; L5 does not and opens the dialog; L2 shows the snapshot with a banner; L8 deletes the bad slot and recomputes.** The L6 row is the regression: active present **and stale** with a deferred slot present must load the **active** document, not the snapshot | **restrict the active-slot load to "present and current"** — r3's exact rule. Only the L6 row reds, and it reds for the right reason: the stranded document |
| 10 | `usePlaybookDraft` — **T-7 and T-7q (CP-3)** | T-7 moves rather than copies: afterwards the deferred slot holds the document **with a refreshed `savedAt`** and the active slot is gone. T-7q: with `writeDraft` refused, the active slot is **unchanged**, `setAsideSlot === 'active'`, and the phase is `staleDeferred` — **the transition completes rather than rejecting** | (a) **delete the active slot before confirming the deferred write succeeded** — reds T-7q's "unchanged" assertion, which is the data-loss case; (b) preserve `savedAt` instead of refreshing it — reds the prune-boundary assertion; (c) **flush unconditionally on unmount** — reds (iii) below |
| | | **(iii)** After T-7q, dispatching an edit and then unmounting leaves the active slot **byte-identical**. The row stopped at the moment of T-7q and so never exercised the path that actually destroyed the document: the debounce carried the `setAsideSlot` guard, the flush did not, and the first in-app navigation overwrote the set-aside document with the working one | see (c) |
| 4 | `exceedsBodyLimit` | the boundary from **both** sides in one test, with a Cyrillic payload so bytes ≠ characters | compare `JSON.stringify(body).length` instead of `byteLength(...)` |
| 5 | **`toStepRequest` byte fidelity (CP-1)** | a script with leading spaces, an internal tab, a trailing newline, a blank line and a non-NFC sequence survives `draft → localStorage → draft → request body` identically, compared as **bytes** | insert `.trim()` in the serialiser; separately `.normalize('NFC')` in `readDraft`. Each fails this test alone |
| 6 | `toStepRequest` omission and flattening | empty `mode`/`owner` omit the key; non-empty send it; `argv` flattens to `string[]` in order, keeping an empty element after the first | send `''` instead of omitting |
| 7 | `moveStep` | a moved step carries its `payload`, `context`, `hashId` and `key`, first→last and last→first | rebuild payloads from the new index order |
| 8 | `removeArgv` — **model half** of the argv-identity rule | removing the middle of three leaves the other two with their original `key`s **and values**, and `toPayloadJson` emits them in order | **`removeArgv` splices by position rather than by `argvKey`** — a model-level mutation this assertion can red |

### 24.2 Component — Vitest + Testing Library

> **`toBeDisabled()` is inert against this repo's `Button`.** It never sets the native attribute:
> `button.tsx:45` destructures `disabled` away, `:52` computes `isDisabled`, `:69` emits
> `aria-disabled` only, `:58-63` guards the click. jest-dom ignores `aria-disabled`, so a test written
> against `toBeDisabled()` passes before and after the mutation. Every gating assertion below checks
> **the attribute and the click outcome**. The same applies to `confirmDisabled` (§4.2).

| # | Under test | The edge | Mutation |
|---|---|---|---|
| 1 | `EditorToolbar` (CP-4) | with the editor identical to the loaded snapshot the Publish button has **no `aria-disabled`** and `userEvent.click` **fires the mutation**; while in flight it has `aria-disabled="true"` and a click **does not** | add `disabled={!dirty}` |
| 2 | `StaleDraftDialog` (CP-3) | **Escape resolves to *keep*:** the set-aside document is still offered by the banner afterwards, and the editor shows the server snapshot. *This row deliberately does not assert that the active slot is gone — that belongs to §24.1 row 10, and asserting it here would make row 10's mutation (a) red two rows* | map Escape to discard |
| 3 | Publish error rendering | a 413 with **no** `fields` renders the size message and highlights **no** step; `validation_error`/`too_short` on `steps` renders the step-count message, not a playbook code | let the 413 branch fall through to the per-step highlighter |
| 4 | `StepList` reordering (CP-5) | a move from the row menu reorders **and** writes the live region; the first row offers no "move up" | drop the live-region update while keeping the reorder |
| 5 | Message files (CP-6) | both locales: **no** value under `playbooks.*` matches `/\bcurl\b|\/pull\b|\bexecute\b|\brun\b|запуст|выполн/i`. No exceptions and no key named in the assertion — §15.3's copy names the modules as nouns precisely so none is needed | add "Run this playbook" to `en.json`; separately, translate the empty state with "выполнить команду" |
| 6 | Editing while `staleDeferred` (CP-3) | typing after "Keep version N" writes the **active** slot and leaves the **deferred** slot byte-identical; **the test advances timers past `DRAFT_DEBOUNCE_MS` before remounting**, so remounting restores the typed text by way of the debounce and not the unmount flush — which is what keeps §24.1 row 3's mutation (c) reding row 3 alone | let the edit write the deferred slot |
| 7 | `DeletePlaybookDialog` | **fixture required: title "Nginx on a fresh box", typed "Nginx"** — a strict prefix — plus a second case typing "Nginx on a fresh box " with a trailing space. With either, the confirm button has `aria-disabled="true"` and a click issues no request; with the exact title the attribute is absent and a click calls the API once | compare with `startsWith` instead of equality. **The prefix fixture is what makes this mutation fail**; an arbitrary wrong title would survive it. The trailing-space case pins the `input.trim()` half |
| 8 | `CommandFields` — **rendered half** of the argv-identity rule | render three arguments; type a distinguishing value into the second; **capture that input node**; remove the first; assert **the same captured node** both displays the typed value and is `document.activeElement`. *The value half alone cannot fail the mutation — with controlled inputs React rewrites `value` from props, so an index-keyed list still displays the right text; it is the node identity and the focus that break. Both assertions must name the captured node, not a fresh query* | `key={i}` on the argument rows |
| **9** | **T-16b feedback (A11Y-10)** | pressing Publish when the refetch shows a move, from `staleDeferred`: nothing is published, no dialog opens, the banner gains the moved-version line **and receives focus**, and the region is `aria-live="polite"` | drop the focus move — the press then produces no announced feedback at all, which is the defect the row exists for |

### 24.3 E2E — Playwright (D27)

**One scenario**, which also creates the harness `SPEC.md` §23.3 specified and stage ② never built:
`e2e/fixtures/api.ts` (health-check the monolith, fail fast) and `e2e/fixtures/account.ts` (register a
throwaway account per test).

```
e2e/playbooks.spec.ts
  register → land on `/` → the empty state explains what a playbook is
  New playbook → quick-add `package nginx` → Publish version → version 1, one card in the list
  open it → add a raw_shell step → Publish version → version 2
  Publish again with no edits → the quiet "no changes to publish" message,
      the unsaved state is NOT cleared and NOT claimed as a success
  Danger zone → type "Nginx" against the title "Nginx on a fresh box" — a STRICT PREFIX, so a
      startsWith comparison would wrongly enable the button → assert aria-disabled is present
      and that no request is issued
  → type the exact title → Delete → back on `/`, the empty state again
```

Assertions are on behaviour a user can reach, not on request counts, and never on `toBeDisabled()`.

### 24.4 Review checkpoints

| # | Content | Gate |
|---|---|---|
| 1 | §7.6's move **including the `username_reserved` entries**, `routes.ts`, `api-paths.ts`, `query-keys.ts`, `constants.ts`, the `client.ts` method widening, the two new primitives and the two props, the `(app)` layout and topbar, `/` | `pnpm lint && pnpm typecheck && pnpm test`; `code-reviewer` |
| 2 | the editor, the draft (**§13.3's eight cells and §13.4's transitions implemented one by one**), publish, rename, delete | as above, plus §24.1's ten rows written **before** the components that use them, plus — if Q1 is adopted — the **dnd-kit peer-range check of §12.2 as an install-time gate** |
| 3 | versions, the E2E, both message files complete, **and all seven document amendments of §27 landed and linked in the PR body — including the `FIXES.md` entry for §32.2 and §32.3** | as above, plus `pnpm test:e2e` against a running monolith |

`TESTS.md` gains a section recording what is deliberately untested: the drag *pointer* path, `shared/ui`
rendering, and every happy path the type checker guarantees.

---

## 25. OUT OF SCOPE

| Not built | Lands in |
|---|---|
| `/settings`, `/settings/security`, `/u/[username]` | **stage ③** |
| The reordering preference toggle | **stage ③** (D20) |
| **`/pull`, `curl`, "run this playbook", a copy-command button, a disabled one, or a "coming soon" row** | **nowhere in this client until the backend ships the blocking gate and `/pull`** (D5) |
| AI generation of steps | a later backend phase |
| `visibility`, private playbooks, IP rules | Phase 3 |
| A public catalogue, an author byline | Phase 3; P-1 (D25) |
| Editing version-level or per-step `context` | **not in the thirty decisions.** Round-tripped verbatim, read-only on `/versions/{id}`; Q2 |
| Type generation from `openapi.json` in CI | the `chore/openapi-types` branch; P-8 |
| Search, filter or sort on the list | no endpoint |
| Bulk actions, multi-select, cross-playbook step copy | not decided |
| Virtualising a 256-step list | measure first |
| Diffing two versions | not decided |
| Rewriting `document.title` after load | `generateMetadata` cannot fetch (§5.2) |
| A cross-tab draft channel | `SPEC.md` §18 defers cross-tab messaging; §13.6 states the consequence |
| **Fixing §32.2** (the `SessionState.user` nullability divergence) | `FIXES.md`, filed by §27 |
| **Closing §32.3** (the never-written component and E2E suites) | `FIXES.md` and `TESTS.md` |
| Any change to `../monolith/src/` or `../monolith/tests/` | forbidden by `CLAUDE.md` |

**Deliberately *in* scope:** §32.1's four-line fix. §7.6 already splits the module that holds
`DOMAIN_FIELD_KEYS` and §17.4 already rewrites `CODE_KEYS`; landing a knowingly incomplete table while
relocating it guarantees a second PR through the same file and leaves a 409 rendering as "Something
went wrong." in the meantime.

---

## 26. Contract changes and flags

### 26.1 Changes to surfaces this branch does not solely own

| Surface | Change | Compatibility | Rollback |
|---|---|---|---|
| `shared/config/routes.ts` | five entries; `home` gains an optional argument | additive; six existing call sites unaffected | delete the entries |
| `shared/config/api-paths.ts` | seven entries | additive | delete the entries |
| `shared/config/constants.ts` | eight exports (§18) | additive; `RESERVED_USERNAMES` untouched | delete the exports |
| `shared/lib/query/query-keys.ts` | four entries, page number last | additive | delete the entries |
| **`shared/lib/http/client.ts`** | `ApiRequest['method']` gains `'PATCH'` (§7.3) | additive union member | remove it; rename becomes impossible |
| **`shared/ui/input.tsx`** | `monospace?: boolean` | additive, optional | delete the prop and two call sites |
| **`shared/ui/confirm-dialog.tsx`** | `confirmDisabled?: boolean`, rendered as `aria-disabled` | additive, optional, default `false` | delete the prop and one call site |
| `shared/ui/icon.tsx` | six icon exports | additive | delete the exports |
| **`features/auth/model/{error-copy,translate-key}.ts`** → `shared/` | whole-module moves (§7.6) | import-site churn only | move them back |
| **`features/auth/model/field-errors.ts`** | `DOMAIN_FIELD_KEYS` and its lookup move out as `domainFieldMessageKey`; `applyFieldErrors` stays | behaviour-preserving | inline the lookup again |
| `shared/i18n/messages/{en,ru}.json` | the `playbooks.*` namespaces **and `errors.username_reserved`** | additive; `tsc` enforces parity | delete them |

### 26.2 Flags for the backend — new entries for `BACKEND_ISSUES.md`

| # | What | Why it matters | Ask |
|---|---|---|---|
| **P-1** | **No author on any playbook response** | Correct today (D25); a public catalogue needs a byline with nowhere to read it from | Add the owner's `username` to both responses |
| **P-2** | **`POST /{id}/versions` has no optimistic-concurrency token** (`mint_version.py:49-67`) | The only way a user can silently lose published work; §14.1 narrows the window to one round trip and cannot close it | Accept an optional `base_version_id`; answer `409 version_conflict` |
| **P-3** | **`step_payload_too_large` names `steps` with no index** (`playbook_errors.py:45-47`) | With 256 steps the user is told one is too large and cannot be told which | Raise it with `field = f"steps.{index}"` |
| **P-4** | **The 1 MiB cap is prose only** (`FRONTEND_INTEGRATION.md:269`) | The client pre-flights against a transcribed constant; if the cap moves nothing fails at build time | Expose it |
| **P-5** | **`hash_id` is not unique within a version**, while the doc calls it "a stable list key" | Both cannot hold | Doc fix: stable but **not unique** |
| **P-6** | **`os_target` is an open `string` in the schema** | Our union is a hand transcription | Declare the enum |
| **P-7** | **`revoked_at` is unreachable over HTTP** (`read_playbooks.py:124-126`) | D28 asks the UI to render a field that is always null | None; recorded |
| **P-8** | Type generation was to land "before the playbook API" and did not | Nine response and four request types transcribed by hand | Frontend-side |

---

## 27. Document amendments owed

**Seven**, all gated at §24.4 checkpoint 3.

| # | Document | Edit |
|---|---|---|
| 1 | `docs/planning/SPEC.md` §10.1 | Mark it **superseded by D2**, in place, pointing at §5.1, with both consequences |
| 2 | `CLAUDE.md` (this repo) | stages ① and ② are **shipped**; `STATE.md` is **stale**; add `PLAYBOOKS_STATE.md` and this spec to "Read first"; `src/widgets/` now exists; `FIXES.md`'s queue was closed on 2026-09-10 and has new entries |
| 3 | `docs/planning/STATE.md` | Rewrite against the real tree, or replace its body with a pointer. It says "кода ещё нет ни строки" (`:15`) with 106 files on disk |
| 4 | `docs/planning/PLAYBOOKS_STATE.md` | Record that the spec exists, that it went through four rounds of adversarial review, and reconcile its journal — it still ends at "next step — spec-writer" |
| 5 | **`docs/planning/FIXES.md`** | **Two new open entries**: **§32.2** (`SessionState.user` nullability: `use-session.ts:13` vs `SPEC.md:1180`) and **§32.3** (the never-written suites; CPs 5, 6, 7, 9, 11 unguarded, CP10's planned tests never written, CPs 1 and 3 partial). Note that §32.1 was fixed on this branch |
| 6 | `docs/planning/TESTS.md` | The playbooks section: §24's ten unit and nine component rows with their mutations, the `toBeDisabled()` note, the argv model/render split, and what is deliberately untested |
| 7 | `../monolith/docs/BACKEND_ISSUES.md` | Append P-1 … P-8 and extend the dependencies table |

---

## 28. Rollback strategy

All work on `feature/playbooks` in `.worktrees/`. **Revert = delete the branch**: one `git` command,
proposed by the agent and run by the human. No migration, no server state, no flag.

Three things survive a revert:

1. **`localStorage['sh:draft:*']` keys**, both suffixes, written during testing. Harmless — no other
   code reads the prefix, and N-1 removes them after 30 days.
2. **The document amendments of §27.** Six of the seven correct stale statements or file real defects
   and *should* survive; only amendment 1 is tied to this feature.
3. **The `shared/` surface changes of §26.1**, if another branch has started depending on them.

**Deployment order: none** — the frontend deploys independently, **except** that
`monolith/feature/playbooks-cas` must be merged and deployed first: all eight endpoints 404 without it.

---

## 29. Assumptions Made

| # | Assumption | Why | Reversible |
|---|---|---|---|
| A-1 | The quick-add accepts `package` and `directory` only | D21 bounds the grammar to "module plus main field"; `command`'s main field is a vector | Yes, not without a quoting rule |
| A-2 | `/playbooks/new` keeps a draft under a shared `sh:draft:new` key | D4 keys by playbook and a playbook being created has no id; edge 13a states the cost | Yes |
| A-3 | Delete lives only in the editor's danger zone | One irreversible control in one place | Yes |
| A-4 | Removing a step offers a one-level inline Undo | The only unrecoverable editor action with no confirmation | Yes |
| A-5 | The editor is a `useReducer`; the two single-field surfaces use plain controlled state | Four reasons in §10.1 | Yes |
| A-6 | `state` is always sent; empty `mode`/`owner` are omitted | `state` canonicalises identically; `mode`/`owner` have **patterns** an empty string fails | No |
| A-7 | The pre-publish refetch is worth one extra round trip | The only way D29's promise survives a page left open, given P-2 | Yes — **but no longer cheaply.** L6 deliberately opens no dialog (§13.3), so this refetch is the only thing between an L6 user and publishing a base-N document over an N+1 server. Reversing it turns the accepted L6 behaviour into a silent-overwrite path |
| A-8 | Orphaned keys are pruned by **age**, never by absence from the list | The list is paginated | Yes |
| A-9 | A 201 published from a set-aside state **keeps** that document (T-13a) | It was not what was published; clearing it would be the silent destruction CP-3 forbids. *Accepted at r2 and r3* | Yes, only by deciding set-aside work may be discarded on publish |
| A-10 | **The set-aside document gets its own slot** (§13.1) | The only way "nothing is overwritten" and survival across in-app navigation both hold. *Reviewed as new work and accepted at r3* | Yes — revert to one key and `staleDeferred` edits become memory-only |
| **A-11** | **When storage refuses the deferral, the active slot plays the set-aside role in place and the working document goes memory-only** (T-7q) | A dialog whose every exit is a write that cannot succeed has no exit at all. The fallback keeps the one document already on disk, announces the degradation, and arms `beforeunload`; the alternative — refusing to close — is a control that cannot work | Yes — the alternative is to drop the deferral silently, which loses a document |

---

## 30. Open Questions

| # | Question | Who answers | Blocking |
|---|---|---|---|
| **Q1** | **Adopt `@dnd-kit/core` + `@dnd-kit/sortable`**, or hand-roll pointer drag? **Note the install-time peer-range gate (§12.2)**: dnd-kit 6.x disclaims React 19. **Recommendation: adopt, subject to that check** | caller | No |
| **Q2** | Version-level and per-step **`context`** have no editor in the thirty decisions. **Recommendation: leave as specified.** The consequence: the layered-context feature is invisible in the product until an editor exists | caller | No |
| **Q4** | A timed-out publish is ambiguous (edge 18). This spec tells the user to reload before retrying rather than retrying for them. **Recommendation: leave as specified** | caller | No |
| **Q5** | Rename is `PATCH`, so **"Publish version" does not save a rename** and a rename touches neither slot. Confirm, rather than folding the title into publish | caller | No |
| **Q6** | §7.6 moves two modules and splits a third. **Recommendation: do it** — the alternative is a second copy of the error-code table | caller | No |

**Q3 is closed, subject to one named condition.** It asked whether in-app navigation away from a dirty
editor should prompt. With the unmount flush (§13.5) and the two slots, every document not on screen is
on disk and the prompt would guard nothing — **except under the T-7q quota fallback**, where the
working document is memory-only, the banner says so, and `beforeunload` is armed unconditionally.
`<Link onNavigate>` is not needed and is not used.

---

## 31. Project Rules Loaded

| Source | What it constrained |
|---|---|
| `CLAUDE.md` (this repo) | Never create a commit · **no comments of any kind** · layer boundaries and the registered-sink exception · named exports · kebab-case files · Server Components by default · no colour literal outside `shared/styles/` · no path literal outside `routes.ts` · no `fetch` outside `shared/lib/http/` · no `lucide-react` outside `icon.tsx` · no `any`, no `!` · **`docs/` is prose only** · few tests, each aimed at a silent wrongness, mutation-checked · **do not render controls that cannot work** — which is what makes T-7q a correctness requirement rather than a nicety · log backend conflicts |
| `docs/planning/PLAYBOOKS_STATE.md` | D1–D30, the verified repo state, and the documents owed edits |
| `docs/planning/SPEC.md` v5 | §3.1–§3.3 placement · §4 token **names** · §5 primitive props · §6.2 branded `Href`/`ApiPath` · §6.3 `ApiError` · §6.7 the ladder · §7.2 the three session states · §7.6 `RequireSession` · §8 TanStack defaults · §10's route rules and §10.8's client-fetch pattern · §11 i18n · §13.2's typed confirmation · §14.0 · §15–§16 the signature and shape style · §18's out-of-scope list · §2.2's "pin exactly". **§10.1 is superseded (§5.1)** |
| `docs/planning/PLANNING.md` | §3.7 V-1…V-5: Notion values under Primer token names, and the distinction between a lying disabled button and an honest statement of what is not built |
| `docs/planning/CONTRACT_PROBES.md` | The non-rotating probe, character-counted 422s, and the cross-origin header limits |
| `docs/planning/TESTS.md` | The philosophy applied in §24, and — at `:46-51` — the two schema tests planned and never written (§32.3) |
| `docs/planning/CODE_REVIEW.md`, `FIXES.md` | What this repo's reviewers catch: a test weaker than its name (B-1), a stale mandatory-reading file (B-2), an untested interceptor (B-3), doc drift (F-5, F-6). §24's named mutations, §24.2's `toBeDisabled()` note, §24.2 row 8's node-identity wording and §27 are shaped by all four |
| `biome.json` | The enforced layering, the `noDefaultExport` carve-out globs (`:82-93`), the `app/**` state ban (`:191-194`), and `"preset": "recommended"` (`:33`) |
| `src/shared/ui/*` (17 files) | Composed, not replaced. `Button`'s `aria-disabled`-only gating, `Field`'s single-child clone and `ConfirmDialog`'s missing confirm gate each changed a decision here |
| `src/shared/lib/http/*`, `src/features/session/*`, `src/features/auth/*` | The transport and its `method` union, the three-state session, `refreshOnce()`'s single code path, and the two defects of §32 |
| `src/shared/config/*`, `src/shared/lib/query/*` | Extended, never bypassed |
| `src/shared/i18n/messages/{en,ru}.json`, `types.ts` | §21's key conventions and the `tsc`-enforced shape parity |
| `../monolith/docs/FRONTEND_INTEGRATION.md` | The eight endpoints, whole-array edits, the 409, payloads as stored, the delete confirmation, the limits, 413-before-validation, the module-tagged field path, and `username_reserved` being a 409 (`:303-305`) |
| `../monolith/docs/openapi.json` | Every schema, the declared status set per operation, the bounds, and the nullability of `os_target`, `context`, `owner`, `revoked_at` |
| `../monolith/docs/BACKEND_ISSUES.md` | The fourteen existing dependencies and the open asks; §26.2 appends |
| `monolith/src/.../domain/playbooks/**` | `OsTarget`'s three values · `PlaybookTitle`'s rules · the seven error codes and their `field` attributes · `point_at` carrying defaults forward |
| `monolith/src/.../domain/steps/payloads/*` | The four payloads, their defaults and patterns, and `RawShellPayload`'s "a check, never a rewrite" — CP-1's source |
| `monolith/src/.../application/playbooks/**` | Inherit-vs-clear, the fingerprint behind 409, the canonical byte bound, the stripped delete confirmation, and `GetVersion` 404ing for a soft-deleted playbook |
| `monolith/src/.../presentation/api/**` | `handlers.py`'s envelope and `loc[1:]` naming; `base.py`'s `field → fields[]` promotion; `responses.py`'s per-route status sets |
| `monolith/CLAUDE.md` | CAS purity, immutable versions, `(version_id, step_index)`, "deleting a playbook revokes every version", and **"`/pull` may not ship before the gate"** — the precondition behind D5 |

---

## 32. Defects found while reading

Three. **§32.1 is fixed on this branch**; **§32.2 and §32.3 are deferred and filed in `FIXES.md`** by
§27 amendment 5, which checkpoint 3 gates by name.

### 32.1 `409 username_reserved` renders as "Something went wrong" — **fixed here**

| | |
|---|---|
| Where | `src/features/auth/model/error-copy.ts:5-32` and `src/features/auth/model/field-errors.ts:4-11` |
| What | `FRONTEND_INTEGRATION.md:278` lists `username_reserved` among the branchable codes and `:303-305` states it is a **409, not a 422**. `CODE_KEYS` has no entry, so `errorCopyKey` falls through to `errors.unknown`. `DOMAIN_FIELD_KEYS` has none either, so a field issue naming `username` resolves to `errors.validation_error_field`. `en.json:91` holds `validation.username_reserved`, reachable only from the client-side reserved-word check in `schemas.ts:44-46` |
| Why it is only nearly harmless | The client's own `RESERVED_USERNAMES` list pre-empts the common case, so the server code surfaces only when **the server's list grows beyond the client's copy** — precisely when the user most needs the real message |
| Why it is fixed here | §7.6 is already splitting the module that owns `DOMAIN_FIELD_KEYS` and §17.4 is already adding six entries to `CODE_KEYS`. Four lines (§17.4, §21) |

### 32.2 `SessionState.authenticated.user` is nullable in the code and non-null in the spec — **deferred**

| | |
|---|---|
| Where | `src/features/session/model/use-session.ts:13` versus `SPEC.md:1180` |
| What | The spec declares `user: UserResponse`; the implementation declares `user: UserResponse \| null` and produces it from `query.data?.user ?? null` (`:30`). The probe answers `user` optional (`openapi.json:691-714`), so the implementation is defensible — but it is not what the approved spec says |
| Why it matters here | Consumers must handle `user === null` **in addition to** `username === null`. §6.2's account menu is written against the implementation, so this branch is unaffected either way |
| Fix, deferred | Decide which is true and make the other match. One line, on an auth branch |

### 32.3 Two planned test suites were never written — **deferred**

| | |
|---|---|
| Where | `SPEC.md` §23.1 (two schema rows), §23.2 (the component suite), §23.3/§23.4 (E2E), against four test files and no `e2e/` directory |
| What, precisely | Of `SPEC.md` §21's eleven Critical Paths: **CPs 5, 6, 7, 9 and 11 have no guard at all**; **CP10**'s guard is §23.1's two schema tests, which `TESTS.md:46-51` plans and which are **not on disk**; **CPs 1 and 3 are guarded only in part**; **CP2 is fully guarded** by `refresh-lock.test.ts`, and CPs 4 and 8 by `refresh-lock.test.ts` and `safe-next.test.ts` |
| Why stated this precisely | r2 asserted a list wrong in both directions. The number propagates into §27's `CLAUDE.md` and `TESTS.md` edits, and a wrong number in a mandatory-reading document is the B-2 lesson this spec cites twice |
| Fix, deferred | This branch declines to add to the gap: §24 writes its own guards and §24.3 builds the E2E harness its scenario needs |
