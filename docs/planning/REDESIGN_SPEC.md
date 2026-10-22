# Spec: `github-shell` — the GitHub restructure of the web client

Spec version: **3**
Date: 2026-10-04 · revised **2026-10-10** (v2, after r1 REJECTED — 9 blocking, 11 advisory; **v3**,
after r2 REJECTED — 3 blocking, 8 advisory)
Task id: `github-shell` (no tracker key exists; branch slug used, as `PLAYBOOKS_SPEC.md` does)
Branch: `feature/github-shell`, worktree `.worktrees/github-shell`, branched from `feature/playbooks`
Brief: `docs/UI/DECISIONS.md` — fourteen settled decisions **R1–R14** and four standing assumptions
**A1, A2, A4, A5**, from the grilling of 2026-10-04. They are settled; this document turns them into
something implementable and does not reopen them.
Amends: **`PLAYBOOKS_SPEC.md` r6** (approved, built, three checkpoints closed). §5, §6, §10, §15 and
§16 of that document are superseded in part; **§7, §9, §13, §17, §23 and §24.1 are not touched** —
see §1.3 below, which derives that rather than asserting it.

---

## Changed in v3

Round 2 **REJECTED** v2: three blocking findings, eight advisory. It also confirmed that all nine of
r1's blockers are genuinely closed and that **every citation in v2 resolves** — the invented-reference
defect of r1 did not recur. All three blockers were local, and none required re-deriving anything:
two of them are test mutations that cannot red their own rows (the fourth and fifth cases of that
failure mode on this project), and one is a cache write of the wrong type.

| Finding | What changed, and where |
|---|---|
| **F-r2-1** | **§7.2 step 1 becomes a merge, not a replacement.** `patchPlaybook` answers a **`PlaybookSummaryResponse`** (`rename-playbook.ts:5-9`, `../monolith/docs/openapi.json:2379`) while `queryKeys.playbook(id)` holds a **`PlaybookResponse`** (`get-playbook.ts:5`), so v2's `setQueryData(queryKeys.playbook(id), renamed)` does not typecheck and, if forced, poisons the cache for four readers. The functional-updater form merges `title` and `updated_at` only. v2's justification was false in the one respect that decides correctness: `use-playbook-editor.ts:151` is safe because **`postPlaybook` returns a full `PlaybookResponse`** (`create-playbook.ts:7`). §2 gains the two return types as verified rows |
| **F-r2-2** | **T-2's mutation (a) is restated so that it writes.** Mounting `usePlaybookDraft` inside `PlaybookView` schedules nothing: `persist` is set only by `'edit'` (`use-playbook-draft.ts:383`), `'restoreStale'` (`:455`) and `'serverMoved'` (`:535`); `'loaded'` sets none (`:426-441`), and §6.2 puts no input on the page. The mutation now also **dispatches one `{ type: 'setOsTarget' }`** from the row-expand handler, so the persist effect at `:660-670` schedules a debounced write. The false clause — that the debounced write "arrives at the flush" — is deleted, as is the implication that mounting the hook is itself a CP-7 violation. The `pendingWrites` probe is kept: the review verified it sound |
| **F-r2-3** | **T-7's off-by-one moves inside `readStoredDrafts`.** v2 put it in `PlaybookView`, which T-7 never renders, so the row stayed green on all six cells — the same shape as F-r2-2, in the row that exists because of F-r1-5. `readStoredDrafts` is on the left-hand side's own path and `resolveLoad` is not (§6.3), so the mutation separates the two callers exactly as the row claims, and `draft-load.test.ts` and §24.1 row 9 stay green. The `baseVersionNumber === current − 1` fixture is marked load-bearing, with the reason |
| **A-r2-1** | §3.2.1 said "rounded **down** to two places so that no figure here flatters a value"; five of its eight figures are round-to-**nearest** values (4.12, 6.50, 4.52, 4.55, and B-8's 3.77). **The figures are right and the sentence was wrong** — three independent computations agree on the numbers and no AA verdict moves either way — so the sentence is corrected and no number is touched |
| **A-r2-2** | §5.3.1's rule binds the chrome; the **page below applies the gate it forbids** — `playbook-editor.tsx:82` returns an `ErrorPanel` whenever `query.error !== null`, regardless of `data`, so in cell C8 the editor's body is replaced. The document survives only because `usePlaybookDraft` is called at `:56`, **above** the early return — a load-bearing fact v2 nowhere stated. §7.3 now moves the editor's gate to `data === undefined`; §10 edge 16 and §5.3.1 say what survives and why; the panel's `<Link href={routes.home()}>` (`:254`) becomes a conditional **row 6** of §5.4. **Q5** and **B-13** record the alternative |
| **A-r2-3** | **T-8's "and only this row reds" was false**: both of its mutations also red T-3's containment assertion, which is the same invariant seen from the slot side. The overlap is now stated in T-8 and named as the single exception to §11's preamble, so that a reviewer who sees two rows red reads it as confirmation rather than as a bad mutation |
| **A-r2-4** | T-6's second control called `readStoredTheme()`, which is module-private (`theme-provider.tsx:19`) and which §3.3 and §12.1 do not export. Restated as `useThemeContext().theme` after mounting with `sh:theme='system'` — public surface, same assertion, still invariant under the mutation |
| **A-r2-5** | T-2's mutation (b) could not be written as specified: `envelopeOf` is module-private (`use-playbook-draft.ts:585`) and `model` is not in `PlaybookView`'s scope. Restated as `writeActiveSlotNow(<any valid envelope for playbookId>, null)` in a cleanup effect, which writes unconditionally (`draft-storage.ts:139-149`) |
| **A-r2-6** | §6.4's final bullet said `savedAt` is "absolute in `title`" in the section that had just deleted the key `playbooks.draft.pending.title`. It now says the HTML `title` **attribute** |
| **A-r2-7** | §5.2's lead line said "two entries added, one changed in arity, one removed". The block adds **three** and removes one, and **no surviving entry changes arity** — `playbookVersions(id, q?)` already has that signature at `routes.ts:32` |
| **A-r2-8** | T-17's column count wobbled: the v2 table said five, §7.2 said six. `PLAYBOOKS_SPEC.md:1033` has **six**; both now say six. The substance of A-1 is unaffected |
| **new** | **CP-7 gains a footnote**: `isDraftStorageAvailable`'s `sh:draft:probe` (`draft-storage.ts:62-74`) is **not** a fifth accessor — it removes the key in the same call and its only caller is `usePlaybookDraft` (`:644`), inside the editor. §9 gains the note that `playbook-copy.test.ts:5`'s regex scans **all** of `playbooks.*`, so the new `nav.*`, `about.*` and `sidebar.*` keys must clear `\brun\b` and `\bexecute\b` too |

**Left alone deliberately, because r2 confirmed them sound:** §5.3's one-tree rule and the 24-cell
enumeration (the element tree is *entailed* by the rule, not asserted, and Q-e needs no rule because
`queries.ts:25-31` sets neither `initialData` nor `placeholderData`); CP-7's closed four-member list;
T-1's split mutations; §7.2's ordering and §11.2's reverse control; T-6's controls; §6.2's scoping of
`PLAYBOOKS_SPEC.md:790`; the F-r1-8 correction; SPEC_INCORRECTNESS-2 and Q4's resolution; §13.3 and
§13.4, untouched; A-1's reordering; A-5, A-6, A-10 and the new edges.

---

## Changed in v2

Every edit below is against the finding id that forced it. Three claims of v1 were re-verified by the
coordinator and are **unchanged**: SPEC_INCORRECTNESS-1 (the theme default lives in
`theme-provider.tsx:20,22,35` and `app/layout.tsx:11`), P-9 (`playbook_repository.py:102` orders by
`created_at DESC` while the row renders `updated_at`), and the fact that dark `--fgColor-subtle` fails
AA — though its arithmetic is corrected below.

| Finding | What changed, and where |
|---|---|
| **F-r1-1** | §5.3 is **re-derived, not patched**: §5.3.1 states one stable element tree on every render, §5.3.2 enumerates the query axis (four reachable cells, one unreachable), §5.3.3 the route axis, and **§5.3.4 enumerates all twenty-four cells of the cross-product with the element tree stated for each**. The gate is `data === undefined`, never `status`; the container width is a function of the pathname alone. §1.3 gains a **fifth row** — the dual question, "is the editor unmounted when the user has *not* left it". New critical path **CP-9** and new test row **T-8**. §1.2's risk 3, §10 edges 8 and 13, a new §10 edge 20, and assumption B-3 are all restated to match |
| **F-r1-2** | **CP-7 is now a closed enumeration of four non-editor accessors** (N-1's prune, T-17's two `clearDraft` calls, T-18's `writeDraft`, L8's delete inside `readDraft`), not an absolute with one exception. §1.3's third row and the Summary's first "skimmed" item are aligned to it |
| **F-r1-3** | **T-2's mutation is replaced.** `flushActiveSlot` returns early when no write is pending (`draft-storage.ts:153-154`) and the read page schedules none, so the named mutation was inert — the third such case on this project. The new mutations write unconditionally, and T-2's assertion widens from two seeded keys to the whole `sh:draft:` key set plus an observable check that no pending write exists |
| **F-r1-4** | **T-1 is split into two mutations**, (a) gate on `active !== null` → reds L2 alone, (b) drop the set-aside line from L6's line list → reds L6 alone |
| **F-r1-5** | **T-7 added** — the banner's cell and the editor's `loadedAs` compared over the same seeded storage and the same `PlaybookResponse`, with the off-by-one mutation that reds it while leaving both existing suites green. **T-8 added** for F-r1-1. CP-8's guard list is restated; "true by construction" is withdrawn (see A-2) |
| **F-r1-6** | §7.2 now requires a synchronous `setQueryData` on `queryKeys.playbook(id)` from the 200 body **before** the invalidation, mirroring the create path at `use-playbook-editor.ts:151`. The claim "the defect dissolves" is withdrawn: F-r2-2's fix was synchronous and an invalidation alone reintroduces its symptoms for a round trip, permanently if the refetch fails. §11.2's rename row gets a mutation that reds without a round trip. *(v3 corrects the **form** of that write — see F-r2-1 — not the requirement.)* |
| **F-r1-7** | §6.2 states that `PLAYBOOKS_SPEC.md:790`'s "steps are never collapsed" is **scoped to the editor** and why the read page is exempt. The supersession bookkeeping is corrected in the Summary and in §13 amendment 1: the toolbar lives in §10.1's composition block at `:719`; §10.3 is the step row and is **scoped, not superseded** |
| **F-r1-8** | §5.3.5's third reason for B-2 is **re-cited honestly** to `PLAYBOOKS_STATE.md:726` and restated as the real argument. v1 cited a finding of the 2026-10-04 visual pass that **does not exist** — the pass has seven findings and none is about a crowded toolbar band. This was the worst defect in a document whose method is "derived rather than asserted", and it is named as such |
| **F-r1-9** | T-6 is restated: the mutation reds the **no-key assertion alone**; the other two are **controls**, invariant under it by design |
| **A-1** | §6.4's four reasons are **reordered** — the L4/L6 two-document argument leads — and reason 1 is restated as a cost, not an impossibility. T-17's row is quoted with **all six** of its columns, including the phase column reading `deleted`, so the symmetry with T-11 is visible instead of hidden |
| **A-2** | §6.4's invariant drops "true by construction" and states its condition; §10 edge 6 is named as the honest residual, and T-7 as what bounds it |
| **A-3** | `playbooks.draft.pending.title` is **removed from §9**. It appeared in no row of §6.4's render table and would have broken T-1's "the set-aside line only" assertions. New assumption B-11 |
| **A-4** | §5.3.3's premise is corrected: `usePathname` is **not** locale-stripped — `shared/i18n/navigation.ts:6` re-exports it straight from `next/navigation`. The conclusion survives because this app has no locale segment, and the sentence that says what must be revisited if one is added is now in the document |
| **A-5** | §7.2 specifies that `PlaybookSettingsSkeleton` replaces **the whole rename section** while the query is pending, and says that *that* is what makes dropping the toolbar's F-r2-1 resync safe |
| **A-6** | §4.3: the Playbooks band — heading included — is owned by `PlaybookNavList` and renders **nothing at all** when its own query has no data. The "the centre owns the error" justification is restricted to page 1, where the two observers are the same query |
| **A-7** | §3.2.1's ratios are recomputed (4.12 / 5.07 / 6.50 / 4.55; v1 ran 0.02–0.05 optimistic) and two pairs are added: subtle on `--bgColor-muted` (**4.64:1**, the narrowest subtle pair) and white on light `--button-primary-bgColor-rest` (**4.52:1**, the narrowest text pair). Checkpoint 1's contrast check is extended to both |
| **A-8** | §3.1's "`@primer/primitives` wins" clause is **deleted**. The package is not a dependency of this repo, is unpinned, and the dark column already mixes two Primer vintages; taken literally the clause authorised pulling `fgColor-default` to `#f0f6fc`, contradicting R2 |
| **A-9** | §8.1 states that `PlaybookList` loses its own `--container-md` wrapper (`playbook-list.tsx:90`), as §8.2 already said for `VersionHistory` |
| **A-10** | §8.3's mismatch guard compares `version.playbook_id !== playbook.id` — **response to response**. FastAPI parses UUIDs case-insensitively, so comparing against the raw route param would `notFound()` a legitimate uppercase URL. T-4 gains the case assertion and a second mutation |
| **A-11** | §13 amendment 3 names that §4.2 **reverses** a line of the completed visual pass (`PLAYBOOKS_STATE.md:830`) and cites the authority for doing so (R1, R7, the three screenshots) |
| **new** | **SPEC_INCORRECTNESS-2**: v1's §5.3 gave the frozen-version breadcrumb a tail reading `Version {n}` that the chrome has no data to fill — it holds the playbook, not the version. Resolved in §5.3.3 by dropping the tail; `BreadcrumbTail` leaves `PlaybookBreadcrumb`'s props. Q4 records the alternative |

---

## Summary

| | |
|---|---|
| Status | COMPLETE |
| Open questions | 5 (blocking: **0**). `DECISIONS.md`'s one open question — does the read-page banner offer discard — is **resolved in §6.4**, not deferred |
| Contract changes | **NO** to the API. **YES** to this repo's own surfaces: `routes.ts`, `tokens.css`, `theme-provider.tsx`, `PlaybookDraft`, `PlaybookEditor` (the hook), `EditorToolbarProps`, `ReadOnlyStepProps`, `VersionRowProps`, the feature index and both message files. All in §12 |
| Cross-module impact | `frontend/` only. **One** new backend flag (P-9, §12.3). No monolith code change is proposed or permitted |
| Supersession | `PLAYBOOKS_SPEC.md` §5, §6.2 (width only), **§10.1's composition line at `:719`** (the toolbar loses title/rename and the overflow menu), §15, §16, and the "only place `hash_id` appears" sentence of §16.2 (R6). **§10.3's `:790` sentence is *scoped*, not superseded** (§6.2, F-r1-7) |
| Recommended next step | adversarial spec review (`spec-critic`), then checkpoint 1 |

**Six things that will be got wrong if this is skimmed:**

1. **A layout may not change the element tree around `{children}` as a function of query state.** v1
   did, and it unmounted a mounted, dirty editor on a failed refetch with no navigation. §5.3.1 is the
   rule, §5.3.4 the enumeration that proves it holds in all twenty-four cells, **CP-9** the invariant
   and **T-8** the test. §7.3 applies the same gate one level down, inside the editor (A-r2-2).
2. **The read page writes no draft key and deletes none except the one `readDraft` already deletes for
   every caller.** It reads two keys through `readStoredDrafts` and renders a sentence; L8's
   delete-on-parse-failure (`draft-storage.ts:87`) is inherited, not added. **CP-7 is a closed
   enumeration of four non-editor accessors** (§16), not an absolute — a false absolute is either
   ignored or "enforced" by deleting N-1. That enumeration is why §13.3's eight cells and §13.4's
   transition table survive the read/edit split untouched (§6.4, CP-3).
3. **There is one draft classifier and two callers.** The read-page banner and `resolveLoad` must
   derive the cell from the same pure function (§6.3). Sharing the function guarantees *same inputs ⇒
   same cell* and nothing about the two callers being given the same inputs — which is why **T-7**
   exists, why its mutation belongs **inside `readStoredDrafts`** (F-r2-3), and why §6.4's invariant is
   stated with its condition (A-2).
4. **`/edit` renders no tab strip.** Not styling: the tab strip would be three more always-visible
   in-app links out of a mounted editor, and §13.1 counts those deliberately (§5.3.5).
5. **Rename and delete leave the editor entirely** (R8), so `usePlaybookDraft.onRenamed` becomes
   unreachable and is **removed** — but its *effect* does not become unnecessary. §7.2 keeps the
   synchronous cache update that F-r2-2's fix introduced, on the settings page, before the
   invalidation — as a **merge of two fields**, because `PATCH` answers a summary, not the full
   playbook (F-r2-1). `T-17`'s disk half is invoked from `usePlaybookSettings`.
6. **All new copy goes under `playbooks.*`**, with no exception, precisely so the shipped CP-6 guard
   (`playbook-copy.test.ts`) keeps covering it without being modified (§9) — which also means the new
   `nav.*`, `about.*` and `sidebar.*` keys are inside that guard's regex, not beside it.

---

## 1. Baseline Assessment

### 1.1 Landscape

| Dimension | Assessment |
|---|---|
| Modules / services touched | `frontend/` only. **New:** `src/widgets/app-sidebar/`, `src/app/(app)/playbooks/[id]/{layout,settings,edit}`, `src/app/(app)/playbooks/[id]/versions/[versionId]/`, eleven files under `features/playbooks/{model,ui}`. **Modified:** `shared/styles/tokens.css`, `shared/config/routes.ts`, `shared/providers/theme-provider.tsx`, `app/layout.tsx`, `widgets/app-topbar/app-topbar.tsx`, nine files under `features/playbooks/`, both message files. **Deleted:** `src/app/(app)/versions/[id]/page.tsx`, `features/playbooks/ui/playbook-card.tsx` |
| Contracts affected | **None owned by the backend.** No request, response, status, field path or error code changes. The eight endpoints and their schemas are used exactly as `PLAYBOOKS_SPEC.md` §3 verified them |
| Persistent data changes | **None.** `sh:draft:<id>` and `sh:draft:<id>:deferred` keep their schema, their suffixes and their five deletion causes. `sh:theme` keeps its three values and is **not** migrated (§3.3) |
| External dependencies | None added. No npm change — in particular **`@primer/primitives` is not and does not become a dependency** (§3.1) |

| Factor | Level | Rationale |
|---|---|---|
| Component count | **HIGH (6+)** | shell (sidebar, topbar) · home list · playbook chrome · read page · editor · settings · versions · frozen version |
| Interface changes | **INTERNAL** | the client publishes no interface; six branch-local surfaces change (§12.1) |
| Data migration | **NONE** | no key is read, rewritten, renamed or version-bumped |
| Performance-critical impact | **INDIRECT** | one extra `playbook(id)` query observer per playbook route (deduped, §5.3); the read page replaces 256 controlled inputs with 256 static rows, which is strictly cheaper |

### 1.2 Risk check — the three most likely failures

1. **A layout unmounts a mounted editor.** The new `[id]` layout sits above `/edit`, observes the
   same query the editor's publish path refetches, and therefore re-renders on events the user did
   not cause. If its element tree varies with that query, React remounts everything below it and —
   under T-7q — destroys a memory-only working document with no click. Mitigated structurally by
   §5.3.1's one-tree rule, enumerated in §5.3.4, asserted by **CP-9** and **T-8**. *This is the
   failure that rejected v1.* The same failure shape exists one level down, inside the editor's own
   load gate, and §7.3 closes it (A-r2-2).
2. **The read-page banner drifts from the editor's load rule.** The banner describes keys the user
   cannot see; if it describes them differently from how the next editor mount will interpret them,
   the user acts on a false statement. Mitigated by one classifier with two callers (§6.3), by the
   banner's text being a function of the cell (§6.4), and — because a shared function does not
   guarantee shared *inputs* — by **T-7**, which compares the two callers at the seam.
3. **A write or delete leaks onto the read page.** A convenience "discard" or a stray
   `flushActiveSlot` on an unmount path turns a read-only page into a sixth deletion cause outside
   §13.4's five. Mitigated by §6.4's refusal, by CP-7's closed enumeration, and by test row **T-2**.

**Prior art.** `UnderlineNav`/`UnderlineNavItem` already exist and are unused — they are exactly R8's
tab strip. `Panel` + `PanelRow` already render a framed row list in `VersionHistory` — that is R12.
`ReadOnlyStep` already renders a step as text — R11 adds a disclosure to it.

### 1.3 Why §13 survives, derived rather than asserted

`PLAYBOOKS_SPEC.md` §13.3's eight load cells and §13.4's transition table change only if one of
**five** things happens. None does. The fifth row is the dual of the first, and v1 did not ask it.

| Could change §13 | Does this design do it? |
|---|---|
| The editor stops being unmounted when the user leaves it | **No.** R3 makes `/edit` a real route, so leaving is still an unmount; §13.5's unmount flush and `beforeunload` are unaltered (§7.1) |
| **Is the editor unmounted when the user has *not* left it?** | **No — and this is the question v1's four rows never asked.** The only new component above `/edit` is `PlaybookChrome`, and §5.3.1 binds it to one element tree on every render, so no query state it observes can change `{children}`'s type or position. v1 failed this row at cell **C8** of §5.3.4 — `/edit`, refetch failed with data still cached — which `use-playbook-editor.ts:141` reaches before **every** edit-mode publish. Guarded by **CP-9** and **T-8**. The *page* below the chrome answers the same question for itself in §7.3 |
| A second surface puts a draft on screen or in an editable control | **No.** The read page renders `StepResponse` values as text. There is no input, no reducer and no `usePlaybookDraft` on it (§6.2) |
| A second surface writes or deletes a draft key | **Four do, and the list is closed and mostly inherited** — N-1's prune, T-18's `writeDraft`, L8's delete inside `readDraft`, and T-17's two `clearDraft` calls, the only one this branch moves (§7.2). Three of the four are unchanged code. The read page adds no fifth (§6.4, CP-7) |
| A load cell gains a case | **No.** The read page consumes the same six cells through the same function and adds none (§6.3) |

Two consequences the implementer must not "improve":

- `setAsideSlot` stays in memory and dies on unmount (implementer note 1 in `PLAYBOOKS_STATE.md`).
  The read page therefore cannot know about the T-7q fallback, and must not: it classifies **disk**,
  and disk is exactly what the next mount will classify.
- The chrome of §5.3 mounts a second observer on `queryKeys.playbook(id)` while the editor is
  mounted. A background refetch cannot re-enter §13.3, because `usePlaybookDraft`'s load effect is
  gated on `phase === 'loading'` (`use-playbook-draft.ts:655`). This is the same property F-r2-2
  relied on and must not be loosened — **and §5.3.1 is what keeps it true**, because a remount would
  reset the model to `INITIAL` (`use-playbook-draft.ts:138-154`), putting `phase` back to `'loading'`
  and re-entering §13.3 through the layout rather than through the hook.

### 1.4 Exit condition

**Proceed.** One deliverable: five routes become seven and the shell changes with them; no half of it
ships alone. §11 puts four review checkpoints inside the one branch.

---

## 2. Verified starting state

Read from the worktree on 2026-10-04; the last five rows re-read on 2026-10-10 for v2, and the final
four added the same day for v3.

| Claim | Verified how | State |
|---|---|---|
| Five routes exist under `(app)` | `app/(app)/**` | `/`, `/playbooks/new`, `/playbooks/[id]`, `/playbooks/[id]/versions`, `/versions/[id]` |
| `tokens.css` holds Notion values under Primer names | `tokens.css:2-154` — `#2383e2`, `#37352f`, `#191919` | **true**, and `CLAUDE.md:25` already claims Primer. R2 makes the claim true |
| Theme default | `theme-provider.tsx:20,22,35` (three `'system'` literals) **and** `app/layout.tsx:11` (`|| 'system'`) | **four** literals, not one; `use-theme.ts` is a three-line re-export and holds none (§3.3, SPEC_INCORRECTNESS-1) |
| `UnderlineNav` | `underline-nav.tsx`, 52 lines, **no call site** | ready for R8 unchanged |
| `GET /playbooks` ordering | `playbook_repository.py:102` — `created_at DESC, id DESC` | **not** `updated_at`. The sidebar must not claim recency (§4.3, P-9) |
| `ReadOnlyStep` | `read-only-step.tsx` — always expanded, hash in the header | R11 adds a disclosure mode (§6.2) |
| `playbook-copy.test.ts` | scans **`playbooks.*` only**, both locales, regex at `:5` | §9's rule is built around this |
| `readDraft` deletes an unparseable envelope | `draft-storage.ts:87` | L8 is already free for any caller, including the read page |
| `PlaybookResponse.current_version` has **no** `step_count` | И-2 in `PLAYBOOKS_STATE.md`; `api/types.ts` | the rail counts `current_version.steps.length` (§6.5) |
| `routes.version(id)` call sites | `version-row.tsx:38` only | one call site moves (§8.2) |
| `routes.profile` call sites | **none** in `src/` | left declared and unused; see OUT OF SCOPE |
| **The editor refetches the chrome's query before every publish** | `use-playbook-editor.ts:141` (`fetchQuery`), `:164` (invalidate after 201); retry policy `query-client.ts:13-14` | a failed refetch leaves `status: 'error'` **with data** — cell Q-d of §5.3.2 (F-r1-1) |
| **`flushActiveSlot` is inert without a pending write** | `draft-storage.ts:151-159`, early return at `:153-154` | v1's T-2 mutation could not red anything (F-r1-3) |
| **`usePathname` is not locale-stripped** | `shared/i18n/navigation.ts:6` — a bare re-export of `next/navigation`; no `routing.ts`, no middleware prefix, `getLocale()` in `app/layout.tsx:33` | the premise of §5.3.3 is corrected; the conclusion survives (A-4) |
| **`@primer/primitives` is not a dependency** | `package.json` — no `primer` entry of any kind | §3.1's "the package wins" clause is deleted (A-8) |
| Dark `--fgColor-subtle` today | `rgba(255,255,255,0.28)` ≈ **3.2:1** on `#191919` | already below AA, and `field.tsx:60` uses it for `aria-describedby` text (§3.2) |
| **`PATCH /playbooks/{id}` answers a *summary*** | `rename-playbook.ts:5-9` → `PlaybookSummaryResponse`; `../monolith/docs/openapi.json:2379`; `api/types.ts:44-65` | no `default_context`, and `current_version` is a `VersionSummaryResponse` with `step_count` and **no `steps`** — §7.2 step 1 must merge, not replace (F-r2-1) |
| **`POST /playbooks` answers the full response** | `create-playbook.ts:7` → `PlaybookResponse` | which is why `use-playbook-editor.ts:151` may write its body into the cache wholesale, and why it is **not** the precedent v2 took it for |
| **`persist` is set by three model actions only** | `use-playbook-draft.ts:383` (`'edit'`), `:455` (`'restoreStale'`), `:535` (`'serverMoved'`); `'loaded'` sets none (`:426-441`) | mounting the hook schedules no write, so T-2's mutation (a) must also dispatch (F-r2-2) |
| **The editor gates on `query.error !== null`, not on `data`** | `playbook-editor.tsx:79-91`; `usePlaybookDraft` is called at `:56`, above it; the panel's home link at `:254` | in cell C8 the editor's *body* is replaced while the chrome holds still; the document survives on hook order alone (§7.3, §10 edge 16, A-r2-2) |

---

## 3. The palette (R2) and the default theme (R14)

### 3.1 Scope

R2 changes **values only**. No token is added, renamed or removed except the two layout sizes of
§4.1, and no call site changes colour class — every component already reads `var(--…)` through the
`@theme inline` map in `globals.css:8-54`. `CLAUDE.md`'s rule that no colour literal may live outside
`src/shared/styles/` is what makes this a one-file change.

Source: GitHub Primer primitives, themes `light` and `dark`. The three values R2 names —
`#0d1117`, `#e6edf3`, `#2f81f7` — are the anchors, and the rest of each column is the same theme
family rather than a hand-mixed approximation.

> **The table in §3.2 is the specification.** `@primer/primitives` is **not** a dependency of this
> repository, is pinned nowhere in it, and the dark column below already mixes two Primer vintages by
> design. A disagreement between a published Primer version and a row below is therefore a **finding
> to raise**, not a licence to overwrite the value. v1 said the package wins; taken literally that
> authorised pulling `--fgColor-default` to Primer's current `#f0f6fc`, which contradicts R2's
> `#e6edf3` — a settled decision this document may not reopen (A-8).

### 3.2 `tokens.css` in full

`:root` is the light theme, `.dark` the dark one, exactly as today.

| Token | Light | Dark |
|---|---|---|
| `--bgColor-default` | `#ffffff` | `#0d1117` |
| `--bgColor-muted` | `#f6f8fa` | `#151b23` |
| `--bgColor-inset` | `#f6f8fa` | `#010409` |
| `--overlay-bgColor` | `#ffffff` | `#151b23` |
| `--overlay-backdrop-bgColor` | `rgba(101, 113, 133, 0.25)` | `rgba(1, 4, 9, 0.8)` |
| `--bgColor-neutral-muted` | `rgba(175, 184, 193, 0.2)` | `rgba(99, 110, 123, 0.4)` |
| `--skeleton-bgColor` | `rgba(175, 184, 193, 0.2)` | `rgba(99, 110, 123, 0.2)` |
| `--control-bgColor-rest` | `#f6f8fa` | `#212830` |
| `--overlayColor-hover` | `rgba(129, 139, 152, 0.1)` | `rgba(99, 110, 123, 0.1)` |
| `--overlayColor-active` | `rgba(129, 139, 152, 0.2)` | `rgba(99, 110, 123, 0.2)` |
| `--overlayColor-selected` | `rgba(129, 139, 152, 0.15)` | `rgba(99, 110, 123, 0.15)` |
| `--fgColor-default` | `#1f2328` | `#e6edf3` |
| `--fgColor-muted` | `#656d76` | `#9198a1` |
| `--fgColor-subtle` | `#6e7781` | `#7d8590` ← **deviation, §3.2.1** |
| `--fgColor-onEmphasis` | `#ffffff` | `#ffffff` |
| `--fgColor-accent` | `#0969da` | `#2f81f7` |
| `--fgColor-success` | `#1a7f37` | `#3fb950` |
| `--fgColor-attention` | `#9a6700` | `#d29922` |
| `--fgColor-danger` | `#cf222e` | `#f85149` |
| `--fgColor-disabled` | `#8c959f` | `#656c76` |
| `--borderColor-default` | `#d0d7de` | `#3d444d` |
| `--borderColor-muted` | `#d8dee4` | `rgba(61, 68, 77, 0.7)` |
| `--borderColor-neutral-emphasis` | `#6e7781` | `#6e7681` |
| `--borderColor-accent-emphasis` | `#0969da` | `#1f6feb` |
| `--borderColor-danger-emphasis` | `#cf222e` | `#da3633` |
| `--borderColor-disabled` | `rgba(129, 139, 152, 0.2)` | `rgba(110, 118, 129, 0.2)` |
| `--borderColor-accent-muted` | `rgba(84, 174, 255, 0.4)` | `rgba(56, 139, 253, 0.4)` |
| `--borderColor-success-muted` | `rgba(74, 194, 107, 0.4)` | `rgba(46, 160, 67, 0.4)` |
| `--borderColor-attention-muted` | `rgba(212, 167, 44, 0.4)` | `rgba(187, 128, 9, 0.4)` |
| `--borderColor-danger-muted` | `rgba(255, 129, 130, 0.4)` | `rgba(248, 81, 73, 0.4)` |
| `--underlineNav-borderColor-active` | `#fd8c73` | `#f78166` |
| `--bgColor-accent-emphasis` | `#0969da` | `#1f6feb` |
| `--bgColor-accent-muted` | `#ddf4ff` | `rgba(56, 139, 253, 0.1)` |
| `--bgColor-success-muted` | `#dafbe1` | `rgba(46, 160, 67, 0.15)` |
| `--bgColor-attention-muted` | `#fff8c5` | `rgba(187, 128, 9, 0.15)` |
| `--bgColor-danger-muted` | `#ffebe9` | `rgba(248, 81, 73, 0.1)` |
| `--button-primary-bgColor-rest` | `#1f883d` | `#238636` |
| `--button-primary-bgColor-hover` | `#1a7f37` | `#2ea043` |
| `--button-primary-bgColor-active` | `#197935` | `#1f7a32` |
| `--button-danger-bgColor-rest` | `#cf222e` | `#da3633` |
| `--button-danger-bgColor-hover` | `#a40e26` | `#b62324` |
| `--button-danger-bgColor-active` | `#8c0d1f` | `#8e1519` |
| `--button-default-bgColor-rest` | `transparent` | `transparent` |
| `--button-default-bgColor-hover` | `rgba(129, 139, 152, 0.1)` | `rgba(99, 110, 123, 0.1)` |
| `--button-default-bgColor-active` | `rgba(129, 139, 152, 0.2)` | `rgba(99, 110, 123, 0.2)` |
| `--button-invisible-bgColor-hover` | `rgba(129, 139, 152, 0.1)` | `rgba(99, 110, 123, 0.1)` |
| `--button-invisible-bgColor-active` | `rgba(129, 139, 152, 0.2)` | `rgba(99, 110, 123, 0.2)` |
| `--control-bgColor-disabled` | `rgba(175, 184, 193, 0.2)` | `rgba(110, 118, 129, 0.1)` |
| `--avatar-1 … --avatar-8` | `#0969da` `#1a7f37` `#bc4c00` `#cf222e` `#8250df` `#bf3989` `#c4432b` `#59636e` | `#388bfd` `#3fb950` `#db6d28` `#f85149` `#a371f7` `#db61a2` `#f0883e` `#7d8590` |
| `--focus-outlineColor` | `var(--bgColor-accent-emphasis)` (unchanged declaration) | same |
| `--focus-ringColor` | `rgba(9, 105, 218, 0.3)` | `rgba(31, 111, 235, 0.4)` |
| `--shadow-resting-small` | `rgba(31, 35, 40, 0.04) 0 1px 0` | `#3d444d 0 0 0 1px` |
| `--shadow-floating-small` | `#d0d7de 0 0 0 1px, rgba(31, 35, 40, 0.12) 0 6px 12px -3px, rgba(31, 35, 40, 0.12) 0 6px 18px 0` | `#3d444d 0 0 0 1px, rgba(1, 4, 9, 0.3) 0 6px 12px -3px, rgba(1, 4, 9, 0.4) 0 6px 18px 0` |

Everything else in `tokens.css` — sizes, radii, durations, easing, `--header-height`, the two
containers — is untouched except for the two additions of §4.1.

#### 3.2.1 The one deliberate deviation, with its arithmetic

Every ratio in this section is WCAG 2.x: channel `c/255`, linearised as `c ≤ 0.03928 ? c/12.92 :
((c+0.055)/1.055)^2.4`, luminance `0.2126R + 0.7152G + 0.0722B`, ratio `(L₁+0.05)/(L₂+0.05)`, rounded
**to the nearest** hundredth. **v1's figures ran 0.02–0.05 optimistic** and are corrected below
(A-7); three independent computations agree on the corrected numbers.

> **v2 said "rounded *down* … so that no figure here flatters a value". The sentence was wrong, not
> the arithmetic (A-r2-1).** Five of the eight figures in this section are round-to-nearest values
> and would read 4.11, 6.49, 4.51, 4.54 and 3.76 under round-down. **The numbers are correct as
> printed and must not be edited; the convention is.** No AA verdict here moves either way, and the
> margins quoted below — "clears AA by 0.02", "by 0.05" — are margins over 4.5, not over a rounding.

Primer's current dark `fgColor.subtle` is `#6e7681`. Against `#0d1117` that is **4.12:1**, below
WCAG AA for normal text. GitHub can afford it because it uses `fgColor.subtle` decoratively; this
client does not — `field.tsx:60` renders the whole `Field description` in it, and that includes
**D10's raw-shell notice**, which is an honesty statement, not decoration, and which A11Y-4 puts in
`aria-describedby`.

| Candidate | Contrast on `#0d1117` | v1 claimed | Verdict |
|---|---|---|---|
| `#6e7681` (Primer current) | **4.12:1** | 4.08 | refused — field descriptions fail AA |
| `#9198a1` (= `--fgColor-muted`) | **6.50:1** | 6.54 | refused — collapses the muted/subtle hierarchy |
| **`#7d8590`** | **5.07:1** | 5.09 | **adopted** — passes AA and stays visibly dimmer than muted |

Three further pairs, because `--bgColor-default` is not the only canvas a description sits on and
because the narrowest pair in the palette is not in the subtle family at all:

| Pair | Ratio | Why it is the one to watch |
|---|---|---|
| `#7d8590` on dark `--bgColor-muted` `#151b23` | **4.64:1** | the **narrowest subtle pair**. Panels, the About rail and the row list all use the muted canvas, so this — not the 5.07 above — is the figure the deviation actually has to clear |
| `#9198a1` on dark `--bgColor-muted` `#151b23` | **5.94:1** | muted stays comfortably clear on the same canvas, so the hierarchy survives the narrower background |
| `#ffffff` on light `--button-primary-bgColor-rest` `#1f883d` | **4.52:1** | the **narrowest text pair in the whole palette**, in either theme. It clears AA by 0.02; any future darkening of the label or lightening of the button breaks it silently, because no test watches a button's own contrast |

Light needs no deviation: `#6e7781` on `#ffffff` is **4.55:1** — it clears AA by 0.05, which is worth
knowing before anyone "tidies" it. `--fgColor-disabled` is exempt (disabled text carries no
information AA requires).

Record this arithmetic in `TESTS.md` under what is deliberately untested, so that the next reader who
"corrects" `#7d8590` back to Primer's value finds the reason rather than rediscovering it.

### 3.3 Dark by default (R14)

**The default lives in one constant, read by both places.** Today it is four literals in two files,
and R14 is exactly the change that makes them drift — a script saying `dark` and a provider saying
`system` produce a one-frame flash plus a provider that persists the wrong semantics.

> **SPEC_INCORRECTNESS-1 (minor, located).** `DECISIONS.md` R14 names "значение по умолчанию в
> `useTheme`". `src/features/preferences/model/use-theme.ts` is a three-line re-export of
> `useThemeContext` and contains no default. The defaults are
> `src/shared/providers/theme-provider.tsx:20`, `:22` and `:35`, plus
> `src/app/layout.tsx:11`. R14's decision stands; only its file pointer is wrong.

`shared/providers/theme-provider.tsx` gains two exports and loses four literals:

```ts
export const DEFAULT_THEME: ThemePreference
export const THEME_INIT_SCRIPT: string
```

- `DEFAULT_THEME` is `'dark'`.
- `readStoredTheme()` returns `DEFAULT_THEME` on the server branch and on an unrecognised value.
- `useState<ThemePreference>(DEFAULT_THEME)` is the initial preference.
- `THEME_INIT_SCRIPT` is today's script with `|| 'system'` replaced by the interpolated
  `DEFAULT_THEME`. The interpolation is a literal union member, so there is nothing to escape.
- `app/layout.tsx` imports `THEME_INIT_SCRIPT` and injects it. The `THEME_INIT_SCRIPT` const and the
  `dangerouslySetInnerHTML` string leave `app/`, which is composition-only by `CLAUDE.md`.

**What happens to a visitor who already has `sh:theme` in `localStorage`:** nothing, in every case,
including the case the caller is most likely to hit.

| Stored value | Before R14 | After R14 | Why |
|---|---|---|---|
| absent | follows the OS | **dark** | the only behaviour change R14 asks for |
| `'dark'` | dark | dark | an explicit choice always wins |
| `'light'` | light | light | as above |
| `'system'` | follows the OS | **follows the OS** | `'system'` is a *stored explicit choice*, not the absence of one |
| anything else | treated as `'system'` | treated as **`'dark'`** | the corrupt-value branch follows the default |

Note for T-6 (F-r1-9): in rows 2–4 the stored value **short-circuits the `||` in the init script and
the ternary in `readStoredTheme`**, so `DEFAULT_THEME` is never consulted. That is by design, and it
is why those rows are controls rather than assertions about the default.

There is **no migration, no key rewrite and no schema bump.** The cost is one support answer:
*a developer or tester who ever clicked "System" will not see the new default*, and the remedy is
`localStorage.removeItem('sh:theme')`. Say so in the PR body; it will otherwise be filed as a bug.

**An incidental repair.** Today, with no stored key and an OS preferring dark, the init script sets
`.dark`, the provider's first client render computes `light` (because `systemPrefersDark` starts
`false`) and the `applyResolvedTheme` effect strips the class for one frame before the mount effect
restores it. R14 removes the dominant case of that flash, because the default and the first render
now agree. The residual case — a stored `'system'` with an OS preferring dark — is unchanged in kind.
See Q2 for the one-line fix, which this spec does **not** mandate.

---

## 4. The shell

### 4.1 Two new size tokens

Added to `tokens.css` beside `--container-md` / `--container-lg`:

```
--sidebar-width: 264px
--rail-width: 296px
```

Sizes, not colours; they live in `shared/styles/` for the same reason the containers do.

### 4.2 The topbar (A4) — one change

The topbar survives and is **not** replaced by the sidebar. Its only change is width:
`app-topbar.tsx:20` drops `max-w-[var(--container-md)] mx-auto` and becomes full-bleed with `px-4`,
matching all three reference screenshots and removing the question of which container a full-bleed
page should align its header to.

> **This reverses a completed visual-pass change, deliberately.** `PLAYBOOKS_STATE.md:830` records
> that the list, the editor **and the topbar** were moved to `--container-md` on 2026-10-04, so that
> the topbar matched the content grid. R1 changes the information architecture the pass was tuning:
> with a sidebar on `/` and a `--container-lg` chrome on the playbook routes there is no longer one
> content width for the topbar to match, and all three screenshots show a full-bleed header. The
> authority for the reversal is R1, R7 and the screenshots — not taste — and §13 amendment 3 records
> it in `PLAYBOOKS_STATE.md` so the next reader does not take it for drift (A-11). The pass's other
> six findings stand untouched.

Not changed: the logo link, the "Playbooks" link and its `aria-current`, the "New playbook" primary
button, the account menu, `--header-height`. No hamburger is added — see §4.3; a toggle for a drawer
this spec does not build would be a control that cannot work (`CLAUDE.md` hazard #3).

### 4.3 `widgets/app-sidebar/` (R7)

```
src/widgets/app-sidebar/
  app-sidebar.tsx      AppSidebar
  index.ts
```

A widget rather than a feature component, by the same test §4.1 of `PLAYBOOKS_SPEC.md` applied to the
topbar: it composes **two** features — `features/session` for the account block and
`features/playbooks` for the playbook list — and a feature may reach another only through its
`index.ts`.

```ts
export function AppSidebar(): ReactNode
```

`'use client'` (session state and a query).

| Band | Contents | Source | Owned by |
|---|---|---|---|
| Account | `Avatar size={20}` + `@username`, as a `MenuLabel`-free static line | `useSession()`; omitted entirely when `user` or `username` is null, exactly as `account-menu.tsx:33` does | `AppSidebar` |
| Playbooks | heading `playbooks.sidebar.title` + the list | `features/playbooks` | **`PlaybookNavList`, heading included** |

**Which routes render it: `/` only (R7).** It is rendered by `app/(app)/page.tsx`, not by
`app/(app)/layout.tsx`. Composition in a page is the app layer's job; no other route composes it.

**No second "New playbook" call to action.** There are already two on `/` (topbar and empty-state
CTA) and the E2E had to scope past that ambiguity once (`PLAYBOOKS_STATE.md`, live run, 2026-10-03).

**Narrow viewport:** below Tailwind's `md` (768px) the sidebar is **not rendered at all** — a plain
`hidden md:block`, no drawer, no toggle, no JavaScript, no focus trap. This is affordable here and
only here: the sidebar is pure navigation into a list that the centre column of the same page shows
in full, with pagination. Nothing is reachable through the sidebar that is not reachable two
centimetres to its right. (GitHub cannot do this, because its dashboard sidebar is the *only* repo
list on that page.)

#### `PlaybookNavList`, in the feature

```ts
export function PlaybookNavList(): ReactNode
```

- **It owns the whole band, heading included.** The heading is not rendered by `AppSidebar`, so that
  one component can decide to render nothing at all and leave no orphaned heading behind.
- Reads `playbooksQueryOptions(1)` — **page 1, always**, so that on page 3 the sidebar is still a way
  back to the top of the list. On page 1 the query is the same observer the centre list already has
  and TanStack dedupes it; on any other page it is one extra request of 20 rows.
- Renders every item of that page as a `Link variant="plain"` to `routes.playbook(id)`, title only,
  truncated to one line, in a scrollable column. No metadata, no badges: metadata is the centre
  column's job and the two lists must not look like two attempts at the same thing.
- `aria-current="page"` is never set — the sidebar exists only on `/`, where none of its targets is
  the current page.
- Pending → three `Skeleton` rows. Empty → `playbooks.sidebar.empty`, one line, no CTA.
- **Error → the component returns `null`: no rows, no message, and no heading.** The reason v1 gave —
  "the centre column owns the error for the same query" — is **only true on page 1** (A-6). On
  `/?page=2` the sidebar observes `queryKeys.playbooks(1)` and the centre observes
  `queryKeys.playbooks(2)`: two different queries, either of which can fail alone, so the centre may
  be showing twenty healthy rows while the sidebar's own request is dead. Dropping the band entirely
  is correct in both cases and needs no page-dependent argument; the page-1 dedupe is then a bonus,
  not the justification.
- The heading says "your playbooks", **not** "recent": `GET /playbooks` is ordered
  `created_at DESC, id DESC` (`playbook_repository.py:102`), so a playbook edited today does not move
  up. See P-9.

---

## 5. Routes and the playbook chrome

### 5.1 The seven routes

All in `(app)`, all gated by `RequireSession` in the group layout, all `dynamic = 'force-dynamic'`,
every page a Server Component whose body is one client feature component — `PLAYBOOKS_SPEC.md`
§5.2's rule, unchanged and unrepeated here.

| Route | File | Client component | Data | Chrome (§5.3) |
|---|---|---|---|---|
| `/` | `(app)/page.tsx` | `<AppSidebar/>` + `<PlaybookList/>` in `<Suspense>` | `GET /playbooks?limit=20&offset=…` (×1 or ×2, §4.3) | — |
| `/playbooks/new` | `(app)/playbooks/new/page.tsx` | `<PlaybookEditor mode="create"/>` | none on mount | — |
| `/playbooks/[id]` | `(app)/playbooks/[id]/page.tsx` | `<PlaybookView playbookId/>` | `GET /playbooks/{id}` | breadcrumb + tabs, **Steps** |
| `/playbooks/[id]/edit` | `(app)/playbooks/[id]/edit/page.tsx` | `<PlaybookEditor mode="edit" playbookId/>` | `GET /playbooks/{id}` | breadcrumb only |
| `/playbooks/[id]/settings` | `(app)/playbooks/[id]/settings/page.tsx` | `<PlaybookSettings playbookId/>` | `GET /playbooks/{id}` | breadcrumb + tabs, **Settings** |
| `/playbooks/[id]/versions` | `(app)/playbooks/[id]/versions/page.tsx` | `<VersionHistory playbookId/>` | `GET /playbooks/{id}/versions?…` + `GET /playbooks/{id}` | breadcrumb + tabs, **Versions** |
| `/playbooks/[id]/versions/[versionId]` | `(app)/playbooks/[id]/versions/[versionId]/page.tsx` | `<VersionDetail playbookId versionId/>` | `GET /versions/{id}` + `GET /playbooks/{id}` | breadcrumb + tabs, **Versions** |

Plus one layout: `(app)/playbooks/[id]/layout.tsx`, a Server Component that awaits `params` and
renders `<PlaybookChrome playbookId={id}>{children}</PlaybookChrome>`. It holds no state, so
`biome.json:191-194`'s ban on `useState`/`useReducer` under `app/**` is untouched, and
`noDefaultExport`'s glob already covers `layout.tsx` (`biome.json:82-93`).

**Deleted:** `(app)/versions/[id]/page.tsx`. **No redirect is added** from the old URL: the route has
never been merged, let alone deployed, so no bookmark, no inbound link and no index entry exists.

`generateMetadata` stays static per route, because a server fetch is impossible (`PLAYBOOKS_SPEC.md`
§5.2, §25):

| Route | Title |
|---|---|
| `/playbooks/[id]` | `{playbooks.nav.steps} · {common.appName}` |
| `/playbooks/[id]/edit` | `{playbooks.nav.edit} · {common.appName}` |
| `/playbooks/[id]/settings` | `{playbooks.nav.settings} · {common.appName}` |
| `/playbooks/[id]/versions` and `…/[versionId]` | `{playbooks.versions.history} · {common.appName}` |

Loading, empty and error states per route are unchanged from `PLAYBOOKS_SPEC.md` §5.2's table, with
three additions: `/playbooks/[id]` loads as a header bar plus three collapsed-row skeletons;
`/settings` loads as `PlaybookSettingsSkeleton` (§7.2); `…/versions/[versionId]` keeps today's
single-step skeleton and gains the mismatch rule of §8.3.

### 5.2 `routes.ts` (A5)

`CONTRACT_CHANGE:` **three** entries added, one **removed**, and **no surviving entry changes
arity** — `playbookVersions(id, q?)` already carries its optional query object at `routes.ts:32`.
(v2 said "two entries added, one changed in arity, one removed"; A-r2-7.)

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
  playbookEdit(id: string): Href
  playbookSettings(id: string): Href
  playbookVersions(id: string, q?: { page?: number }): Href
  playbookVersion(playbookId: string, versionId: string): Href
}
```

- `playbookEdit(id)` → `/playbooks/<id>/edit`
- `playbookSettings(id)` → `/playbooks/<id>/settings`
- `playbookVersion(p, v)` → `/playbooks/<p>/versions/<v>`
- **`version(id)` is removed.** Compatibility: none needed — one call site (§8.2). Rollback: restore
  the entry and the `(app)/versions/[id]` directory.
- Both ids go through `encodeURIComponent`, as the existing entries do.
- `profile`, `settings`, `settingsSecurity` stay declared and unused, exactly as before. R4 cancels
  the profile *page*; deleting a declared route that nothing calls is tidy-up this branch does not
  own (OUT OF SCOPE).

### 5.3 `PlaybookChrome` — one element tree, breadcrumb, tabs, width

```ts
// features/playbooks/ui/playbook-chrome.tsx
export type PlaybookChromeProps = { playbookId: string; children: ReactNode }
export function PlaybookChrome({ playbookId, children }: PlaybookChromeProps): ReactNode
```

`'use client'` — `usePathname()` and one query. It lives in `features/playbooks`, **not** in
`widgets/`, because it composes exactly one feature; the topbar is a widget because it composes two.

It reads `playbookQueryOptions(playbookId)`. The same query is read by every page beneath it;
TanStack dedupes, and because the layout persists across tab navigation the title and the tab strip
do not flash when the user moves between tabs.

#### 5.3.1 The render contract — the rule that outranks everything else in this section

> **`PlaybookChrome` renders the same element tree on every render, for every query state and every
> route beneath `/playbooks/[id]`.** Exactly one container element, exactly three children in a fixed
> order. The only things that vary are the container's `className` — computed from the pathname
> alone — and whether each of the first two children is its component or `null`.

```
<div className={containerClassFor(pathname)}>
  {breadcrumbSlot}      position 0 — <PlaybookBreadcrumb/> or null
  {tabsSlot}            position 1 — <PlaybookTabs/> or null
  {children}            position 2 — ALWAYS, same type, same position, every render
}</div>
```

Why this is a rule and not a preference. React reconciles by position and element type. v1 said that
while the query was pending **or errored** the chrome rendered `{children}` *and nothing else*, and
wrapped it in a container only on success. Moving `{children}` from being the chrome's only child to
being the third child of a `<div>` is **an unmount of the entire subtree and a fresh mount** — with
no navigation, no route change and no user action. On `/edit` that destroys a mounted, dirty
`PlaybookEditor`, and it is reachable with today's code:

- `use-playbook-editor.ts:141` calls `queryClient.fetchQuery(playbookQueryOptions(playbookId))`
  before **every** edit-mode publish, and `:164` invalidates the same key after a 201 — the very
  query the chrome now observes.
- A pre-publish refetch that fails (offline, or a 500 past the two retries at `query-client.ts:13-14`)
  leaves that query in `status: 'error'` **with `data` still present** — cell Q-d below.
- Under v1's rule the chrome collapses to bare `{children}` and the editor remounts. Under **T-7q**,
  where `setAsideSlot === 'active'`, the unmount flush is a deliberate no-op
  (`draft-storage.ts:117-120`), so the memory-only working document is destroyed by a network hiccup,
  with no click and no warning.
- It also defeats §1.3's own defence. A remount resets the model to `INITIAL`
  (`use-playbook-draft.ts:138-154`), so `phase` is `'loading'` again and the §13.3 load path is
  re-entered. The gate §1.3 leans on — "a background refetch cannot re-enter §13.3, because the load
  effect is gated on `phase === 'loading'` (`use-playbook-draft.ts:655`)" — would be loosened **by
  the layout, not by the hook**, which is precisely the kind of remote action-at-a-distance six
  rounds of review on §13 were spent eliminating.

Two consequences, both binding:

1. **Width is a function of the pathname only.** Never of `status`, `isPending`, `isFetching`, `data`
   or an error. A container class that depends on query state is survivable in itself, but it is the
   same conditional one refactor away from becoming a conditional *element*, which is not.
2. **The slots gate on `data === undefined`, never on `status`.** `status === 'error'` with cached
   data is a normal, reachable state here, and blanking the chrome in it is the collapse this rule
   forbids.

**What the chrome never renders, in any cell:** an error panel, a retry control, or a skeleton. The
page below owns all three. A skeleton that resolves into nothing is worse than a beat of plain
content, and a breadcrumb or tab drawn around a 404 is a link to a page that is not there
(`CLAUDE.md` hazard #3) — which `null` slots prevent **without** changing the tree.

**This rule binds the chrome. It does not, today, bind the page below it** — and on `/edit` the page
applies exactly the gate this section forbids. `playbook-editor.tsx:82` returns an `ErrorPanel`
whenever `query.error !== null`, **regardless of whether `data` is present**, so in cell **C8** the
chrome holds still while the editor's *body* is replaced. The working document survives that swap,
but only because `usePlaybookDraft` is called at `playbook-editor.tsx:56`, **above** the early
return at `:79-91`: the hook is never unmounted, so the model, the pending write and `setAsideSlot`
are all intact and the panel is a cover over a living editor rather than its destruction. That is a
load-bearing fact about hook order which v2 nowhere stated and nothing tests, and on a 404 the same
branch calls `notFound()`, which **does** unmount the subtree. **§7.3 closes both by moving the
editor's own gate to `data === undefined`**; Q5 records accepting the body swap as pre-existing
instead (A-r2-2).

#### 5.3.2 The query axis

`playbookQueryOptions` sets neither `initialData` nor `placeholderData` (`queries.ts:25-31`), so four
cells are reachable and one is not.

| Cell | `status` | `data` | How it is reached | Slots |
|---|---|---|---|---|
| **Q-a** | `pending` | `undefined` | cold mount with nothing in cache | both `null` |
| **Q-b** | `error` | `undefined` | the first fetch failed — 404, 403, 422 on the id, or 5xx past two retries | both `null` |
| **Q-c** | `success` | present | the normal case, and every tab navigation after the first | both rendered |
| **Q-d** | `error` | **present** | **a refetch failed with the previous value still cached** — the pre-publish `fetchQuery` (`use-playbook-editor.ts:141`), the post-201 invalidation (`:164`), a page's own `retry()` | **both rendered**, from the cached value |
| Q-e | `pending` | present | **unreachable**: no `initialData`, no `placeholderData`. If either is ever added it falls to the data-present branch through the `data === undefined` gate and needs no new rule | both rendered |

**Q-d is the entire reason the gate is `data === undefined` and not `status`.** The page below owns
the error — it is the page that knows whether a stale rendering is honest — and in Q-d the chrome
still has a title it can name truthfully. v1 gated on `status` and therefore treated Q-d as Q-b.

#### 5.3.3 The route axis

Selection is derived from the pathname by comparison against `routes.*` values, never against a path
literal (`CLAUDE.md`: no path string literals).

> **On `usePathname` (A-4).** `shared/i18n/navigation.ts:6` re-exports `usePathname` **straight from
> `next/navigation`**. It is *not* locale-stripped, and v1 said it was. The conclusion survives on a
> different premise: this app has **no locale segment in any URL** — `next-intl` negotiates through
> `getLocale()` (`app/layout.tsx:33`) and `shared/i18n/request.ts`, with no `routing.ts`, no path
> prefix and no middleware rewrite — so the full pathname and the locale-less `routes.*` are directly
> comparable as they stand. **If a locale segment is ever introduced, every comparison in §5.3 and
> §5.4 must be revisited**, and this sentence is the marker that says so. Page 1 never appears in a
> `routes` query string, so `routes.playbookVersions(id)` is a clean prefix.

| Row | `pathname` | Breadcrumb | Tab | Container |
|---|---|---|---|---|
| **R-1** | `=== routes.playbook(id)` | `{title}`, plain text, `aria-current="page"` | **Steps** current | `--container-lg` |
| **R-2** | `=== routes.playbookEdit(id)` | `{title}`, `Link` | **none** (§5.3.5) | `--container-md` |
| **R-3** | `=== routes.playbookSettings(id)` | `{title}`, `Link` | **Settings** current | `--container-lg` |
| **R-4** | `=== routes.playbookVersions(id)` | `{title}`, `Link` | **Versions** current | `--container-lg` |
| **R-5** | `startsWith(routes.playbookVersions(id))` and longer | `{title}`, `Link` | **Versions** current | `--container-lg` |
| **R-6** | anything else beneath `/playbooks/[id]` | `{title}`, `Link` | **none** | `--container-md` |

R-6 is unreachable today — Next 404s an unknown sub-route before the chrome decides anything — and is
the safe default for a future route added without updating this table: no strip beats a strip with
nothing selected.

> **SPEC_INCORRECTNESS-2 (against v1, resolved here).** v1's R-5 row gave the breadcrumb a second
> segment reading `Version {n}`. **The chrome has no data to fill it**: it holds the playbook
> response, and the version number lives in `GET /versions/{id}`, which only the page beneath fetches.
> The pathname carries the version's **id**, not its number. Three ways out were considered: have the
> chrome subscribe to `versionQueryOptions(versionId)` with `enabled` (adds a second query axis to a
> component whose whole correctness argument is that it has one); let the page render the tail (splits
> one breadcrumb across two components, reintroducing the tree problem of §5.3.1); or **drop the tail**.
> Resolution: **drop it.** The frozen-version page's own header already names the version and its
> hash (§8.3), so the tail duplicated the line immediately below it, and the selected **Versions** tab
> already says where the user is. `BreadcrumbTail` therefore leaves the props. Q4 records the
> alternative for the caller.

#### 5.3.4 The cross-product, enumerated

Twenty-four cells: six routes × four reachable query cells. **The element tree column is identical in
all twenty-four**, and making that visible — rather than asserting it in prose — is the point of the
enumeration. This is the move that fixed `PLAYBOOKS_SPEC.md` §13.3 on its fourth round, applied to
the defect of the same shape: a configuration the table implied but did not list.

| # | Route | Query | Breadcrumb slot | Tab slot | Container | Element tree |
|---|---|---|---|---|---|---|
| **C1** | R-1 | Q-a | `null` | `null` | `lg` | `<div>` · pos0 · pos1 · `{children}` |
| **C2** | R-1 | Q-b | `null` | `null` | `lg` | `<div>` · pos0 · pos1 · `{children}` |
| **C3** | R-1 | Q-c | title, plain, `aria-current` | **Steps** | `lg` | `<div>` · pos0 · pos1 · `{children}` |
| **C4** | R-1 | Q-d | title from cache, plain | **Steps** | `lg` | `<div>` · pos0 · pos1 · `{children}` |
| **C5** | R-2 | Q-a | `null` | `null` | `md` | `<div>` · pos0 · pos1 · `{children}` |
| **C6** | R-2 | Q-b | `null` | `null` | `md` | `<div>` · pos0 · pos1 · `{children}` |
| **C7** | R-2 | Q-c | title, `Link` | `null` | `md` | `<div>` · pos0 · pos1 · `{children}` |
| **C8** | R-2 | **Q-d** | title from cache, `Link` | `null` | `md` | `<div>` · pos0 · pos1 · `{children}` ← **the cell that rejected v1** |
| **C9** | R-3 | Q-a | `null` | `null` | `lg` | `<div>` · pos0 · pos1 · `{children}` |
| **C10** | R-3 | Q-b | `null` | `null` | `lg` | `<div>` · pos0 · pos1 · `{children}` |
| **C11** | R-3 | Q-c | title, `Link` | **Settings** | `lg` | `<div>` · pos0 · pos1 · `{children}` |
| **C12** | R-3 | Q-d | title from cache, `Link` | **Settings** | `lg` | `<div>` · pos0 · pos1 · `{children}` |
| **C13** | R-4 | Q-a | `null` | `null` | `lg` | `<div>` · pos0 · pos1 · `{children}` |
| **C14** | R-4 | Q-b | `null` | `null` | `lg` | `<div>` · pos0 · pos1 · `{children}` |
| **C15** | R-4 | Q-c | title, `Link` | **Versions** | `lg` | `<div>` · pos0 · pos1 · `{children}` |
| **C16** | R-4 | Q-d | title from cache, `Link` | **Versions** | `lg` | `<div>` · pos0 · pos1 · `{children}` |
| **C17** | R-5 | Q-a | `null` | `null` | `lg` | `<div>` · pos0 · pos1 · `{children}` |
| **C18** | R-5 | Q-b | `null` | `null` | `lg` | `<div>` · pos0 · pos1 · `{children}` |
| **C19** | R-5 | Q-c | title, `Link` (no tail, §5.3.3) | **Versions** | `lg` | `<div>` · pos0 · pos1 · `{children}` |
| **C20** | R-5 | Q-d | title from cache, `Link` | **Versions** | `lg` | `<div>` · pos0 · pos1 · `{children}` |
| **C21** | R-6 | Q-a | `null` | `null` | `md` | `<div>` · pos0 · pos1 · `{children}` |
| **C22** | R-6 | Q-b | `null` | `null` | `md` | `<div>` · pos0 · pos1 · `{children}` |
| **C23** | R-6 | Q-c | title, `Link` | `null` | `md` | `<div>` · pos0 · pos1 · `{children}` |
| **C24** | R-6 | Q-d | title from cache, `Link` | `null` | `md` | `<div>` · pos0 · pos1 · `{children}` |

Four readings the table is meant to force:

- **No row differs from another in its element tree.** Width and slot contents vary; structure does
  not. Any future row that cannot be written this way is a finding against this spec, not an edit.
- **C8 is the cell v1 got wrong** and the only one reachable *while a dirty editor is mounted*. C5
  and C6 are reachable on `/edit` too, but only before the editor has a document to lose — the page
  below renders its own skeleton or error panel there, and `usePlaybookDraft` is still in `loading`.
- **Q-a and Q-b differ from Q-c and Q-d only in the slots.** The chrome does not become a different
  component when it has no data; it becomes a container with two empty slots.
- **The Q-e column is absent on purpose.** It is unreachable under today's query options and, if it
  ever becomes reachable, the `data === undefined` gate routes it to the Q-c/Q-d behaviour with no
  new cell. That is the test of whether the gate was chosen on the right axis.

#### 5.3.5 Why `/edit` has no tab strip

Three reasons, in order of weight:

1. Each tab would be an always-visible in-app link out of a **mounted, possibly dirty editor**.
   §13.1 counts those deliberately (today: the logo, the "Playbooks" link, "New playbook", and the
   editor's own history link). With no strip the count goes **four → five** (the breadcrumb's title
   link replaces the removed history link); with a strip it would be seven. Every one of them is safe
   because of §13.5's unmount flush — except under the T-7q quota fallback, where the working
   document is memory-only and `beforeunload` does not fire on client navigation. That residual is
   the one thing Q3 of `PLAYBOOKS_SPEC.md` was closed subject to; this design does not widen it by 75%.
2. A tab strip with nothing selected states that the user is on one of three tabs when they are not.
3. The editor's sticky toolbar already owns that horizontal band, **and that band has an unfixed
   defect in it**: `PLAYBOOKS_STATE.md:726`, in the deferred note of checkpoint 2, reads «Липкий
   тулбар без тени: контент уезжает под него встык» — the sticky toolbar has no shadow, so content
   runs under it butt-first. Stacking a second always-visible horizontal band above an element that
   already fails to separate itself from the content compounds a problem nobody has fixed.

> **v1 cited a finding that does not exist**, attributing to the visual pass of 2026-10-04 a
> discovery that "that band [is] crowded". The pass has **seven** findings — field misalignment,
> `Select` versus `Input` heights, the drifting argv button, `MenuRadioItem` without an indicator,
> `aria-current` with no visual state, the 1152px width, and the danger zone — and **none** is about
> a crowded toolbar. In a document whose method is "derived rather than asserted", an invented
> citation is the worst available defect; it is recorded here rather than quietly deleted so that the
> correction is auditable (F-r1-8).

#### `PlaybookBreadcrumb` (R10)

```ts
// features/playbooks/ui/playbook-breadcrumb.tsx
export function PlaybookBreadcrumb({
  playbookId, title, isCurrent,
}: { playbookId: string; title: string; isCurrent: boolean }): ReactNode
```

An `<nav aria-label>` containing an ordered list with **one** segment: the playbook title. It is a
`Link` to `routes.playbook(id)` everywhere except on `/playbooks/[id]` itself, where `isCurrent` is
true and it renders as plain text with `aria-current="page"`.

**No second segment** — see SPEC_INCORRECTNESS-2 in §5.3.3. **No owner segment**, and not merely
because R10 says so: no playbook response carries an owner (D25, P-1), and R4 cancels the profile
page, so an owner segment would be either unlabelled or a link to a page that will not exist.

#### `PlaybookTabs` (R8)

```ts
// features/playbooks/ui/playbook-tabs.tsx
export type PlaybookTab = 'steps' | 'versions' | 'settings'
export function PlaybookTabs({
  playbookId, selected,
}: { playbookId: string; selected: PlaybookTab }): ReactNode
```

`UnderlineNav aria-label={playbooks.nav.label}` with three `UnderlineNavItem`s, in order: Steps →
`routes.playbook(id)`, Versions → `routes.playbookVersions(id)`, Settings →
`routes.playbookSettings(id)`. `selected` sets `aria-current="page"` and the active underline, which
now resolves to Primer's `#f78166` (§3.2) — GitHub's tab underline, for free, because the token
already existed and had no call site.

**Tabs are routes, not state.** No tab holds its own component state, nothing is lazily mounted
behind a tab, and a reload of any tab URL lands on that tab. No counters are rendered on any tab:
`PlaybookPageResponse` carries no version count and `VersionPageResponse.total` is only available
after the Versions tab has been opened, so a counter would be absent, then appear — which is worse
than no counter.

### 5.4 Where every in-app link out of a dirty editor now lives

Stated so that the next reader can check §13.1's reasoning by counting rather than by trusting:

| # | Link | On `/edit`? |
|---|---|---|
| 1 | topbar logo → `/` | yes |
| 2 | topbar "Playbooks" → `/` | yes |
| 3 | topbar "New playbook" → `/playbooks/new` | yes |
| 4 | breadcrumb title → `/playbooks/[id]` | yes — **new**, replaces the removed toolbar history link |
| 5 | the account menu's "Sign out" | yes (full navigation, not client routing) |
| 6 | the editor's `ErrorPanel` → `routes.home()` (`playbook-editor.tsx:254`) | **conditional** — only while the editor renders a panel instead of its body: `data === undefined` after §7.3's gate move (cell **C6** — Q-b, the first fetch failed; C5 renders the skeleton, which carries no link), or `editor.errors.panel` after a publish answers 403, 404 or 410 |
| — | the three tabs | **no** (§5.3.5) |

Under C5, C6 and C8 the breadcrumb slot is `null` or shows a cached title, so link 4 is absent or
truthful in every cell of §5.3.4 — it is never a link built from a value the chrome does not have.
**Row 6 is the exit this table did not count until v3** (A-r2-2). After §7.3's gate move it is
reachable from a *dirty* editor on one path only — `editor.errors.panel`, where the playbook is
gone or not the caller's and the panel is terminal by design; on the query path it can only appear
in cells where the editor holds no document at all.

---

## 6. The playbook page (`/playbooks/[id]`) — read-first

### 6.1 Composition

```
<PlaybookView>                                      container-lg, grid [1fr var(--rail-width)] at >= md
  <DraftPendingBanner/>        when §6.3's cell is not L1 — one Flash, no inputs
  <header>                     "Version {n} · {k} steps"   ·   Edit  → /playbooks/[id]/edit
  <ol>                         <ReadOnlyStep disclosure="collapsible"/> × steps of the current version
  <PlaybookAbout/>             the right rail; LAST in the DOM, right-hand column at >= md
```

```ts
// features/playbooks/ui/playbook-view.tsx
export function PlaybookView({ playbookId }: { playbookId: string }): ReactNode
export function PlaybookViewSkeleton(): ReactNode
```

`'use client'` — one query, one effect (§6.3), per-row disclosure state.

Error handling is the editor's, unchanged: 404 → `notFound()`; 403 → `playbooks.errors.notYours`
panel; anything else → inline panel with Retry.

**Which steps:** the current version's (A2). They come from `GET /playbooks/{id}` →
`current_version.steps`, already in the response the page fetches; no second request, and no
`GET /versions/{id}` for the current version.

The rail is **last in the DOM** and placed right by the grid, so reading order is content-first for a
screen reader and the single-column layout below `md` stacks the rail under the steps without an
`order` rule.

### 6.2 The step row in read mode (R11, R6)

`ReadOnlyStep` gains one required prop and keeps its existing rendering under the first value:

```ts
// features/playbooks/ui/read-only-step.tsx
export type ReadOnlyStepProps = { step: StepResponse; disclosure: 'expanded' | 'collapsible' }
```

| `disclosure` | Used by | Header | Body |
|---|---|---|---|
| `'expanded'` | `/playbooks/[id]/versions/[versionId]` | today's header, not a control | always rendered |
| `'collapsible'` | `/playbooks/[id]` | the index, module `Badge` and `describeStep` summary wrapped in a `<button type="button" aria-expanded aria-controls={bodyId}>`; **the hash stays outside the button** | rendered only when expanded |

> **The never-collapse prohibition is scoped to the editor, and R11 does not break it (F-r1-7).**
> `PLAYBOOKS_SPEC.md:790` reads "Steps are **never collapsed**: a collapsed step hides an error." v1
> collapsed them and did not acknowledge the sentence. Its reason is stated in the sentence itself
> and is entirely about errors: in the editor a row can carry a server field error with
> `--borderColor-danger-emphasis`, a message on the exact field, and `scrollIntoView` plus focus for
> the first such step (§10.3, §17.3) — and a collapsed row hides all of it, so a publish appears to
> have failed for no visible reason. **The read page renders no errors and no inputs**: there is no
> field to address, no `aria-invalid` to miss, no mirror and no 422 path. Nothing can hide behind a
> collapsed row there. The prohibition therefore stands unchanged for `/edit` and
> `/playbooks/new`, and `disclosure` is required precisely so that neither caller can inherit the
> other's behaviour by accident (§12.1). §13 amendment 1 marks `:790` **scoped**, not superseded —
> and names the right sentence: the toolbar whose composition this branch changes is in §10.1's
> block at `:719`, not in §10.3, which is the step row.

Rules that are easy to get wrong:

- **The hash is outside the toggle button.** Inside it, the button's accessible name becomes
  "3 Package nginx 9f2c1ab…", which is unusable in a rotor list. It keeps its `VisuallyHidden`
  label (`playbooks.versions.hashId`), its `title={step.hash_id}` and its monospace 12-character
  prefix (R6).
- **Expansion is per-row local state.** No lifting, no "expand all", no URL fragment. Rows are keyed
  as today, `hash_id + index` — `hash_id` alone is not unique within a version (P-5).
- **Nothing on this page is an input.** No `Input`, no `Textarea`, no `Select`, no `contenteditable`.
  This is the property §1.3 depends on, and it is worth stating as a rule rather than discovering it
  per component.
- Expanding changes no URL and issues no request.

> **R6 supersedes `PLAYBOOKS_SPEC.md` §16.2's "the only place `hash_id` appears in the product".**
> D24's *reason* was that in the editor the hash belongs to the previous version and therefore lies.
> It does not lie here: this page renders the stored steps of the current version, read-only, exactly
> as the frozen-version page renders a frozen one. §16.2's sentence must be amended in place (§13).

### 6.3 Reading the draft keys from a page with no editor

One classifier, two callers. New module:

```ts
// features/playbooks/model/stored-drafts.ts
export type StoredDraftCell = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6'
export type StoredDrafts = {
  cell: StoredDraftCell
  active: DraftEnvelope | null
  deferred: DraftEnvelope | null
}
export function classifyStoredDrafts(args: {
  active: DraftEnvelope | null
  deferred: DraftEnvelope | null
  currentVersionNumber: number
}): StoredDrafts
export function readStoredDrafts(playbookId: string, currentVersionNumber: number): StoredDrafts
```

`classifyStoredDrafts` is pure and is **§13.3's cross-product, moved, not rewritten**:

| active | current? | deferred | cell |
|---|---|---|---|
| absent | — | absent | **L1** |
| absent | — | present | **L2** |
| present | `base === current` | absent | **L3** |
| present | `base === current` | present | **L4** |
| present | `base !== current` | absent | **L5** |
| present | `base !== current` | present | **L6** |

"Current" is `active.baseVersionNumber === currentVersionNumber`, `===` and never `<`, so a corrupt
or rolled-back number is never trusted (§13.3, edge 2).

L7 (create mode) and L8 (an unparseable envelope) are **not** in this function and must not be added
to it. L7 has no staleness axis and no server version to be passed in; L8 is already resolved before
any classifier runs, inside `readDraft`, which deletes the bad key and answers `null`
(`draft-storage.ts:87`). Both callers therefore get L8 identically and for free — and that delete is
accessor (4) of CP-7's closed list, not an exception to it.

`resolveLoad` in `use-playbook-draft.ts` is refactored to call `classifyStoredDrafts` with the two
envelopes it already reads and to switch on `cell`. This is **behaviour-preserving**: §24.1 row 9 and
`draft-load.test.ts` must stay green **unchanged**, and r9's mutation — restricting the active-slot
load to "present AND current" — must still red exactly the L6 row, now by being applied inside the
classifier.

**What sharing the function does and does not buy.** It guarantees *same inputs ⇒ same cell*. It
guarantees nothing about the two callers being handed the same inputs, and they are not handed them
by the same code path: the banner is given `server.current_version.version_number` as of
`PlaybookView`'s mount, and the editor is given it as of its own mount, through a query with
`staleTime: 0` (`queries.ts:29`) that refetches on the way to `/edit`. **T-7** is the row that
crosses that seam; see CP-8 and §10 edge 6.

### 6.4 The banner (R5), and the open question `DECISIONS.md` leaves

```ts
// features/playbooks/ui/draft-pending-banner.tsx
export type DraftPendingBannerProps = {
  playbookId: string
  drafts: StoredDrafts
  currentVersionNumber: number
}
export function DraftPendingBanner(props: DraftPendingBannerProps): ReactNode
```

`PlaybookView` computes `readStoredDrafts(playbookId, server.current_version.version_number)` in a
mount effect — **not during render**: `localStorage` is unavailable on the server and reading it in
the render body is a hydration mismatch. It stores the result in state and renders the banner only
when `cell !== 'L1'`. The effect re-runs when `playbookId` or the current version number changes, and
the page remounts on every client navigation back from `/edit`, so returning from the editor
re-reads disk.

**The invariant that makes this safe, stated with its condition (A-2):**

> **The banner describes the two keys exactly as the next editor mount will interpret them, provided
> both callers are given the same `current_version.version_number`.** Both go through
> `classifyStoredDrafts` and the read page changes nothing between the two reads, so the classifier
> cannot disagree with itself. It is **not** true by construction, which is what v1 claimed: the two
> callers do not share the input. `playbookQueryOptions` has `staleTime: 0` (`queries.ts:29`), so
> navigating to `/edit` refetches, and if the server advanced between the two reads the banner said
> L3 while the editor does L5. §10 edge 6 is the honest statement of that residual; **T-7** is what
> keeps it to that residual rather than to an unnoticed divergence in the mapping.

| Cell | Tone | Lines rendered | Controls |
|---|---|---|---|
| **L1** | — | **no banner at all** | — |
| **L2** | `info` | `draft.pending.setAsideOnly` | Continue editing |
| **L3** | `info` | `draft.pending.active` | Continue editing |
| **L4** | `info` | `draft.pending.active` + `draft.pending.setAsideAlso` | Continue editing |
| **L5** | `warning` | `draft.pending.activeStale` | Continue editing |
| **L6** | `warning` | `draft.pending.activeStale` + `draft.pending.setAsideAlso` | Continue editing |

- **This table is the complete render contract.** No heading, no title line, no fifth string: the
  `Flash` renders exactly the lines named in its row and nothing else. v1 added
  `playbooks.draft.pending.title` in §9 and gave it no row here, which would have made T-1's "the
  set-aside line **only**" assertions false the moment the key was used. The key is removed from §9
  (A-3, B-11).
- "Continue editing" is a `Link` to `routes.playbookEdit(playbookId)`. Nothing else is a control.
- The tone is a function of the cell (`warning` for L5 and L6, `info` otherwise), not of a second
  judgement.
- L6 names **both** facts — a set-aside document exists, and the working document's base is behind
  the server — which is the condition the coordinator attached to accepting L6's behaviour
  (`PLAYBOOKS_STATE.md`, r4).
- `savedAt` is available and is rendered as a relative time in `draft.pending.active`, with the
  absolute timestamp in the row's **HTML `title` attribute**, matching every other timestamp in the
  product. Not a message key: `playbooks.draft.pending.title` is **not** added (§9, B-11), and v2's
  wording — "absolute in `title`" — invited exactly that misreading in the section that had just
  deleted the key (A-r2-6).

#### The resolution: **the banner offers no discard. Continue editing is its only action.**

`DECISIONS.md` leaves this open and names the cost precisely: a discard button here is §13.4's
**T-11** invoked from a page where the editor is not mounted. Four reasons, **reordered in v2 so that
the strongest leads** (A-1):

1. **In L4 and L6 one button would have to mean two documents.** The two keys are distinct documents
   with distinct bases. A single "discard" is either ambiguous or silently plural — which is
   F-r3-3's defect shape ("a two-button dialog cannot choose between three documents"), reappearing
   on a surface that was introduced to avoid exactly that kind of error.
2. **It would destroy a document that is nowhere on screen.** The read page shows the *published*
   version. The draft's content is not rendered anywhere on it and cannot be, without turning the
   read page into a diff view. CP-3's rule is that every key that exists is on screen or named by a
   visible control; "named" is enough to *offer* it, and is not enough to *destroy* it.
3. **Refusing costs one click, in the non-destructive direction.** "Continue editing" lands in the
   editor, where the content is on screen and where both discards already exist and are already
   guarded: **T-11** behind the toolbar's `ConfirmDialog`, **T-9/T-9q** behind the set-aside banner's.
   This is the same trade the coordinator accepted for L6, in the same direction.
4. **T-11 has two columns with no assignee here — a bookkeeping cost, not an impossibility.** Its row
   reads: *To* → `clean`, *Editor* → = server snapshot, *Active slot* → pending write cancelled, then
   deleted. On the read page there is neither a phase to enter nor an editor to assign. v1 ranked
   this **first** and called it structural, contrasting it with T-17, which moves to `/settings`
   happily — but v1 quoted **four** of T-17's **six** columns and dropped the **phase** column, which is the one
   that destroys the contrast. T-17 in full (`PLAYBOOKS_SPEC.md:1033`):
   > *From:* any · *Event:* delete succeeds (204) · **To: `deleted`** · *Editor:* irrelevant;
   > navigating to `/` · *Active slot:* pending write cancelled, deleted · *Deferred slot:* deleted
   >
   T-17's phase column is `deleted` — **just as unassignable from a page with no editor as T-11's
   `clean`** — and this branch carries T-17 off the editor anyway (§7.2). So the asymmetry is in how
   v1 quoted the table, not in the system, and this reason on its own would not refuse T-11. It is
   kept, ranked last, as the honest thing it is: a cost in bookkeeping that reasons 1–3 make not
   worth paying.

**If the caller overrides this** (Q1), the cost is not one button. It is: a transition **T-11r** added
to §13.4 with an empty editor column and a note that its "pending write cancelled" clause acts on a
module-level map that belongs to no mounted component; a **fifth** member of CP-7's closed
enumeration and a **sixth** entry in §13.4's list of deletion causes; a confirm dialog whose body must
enumerate which of the two keys it is about to delete, per cell, for L2/L3/L4/L5/L6; and a cross-tab
hole with no symptom — a second tab with the editor open simply rewrites the key on its next
debounce, so the discard appears to fail. That enumeration is the argument.

### 6.5 The right rail (R9)

```ts
// features/playbooks/ui/playbook-about.tsx
export function PlaybookAbout({ playbook }: { playbook: PlaybookResponse }): ReactNode
```

A `Panel` headed `playbooks.about.title`, five rows, every value already in the response the page
fetched. **No second request.**

| Row | Key | Value |
|---|---|---|
| Operating system | `about.osTarget` | `osTargetLabel(playbook.default_os_target)`, labelled "(default)" via `list.osDefault` (D11) |
| Current version | `about.currentVersion` | `playbooks.versions.version` with `current_version.version_number` |
| Steps | `about.steps` | `current_version.steps.length`, ICU-pluralised through `playbooks.list.steps` |
| Created | `about.created` | `created_at`, relative, absolute in `title` |
| Updated | `about.updated` | `updated_at`, relative, absolute in `title` |

> **`current_version.steps.length`, not `step_count`.** И-2 typed `PlaybookResponse` as
> `Omit<PlaybookSummaryResponse,'current_version'> & { current_version: VersionResponse … }`, and
> `VersionResponse` has no `step_count` in the schema or the response. Reaching for `step_count` here
> is a type error, which is the correct outcome.

No links in the rail: every destination it could offer is a tab two centimetres above it.
No `revoked_at` (D28, P-7): within a reachable playbook it is always null.

---

## 7. The read/edit split

### 7.1 `/playbooks/[id]/edit` — what the editor loses

`PlaybookEditor` keeps its whole body — the OS select, quick-add, the step list, drag and drop, the
add menu, the set-aside banner, the stale dialog, the storage warnings, the publish notices, the
removal undo — and loses exactly three things, all to R8:

| Leaves the editor | Goes to |
|---|---|
| the toolbar's title `Input`, its Rename button, Escape-to-revert and `renameIsSeparate` help | `/settings` (§7.2) |
| `<DangerZone/>` | `/settings` (§7.2) |
| the toolbar's overflow `Menu` and its "Version history" item | the **Versions** tab (§5.3) |

```ts
// features/playbooks/ui/editor-toolbar.tsx
export type EditorToolbarProps = {
  mode: 'create' | 'edit'
  dirty: boolean
  canDiscard: boolean
  publishing: boolean
  onPublish(): void
  onDiscard(): void
}
```

Removed props: `playbookId`, `loadedTitle`, `renaming`, `titleError`, `onRename`. With them go the
`useState`/`useState`/render-time-resync trio at `editor-toolbar.tsx:42-49`, which existed only
because the title arrived late (F-r2-1) — see §7.2 for the condition that makes removing it safe
rather than merely tidy. In `mode="create"` the toolbar keeps its static
`playbooks.editor.newTitle` heading; in `mode="edit"` the breadcrumb carries the title.

**Unchanged, and this is the point of R3:** the editor is still mounted by a route and unmounted by
leaving it, so §13.5's unmount flush, its four flush callers, the `visibilitychange`/`pagehide`
handlers and `beforeunload` behave identically. No cell, no transition, no slot rule moves. **The
other half of that sentence is CP-9**: it is also unmounted *only* by leaving it, which is what
§5.3.1 buys and what v1 gave away.

**After a publish:**

| Mode | 201 → | Why |
|---|---|---|
| `create` | `router.replace(routes.playbook(created.id))` — the **read** page | the draft was cleared by T-13, there is no set-aside document in create mode, and the natural end of "create a thing" is the thing. The subsequent editor unmount flushes nothing, because T-13 already cancelled the pending write (`clearDraft` → `cancelPendingDraftWrite`) |
| `edit` | **stays on `/edit`** with `playbooks.publish.published` | unchanged from today. Navigating away would hide a set-aside banner that T-13a deliberately keeps (A-9), and would make iterative editing cost a round trip per version |

### 7.2 `/playbooks/[id]/settings` — rename and the danger zone

```ts
// features/playbooks/ui/playbook-settings.tsx
export function PlaybookSettings({ playbookId }: { playbookId: string }): ReactNode
export function PlaybookSettingsSkeleton(): ReactNode
```

```ts
// features/playbooks/model/use-playbook-settings.ts
export type PlaybookSettingsView = {
  title: string
  pending: boolean
  error: ApiError | null
  renaming: boolean
  renameError: FieldMessage | null
  deleting: boolean
  deleteError: FieldMessage | null
  rename(title: string): void
  remove(confirmTitle: string): void
  retry(): void
}
export function usePlaybookSettings(playbookId: string): PlaybookSettingsView
```

Layout: a single column capped at `--container-md` and left-aligned inside the chrome's
`--container-lg` — GitHub's own settings shape, and the width the visual pass found right for forms.
Two sections: rename, then the danger zone.

**Rename.** An `Input` labelled `playbooks.fields.title`, a Rename `Button` shown only when the value
differs from the server's title, Escape to revert, and `playbooks.settings.renameIsSeparate` as help
text. `PATCH /playbooks/{id} {title}`. Error mapping is §17.3's, unchanged, target **T** — on this
page the title field is the only title field, so the create/rename ambiguity of that row disappears.

> **The rename form is not mounted until the query has data, and that is what makes the toolbar's
> F-r2-1 resync safe to delete (A-5).** While `view.pending` is true, `PlaybookSettings` renders
> `PlaybookSettingsSkeleton` **in place of the whole rename section** — label, input, button and help
> text — not an input seeded with an empty string that is later corrected. The render-time resync at
> `editor-toolbar.tsx:42-49` existed solely because the toolbar mounted before the title arrived and
> had to notice it arriving. A control that never mounts before its value exists cannot have that
> problem, so `useState(view.title)` as a plain initialiser is correct here and the resync is not
> "removed as dead code" — it is removed because its precondition is gone. If anyone later renders
> the rename field above the query, the resync has to come back with it.

**On a 200 from `PATCH`, in this order:**

1. **Merge the two fields the response is authoritative for into the cached entry, synchronously** —
   with the functional updater, never the body wholesale:

   ```ts
   queryClient.setQueryData(queryKeys.playbook(playbookId), (previous) =>
     previous === undefined
       ? previous
       : { ...previous, title: renamed.title, updated_at: renamed.updated_at },
   )
   ```

2. `queryClient.invalidateQueries({ queryKey: queryKeys.playbook(playbookId) })`.
3. `queryClient.invalidateQueries({ queryKey: ['playbooks'] })`.

> **Step 1 is not optional — v1 omitted it (F-r1-6) — and it may not be a replacement, which is what
> v2 specified (F-r2-1).**
>
> *Why it must exist.* F-r2-2's fix was *synchronous*: `use-playbook-editor.ts:190-191` dispatches
> `onRenamed(renamed.title)` from the 200 body inside `onSuccess`, so every consumer of the title is
> correct on the next render. Replacing it with an invalidation alone is a **round trip**, and in
> that window three things are wrong on this very page: the delete gate compares the typed
> confirmation against the stale title, so the correct new title is rejected; the Rename button stays
> visible, because the input still differs from the server's title; and the breadcrumb above shows
> the old name. If the refetch then fails — Q-d of §5.3.2, reachable — all three are wrong
> **permanently**, until something else invalidates the key.
>
> *Why it must be a merge.* `patchPlaybook` answers a **`PlaybookSummaryResponse`**
> (`rename-playbook.ts:5-9`; `../monolith/docs/openapi.json:2379`), while `queryKeys.playbook(id)`
> holds a **`PlaybookResponse`** (`get-playbook.ts:5`). The summary has no `default_context`, and
> its `current_version` is a `VersionSummaryResponse` carrying `step_count` and **no `steps`**
> (`api/types.ts:44-65`). So `setQueryData(queryKeys.playbook(id), renamed)` does not typecheck —
> and `CLAUDE.md` forbids both `any` and the non-null `!`, so there is no sanctioned way to force
> it. Forced anyway, the poisoned entry is read by `PlaybookChrome` (title only — it survives),
> `PlaybookAbout` (`current_version.steps.length`), `PlaybookView` (`current_version.steps`) and
> `editorFromServer` (`use-playbook-draft.ts:160`): three TypeErrors. `staleTime: 0` does not save
> it, because the refetch is merely *issued* — the first render after navigation reads the cached
> value, so the crash precedes the repair. **PATCH answers a summary, not the full response; the
> body may therefore not replace the entry, and only the fields it is authoritative for may be
> merged into it.**
>
> *Why `:151` is not the counter-example it looks like.* `use-playbook-editor.ts:151` writes the
> response body into the cache wholesale and is correct, because **`postPlaybook` returns a full
> `PlaybookResponse`** (`create-playbook.ts:7`). What that line establishes is "write the server's
> answer into the cache synchronously, then invalidate" — not "assign the response body to the
> entry". v2 cited it for the second reading, which is the one respect in which the citation decided
> correctness and got it wrong.
>
> *Why the `previous === undefined` branch.* A cache entry can be absent — evicted, or never
> fetched. Returning `previous` leaves it absent rather than fabricating a partial `PlaybookResponse`
> that the four readers above would then trust, and it is what makes the updater total without a
> `!`. On this page the branch is defensive rather than expected: the rename form is not mounted
> until the query has data (A-5), so a 200 from `PATCH` implies an entry.
>
> The invalidation is still issued, for the same reason the create path issues one: the response
> body is authoritative for this playbook, the list is not in it, and the refetch is what reconciles
> anything the merge deliberately did not touch.

**The danger zone.** `<DangerZone title={view.title} …>` moves verbatim, including
`DeletePlaybookDialog` and its `confirmDisabled` gate. `postPlaybookDelete`; on 204:
`removeQueries(playbook(id))`, `removeQueries(['playbook-versions', id])`, invalidate `['playbooks']`,
**`clearDraft(id,'active')` and `clearDraft(id,'deferred')`**, then `router.replace(routes.home())`.

> **This is T-17, intact.** Its row in §13.4 (`PLAYBOOKS_SPEC.md:1033`) reads, in full: "From: any ·
> Event: delete succeeds (204) · **To: `deleted`** · Editor: irrelevant; navigating to `/` · Active
> slot: pending write cancelled, deleted · Deferred slot: deleted". Two of those six columns — *To*
> and *Editor* — have no assignee on a page with no editor, exactly as T-11's do; the difference is
> that here nothing depends on them, because the next thing that happens is a navigation to `/` and
> there is no mounted draft model whose phase could be wrong. The disk columns are satisfiable
> without an editor: `clearDraft(id,'active')` cancels the pending write itself
> (`draft-storage.ts:108`), and the pending-writes map is module-level and keyed by playbook id, so
> it is the same map the editor would have used. **T-17 is the one deletion cause that moves in this
> branch, and §6.4 reasons 1–3 are why it is the only one.**

**One export must go, and one effect must not.** `onRenamed` existed to keep a *mounted* editor's
snapshot title in sync after a rename (F-r2-2); with rename on another route there is no mounted
editor to sync, so the callback is unreachable. `snapshotTitle` existed only to feed the toolbar and
the danger zone. Both are removed from `PlaybookDraft` rather than left dangling, and that removal is
safe against §13 by inspection: for `mode === 'edit'` the envelope's `title` is `null`
(`use-playbook-draft.ts:591`) and `documentsDiffer` ignores `title` (`:178`), so neither field ever
participated in `dirty`, in a slot write or in a transition. **What does not follow — and what v1
claimed — is that "the defect dissolves".** F-r2-2 was a defect about *staleness within one render
pass*, and the surface that now holds the title is the settings page; the synchronous cache write
above is the same fix at its new address. Deleting the callback without it moves the bug, it does not
close it.

### 7.3 `usePlaybookEditor` splits

```ts
// features/playbooks/model/use-playbook-editor.ts
export type PublishNotice =
  | { kind: 'published'; versionNumber: number }
  | { kind: 'unchanged' }
  | { kind: 'serverMoved' }

export type PlaybookEditor = {
  errors: EditorErrors
  notice: PublishNotice | null
  publishing: boolean
  publish(): void
  dismissNotice(): void
}
```

Removed: `rename`, `remove`, `renaming`, `deleting`, `deleteError`, and the `'renamed'` notice kind.
The publish path — the §9.1 mirror, the body measurement, T-12's flush, the pre-publish refetch, T-16
and T-16b, T-13/T-13a and §17's error mapping — is **not touched**. Neither is `EditorErrors`; the
`confirm_title` target simply stops being produced here and starts being produced by
`usePlaybookSettings`, through the same `toPlaybookErrorView`.

**The pre-publish refetch stays exactly as it is** (`:141`), including its failure mode. §5.3.1 is
what makes that failure survivable: it produces Q-d, and Q-d no longer touches the element tree.

**And the editor's own load gate moves to `data === undefined`, for the reason §5.3.1 gives one
level up.** Today `playbook-editor.tsx:79-91` gates on `query.isPending`, then on
`query.error !== null`, neither consulting `data`. In cell **C8** — a refetch that failed with the
previous value still cached — the second gate replaces the whole editor body with an `ErrorPanel`,
and on a 404 calls `notFound()`, which unmounts the subtree with the blast radius CP-9 names. The
body swap is survivable only because `usePlaybookDraft` is called at `:56`, above the early return;
that is hook order doing load-bearing work, unstated and untested. The gate becomes:

```ts
if (mode === 'edit' && query.data === undefined) {
  if (query.error === null) return <PlaybookEditorSkeleton />
  if (query.error.status === 404) notFound()
  return <ErrorPanel … />
}
```

`query.isPending` and `data === undefined` are the same condition here — `playbookQueryOptions` sets
no `placeholderData` (§5.3.2, cell Q-e) — so only the error branch actually moves, and no cell of
§5.3.4 changes behaviour except C8.

**What is given up, named rather than discovered:** in Q-d the editor no longer shows a panel or a
Retry control for the failed refetch, and a failed background refetch (focus, remount of a sibling)
is silent. That is the right trade, because the refetch that produces Q-d on this route is issued
**by the publish path**, which reports its own failure through §17's mapping
(`use-playbook-editor.ts:173-178`) — the query-level panel was a second report of the same event,
and a destructive one. `editor.errors.panel` (`:93`) is **untouched**: a 403 or 410 from the publish
still replaces the body, and there the hook-order fact above remains what keeps the document in
memory. Q5 records the alternative; B-13 records the assumption.

---

## 8. The home page and the versions pair

### 8.1 `/` — rows in one frame (R12)

`playbook-card.tsx` → `playbook-row.tsx`; `PlaybookCard` → `PlaybookRow`.

```ts
export function PlaybookRow({ playbook }: { playbook: PlaybookSummaryResponse }): ReactNode
```

The centre column becomes a single `Panel className="overflow-hidden border border-border-default"`
containing the rows, each a `PanelRow` with `border-border-muted border-b last:border-b-0` — the
exact pattern `VersionHistory` already ships, which is why R12 costs almost nothing. Row content is
unchanged: title as an accent link covering the row, then version · steps · OS (default) · updated.
Pagination, the empty state, the "beyond the last page" message, the error panel, `aria-busy` and the
N-1 prune call site (`PlaybookList`'s mount effect, once per document) are all unchanged.

**`PlaybookList` loses its own `--container-md` wrapper** (`playbook-list.tsx:90`), exactly as §8.2
says for `VersionHistory` and for the same reason: the width now belongs to the page, which has a
sidebar beside the list and must compute one grid for both. The `h1` and the count stay (A-9).

Page layout: `app/(app)/page.tsx` renders a `--container-lg` grid,
`[var(--sidebar-width)_minmax(0,1fr)]` with a 24px gap at `>= md`, single column below, the sidebar
first in the DOM. `<PlaybookList/>` stays inside `<Suspense>` (it reads `useSearchParams`);
`<AppSidebar/>` does not need one.

### 8.2 `/playbooks/[id]/versions` — history

`VersionHistory` loses its own `--container-md` wrapper, its "Back to the playbook" link and its
`h1` — the chrome supplies the breadcrumb and the Versions tab is the heading. Rows, the `current`
badge, pagination and `useVersionHistory` are unchanged, including its `router.replace` canonical-page
behaviour.

`VersionRow` gains one prop and moves one link — **the only `routes.version` call site in the tree**:

```ts
export type VersionRowProps = {
  version: VersionSummaryResponse
  playbookId: string
  current: boolean
}
```

`routes.version(version.id)` → `routes.playbookVersion(playbookId, version.id)` (`version-row.tsx:38`).

### 8.3 `/playbooks/[id]/versions/[versionId]` — the frozen version

```ts
export function VersionDetail({
  playbookId, versionId,
}: { playbookId: string; versionId: string }): ReactNode
```

Changes:

- Takes `playbookId` from the route rather than inferring it from the response.
- Loses "Back to the version history" and the `routes.playbookVersions(version.playbook_id)` link:
  the breadcrumb's single segment and the still-selected Versions tab are the two ways back.
- Keeps everything else: the header naming the version and its hash, the revoked flash, the version
  context list, `ReadOnlyStep` with `disclosure="expanded"`, the "Use as a base" button and its
  `ConfirmDialog`.
- **New: the mismatch guard.** The nested route makes `/playbooks/{A}/versions/{v}` constructible
  where `v.playbook_id !== A`. If both belong to the same owner the server answers 200 for both
  requests and the page would render B's steps under A's breadcrumb, A's tabs and A's "Use as a
  base". Rule: once **both** queries have resolved, if
  `version.playbook_id !== playbook.id` → **`notFound()`**. A hand-built URL is a bad URL, not a form
  error — the same judgement §17.3 makes for a malformed `playbook_id`.

> **Response to response, never against the route param (A-10).** FastAPI parses a UUID path
> parameter case-insensitively, so `/playbooks/7F3A…/versions/…` and `/playbooks/7f3a…/versions/…`
> are the *same* playbook to the server and both answer 200. Comparing `version.playbook_id` against
> the raw `playbookId` string from the route would then `notFound()` a page the user legitimately
> reached — a 404 for a working URL, produced by the guard meant to prevent a lie. Both sides of the
> comparison must come from response bodies, which are canonical and identically cased. The page
> already fetches `GET /playbooks/{id}` for the chrome's query (§5.1), so this costs no request; it
> costs one more "both resolved" condition, which is why the rule above says *both*.

**"Use as a base" (§16.3) pushes `/edit`.** `use-version.ts:54`'s
`router.push(routes.playbook(version.playbook_id))` becomes
`router.push(routes.playbookEdit(version.playbook_id))`. Pushing the read page instead would land the
user on a banner saying "you have unsaved changes" immediately after an action whose entire purpose
is to put those changes in the editor. Steps 1–3 of §16.3 — `ensureQueryData`, the replace
confirmation, and the stamp with the **playbook's current** version number — are unchanged, and T-18
is still reached by the editor's load path as **L3** (or **L4** when a deferred key exists), exactly
as checkpoint 3 established.

> **`use-version.ts:53` is untouched and is accessor (3) of CP-7.** The line above the one this spec
> edits is `writeDraft(envelopeFromVersion(…), 'active')` — a draft write from a page with no editor
> on it. It predates this branch, it is T-18's whole mechanism, and v1's CP-7 denied that it existed
> while editing the line directly beneath it.

---

## 9. Copy: the keys added, moved and removed

**Every string this redesign adds lives under `playbooks.*`.** Not a stylistic preference: §24.2
row 5 / `playbook-copy.test.ts` scans `en.playbooks` and `ru.playbooks` only, and CP-6 is a
must-not-change guard. Putting sidebar or chrome copy under a new top-level namespace would move it
out of the only automated check the product has against claiming it can run a script. The sidebar is
a widget and still reads `playbooks.sidebar.*`; message namespaces are not layers, and
`widgets/app-topbar` already reads `common.*`.

**Added**

```
playbooks.nav.*          label · steps · versions · settings · edit
playbooks.about.*        title · osTarget · currentVersion · steps · created · updated
playbooks.sidebar.*      title · empty
playbooks.draft.pending.*  active · activeStale · setAsideOnly · setAsideAlso · continue
playbooks.settings.*     rename · renameIsSeparate · renameSection · dangerSection
playbooks.fields.title   the title/rename field label (see below)
```

**All of it is inside `playbook-copy.test.ts`, not beside it.** The guard at `:5` is
`/\bcurl\b|\/pull\b|\bexecute\b|\brun\b|запуст|выполн/i` and it walks **every leaf under
`playbooks.*`** in both locales — so the new `nav.*`, `about.*` and `sidebar.*` keys must clear it
exactly as the banner copy must. In English that rules out `run` and `execute` as whole words: a
tab, a rail row or a sidebar heading describing what a playbook does says *steps*, *version* or
*playbook*. (`runs` and `execution` slip past the word boundaries and must still be avoided on the
merits — the guard is a floor, not the rule.) This is the reverse of a cost: it is the whole reason
§9 refuses a new top-level namespace.

`playbooks.draft.pending.title` was listed in v1 and is **not added** (A-3): §6.4's table is the
complete render contract and gives it no row, and a heading above a one-line `Flash` would have made
T-1's "the set-aside line only" assertions false the first time it was rendered.

**Removed**

| Key | Why |
|---|---|
| `playbooks.editor.titleLabel` | replaced by `playbooks.fields.title`, used by both `TitleField` (create) and the rename field (settings); `fields.*` is where field labels live |
| `playbooks.editor.rename` | → `playbooks.settings.rename` |
| `playbooks.editor.renameIsSeparate` | → `playbooks.settings.renameIsSeparate` |
| `playbooks.editor.history` | the overflow menu is gone; the tab is `playbooks.nav.versions` |
| `playbooks.editor.moreActions` | the overflow menu is gone |
| `playbooks.versions.backToEditor` | the breadcrumb replaces it |
| `playbooks.versions.backToHistory` | the Versions tab replaces it |

`playbooks.versions.version` is **kept**: §6.5's rail and §8.2's rows still use it. Only the
breadcrumb's use of it is dropped (§5.3.3).

`ru.json` is typed as `Messages`, so `tsc` fails on a missing or extra key in either direction — no
test is needed for parity and none is added. Russian copy is **translated, not transliterated**, and
is bound by the same CP-6 rule: nothing built on `запуст…` or `выполн…`, in any of the new strings.
The new banner copy is the risky surface — "продолжить правку" is fine; "выполнить правки" is not.

Copy intent for the four new banner lines (final wording is the implementer's, inside these bounds):

| Key | Must say | Must not say |
|---|---|---|
| `pending.active` | unsaved changes exist, kept on this device, with when | that they are on the server |
| `pending.activeStale` | the base version of those changes **and** the current version | which one is "right" |
| `pending.setAsideOnly` | changes were set aside, and their base version | that they will be applied |
| `pending.setAsideAlso` | that there are **also** set-aside changes, and their base | — |

---

## 10. Edge cases

**The read page and the keys**

1. No keys → **no banner**, not an empty `Flash` and not a reserved line (L1).
2. A key written by a future app version (`schema !== 1`) → `readDraft` deletes it and answers
   `null`; the banner classifies over what remains (L8, unchanged, and accessor (4) of CP-7).
3. `localStorage` unavailable → `readStoredDrafts` answers L1 through `readDraft`'s try/catch, so the
   read page shows no banner and no warning. The editor still shows §13.6's warning; duplicating it
   on a page that cannot lose anything would be noise.
4. A draft exists for a playbook whose version the server has since advanced → L5/L6, `warning` tone,
   both version numbers named. Nothing is rebased: the read page writes nothing.
5. After T-7q (quota fallback), navigating to the read page → the in-memory working document is
   already gone, as the banner warned before the navigation; the active key holds the set-aside
   document and the read page describes it as unsaved changes. That is not a lie: it is exactly what
   the next editor mount will do with that key (L3 or L5).
6. **The server advances between the banner's read and the editor's mount** → the banner classified
   against the version it had at `PlaybookView`'s mount; `playbookQueryOptions` has `staleTime: 0`
   (`queries.ts:29`), so the navigation to `/edit` refetches and the editor may classify one cell
   further along (L3 → L5, L4 → L6). This is the honest statement of §6.4's invariant and the reason
   it is conditional rather than "true by construction". It is bounded: the drift is always from
   current to stale, never the reverse, so the banner can understate the problem by one cell and
   never overstate it, and the editor's own handling of L5/L6 is what the user then sees.
7. Two tabs, one playbook, the read page in one of them → the banner is a snapshot taken at mount;
   `storage` events are deliberately not consumed (§13.6). The banner can therefore be stale in the
   second tab, and it can only ever be stale in the direction of offering a document that the other
   tab has since published or discarded — at which point "Continue editing" lands in a correctly
   classified editor.
8. The user edits, leaves by the breadcrumb, and returns → the unmount flush (§13.5) has written the
   active slot synchronously before the navigation commits, so the banner on the read page is exact.
   This is the first place the unmount flush becomes **visible to a user**, and the E2E asserts it.

**Routes and chrome**

9. `/playbooks/<not-a-uuid>` → 422 on `playbook_id` → `notFound()` from the page. The chrome is in
   Q-b: its container renders, both slots are `null`, and `{children}` — the page — is what triggers
   the 404 (cells C2, C6, C10, C14, C18, C22).
10. Someone else's playbook → 403 panel from the page; the chrome is in Q-b, so no breadcrumb and no
    tabs are drawn around it, but the container and `{children}` are unchanged.
11. `/playbooks/{A}/versions/{version-of-B}`, both owned by the caller → `notFound()` once both
    queries resolve (§8.3).
12. `/playbooks/{A}/versions/{version-of-B}` where B is someone else's → the version request answers
    403 first and the page renders the forbidden panel; the mismatch guard never runs.
13. **An uppercase or mixed-case playbook id in the URL** → the server answers 200 for it, the chrome
    and the page both render, and the mismatch guard compares two response bodies, so it does not
    fire. A guard written against the route param would 404 here (§8.3, A-10).
14. A deep link to any of the seven routes while anonymous → `RequireSession` skeleton, then
    `/login?next=…`. Unchanged.
15. The playbook query fails on `/edit` **before** the editor has a document → cells C5/C6: the
    editor renders its own skeleton or error panel, the chrome renders no breadcrumb, and there is no
    link to a playbook that is not there.
16. **The playbook query fails on `/edit` *after* the editor is mounted and dirty** — the pre-publish
    `fetchQuery` at `use-playbook-editor.ts:141` fails, or the post-201 invalidation's refetch does →
    cell **C8**: `status` is `error`, `data` is still the cached playbook, and the chrome therefore
    renders *exactly what it rendered a moment ago*, container, breadcrumb, width and all.
    `{children}` is neither unmounted nor remounted; the editor keeps its document, its phase, its
    `setAsideSlot` and its pending write. Under v1's rule this cell silently destroyed the document.
    Guarded by **T-8**.
    **What the chrome's stability does not cover:** the page below applies its own gate, and
    `playbook-editor.tsx:82` returns an `ErrorPanel` on `query.error !== null` regardless of `data`,
    so in C8 the editor's *body* is replaced even though the chrome is not. **The document
    survives** — `usePlaybookDraft` is called at `:56`, above the early return at `:79-91`, so the
    hook is not unmounted and the model, the pending write and `setAsideSlot` are intact — and the
    panel carries an in-app `Link` to `/` (`:254`), now counted as row 6 of §5.4. §7.3 moves that
    gate to `data === undefined`, which removes the swap, the 404 `notFound()` on this path, and the
    undocumented dependence on hook order; Q5 records accepting it as pre-existing instead
    (A-r2-2).
17. An unknown sub-route under `/playbooks/[id]` → Next 404s before the chrome decides anything;
    R-6's row exists for the case where a future route is added and §5.3.3 is not updated.

**Shell**

18. Viewport < 768px on `/` → no sidebar, no toggle, full-width list.
19. Viewport < 768px on `/playbooks/[id]` → the rail stacks below the steps.
20. `/?page=2` with the sidebar's own `playbooks(1)` request failing while the centre's
    `playbooks(2)` succeeds → the sidebar's whole Playbooks band, heading included, is absent; the
    account band and the centre list are unaffected (§4.3, A-6).
21. `user.username === null` → the sidebar's account line is omitted entirely, as the account menu's
    already is (`account-menu.tsx:33`); no `@null`.
22. A playbook title long enough to break the breadcrumb → one-line truncation with the full value in
    `title`, as the row list already does.
23. `sh:theme` holds a value this build does not know → treated as `DEFAULT_THEME`, i.e. dark (§3.3).

---

## 11. Test plan

Few rows, each aimed at a way the code can be silently wrong, each naming the mutation that must red
it **and only it** — with **two named exceptions**: T-8's two mutations also red T-3's containment
assertion, deliberately and for a stated reason (A-r2-3), and T-7's mutation also reds T-1, because
`PlaybookView` is T-1's mount path and calls `readStoredDrafts` (CP-8). The repo's two standing warnings apply unchanged: `toBeDisabled()` is inert
against this `Button`, and Playwright treats `aria-disabled` as undismissable, so a gate click needs
`{ force: true }`.

> **A standing warning of this project's own, now five cases deep.** Twice before, a test was
> specified or written whose named mutation could not red it — and v1's T-2 made it three; **v2 made it four and five** — T-2's replacement mutation mounted a hook
> that schedules no write (`persist` is set only by `'edit'`, `'restoreStale'` and `'serverMoved'`;
> `'loaded'` sets none, `use-playbook-draft.ts:426-441`), and T-7's mutation sat in `PlaybookView`,
> which T-7 never renders. Both were inside rows written *to fix* earlier instances of this same
> failure, which is the strongest argument there is for the rule that follows. Before a row below
> is called done, **apply its mutation, print the changed
> line, and confirm the expected row and no other goes red.** A green test under a mutation is first
> a reason to doubt the mutation, as `PLAYBOOKS_STATE.md` records for the §16.3 stamp.

### 11.1 Rows that are untouched

`§24.1 rows 1–10` — every model row. They test pure functions and the draft hook and know nothing
about layout. Row 9 (the load cross-product) and `draft-load.test.ts` must stay green **unchanged**
through §6.3's refactor; that is the refactor's acceptance criterion, and T-7's mutation is required
to leave both of them green, which is what proves neither of them crosses the banner/editor seam.

`§24.2 rows 1, 3, 4, 5, 8` — Publish gating (CP-4), publish error rendering, reordering (CP-5), the
CP-6 copy guard, argv identity. Row 1's fixture loses the title props; its assertion is unchanged.

`delete-playbook-dialog.test.tsx` (§24.2 row 7), `stale-draft-dialog.test.tsx` (row 2),
`command-fields.test.tsx`, `step-list.test.tsx`, `pagination.test.ts`, `use-playbook-list.test.ts` —
all untouched, because the components under them are moved, not changed.

### 11.2 Rows that must be rewritten

| Row | Today | After |
|---|---|---|
| §24.2 row 6 (editing while `staleDeferred`) | mounts the editor from `/playbooks/[id]` | same assertions, mounted from `/playbooks/[id]/edit`. The timer-advance note stays: it is what keeps §24.1 row 3's mutation (c) reding row 3 alone |
| §24.2 row 9 (T-16b feedback) | as above | as above |
| `playbook-editor.test.tsx` "the loaded title" | the toolbar input | **moves** to `playbook-settings.test.tsx` as "the rename field opens with the server title", mounted **after** the query resolves, since the field does not exist before then (§7.2, A-5) |
| `playbook-editor.test.tsx` "gates delete on the new title once a rename succeeds" | editor + `onRenamed` | **moves** to `playbook-settings.test.tsx`. Rename and delete now read one query, so the assertion is that the confirm gate accepts the **new** title on the render immediately after the 200, with **no refetch resolved**. Mutation: **drop the `setQueryData` and keep the invalidation** — the row reds without any network round trip being simulated, which is the point (F-r1-6); a second mutation, "drop the invalidation and keep `setQueryData`", must leave it green, because the list, not this page, is what the invalidation serves |
| `playbook-editor.test.tsx` "adding a step moves the caret" | unchanged subject | unchanged, only the mount route |
| `e2e/playbooks.spec.ts` | one scenario over five routes | one scenario over seven (§11.4) |

### 11.3 New rows

| # | Under test | The edge | Mutation |
|---|---|---|---|
| **T-1** | `DraftPendingBanner` through `PlaybookView` — the cell → copy map | one assertion per cell: **L1 → no banner at all**; L2 → the set-aside line only; L3 → the unsaved line only; **L4 → both lines**; L5 → the stale line with *both* version numbers; **L6 → the stale line and the set-aside line**, i.e. both facts | **two mutations, one cell each** (F-r1-4). **(a)** render the banner from `active !== null` instead of `cell !== 'L1'` → reds **L2 alone**: L1 still renders nothing, and L3–L6 all have an active envelope so they are unaffected. **(b)** drop `draft.pending.setAsideAlso` from **L6's** line list only → reds **L6 alone**, leaving L4's two-line assertion green. v1 named one mutation and claimed it red two rows; it reds L2 and leaves L6 intact, because L6 has an active envelope and still renders both of its lines |
| **T-2** | `PlaybookView` — the read page writes nothing (CP-3, CP-7) | seed **both** keys for the playbook under test **and a third `sh:draft:` key for an unrelated playbook**; snapshot the entire `sh:draft:` key set — membership **and** value — mount the page, expand a row, click nothing, unmount. Assert the set is byte-identical to the snapshot. Then call `flushActiveSlot(playbookId, null)` and re-read the set: it must still be identical, which is how "no pending write was scheduled" is asserted through exported surface rather than through a private map. That probe is sound in the direction it is used: `flushActiveSlot` commits a pending write if one exists, and a committed write carries `savedAt: Date.now()` (`use-playbook-draft.ts:590`), which cannot equal the seeded value — so an unchanged key set is a true observation of "nothing was pending". The early return that makes `flushActiveSlot` fatal as a *mutation* is exactly the signal wanted from it as a *probe*. Passing `null` for `setAsideSlot` is the conservative choice: any other value could short-circuit at `draft-storage.ts:117-120` and make the probe vacuous | **(a)** mount `usePlaybookDraft` inside `PlaybookView` **and dispatch one `{ type: 'setOsTarget' }` from the row-expand handler** — the strongest mutation, because it is the regression CP-7 exists to catch. The dispatch is what makes it a mutation at all: mounting the hook **is not by itself a CP-7 violation and schedules nothing**, because `persist` is set only by an `'edit'` dispatch (`use-playbook-draft.ts:383`), by `'restoreStale'` (`:455`) and by `'serverMoved'` (`:535`), while `'loaded'` sets none (`:426-441`) and §6.2 puts no input on the page. With the dispatch, the persist effect at `:660-670` calls `scheduleActiveWrite`, the hook's own unmount flush commits it, and the active key's value changes. (With both keys seeded the cell is L2, L4 or L6 — never L5, which needs the deferred key absent — so the phase is `staleDeferred` and the edit is not swallowed by the guard at `:575-581`, and `setAsideSlot` is `'deferred'`, so the write is not suppressed by the active-slot hold at `draft-storage.ts:117-120`.) v2 said the write "arrives at the flush" with no dispatch anywhere; it does not, and T-2 stayed green (F-r2-2). **(b)** call `writeActiveSlotNow(<any valid `DraftEnvelope` for `playbookId`>, null)` in a cleanup effect — it writes unconditionally (`draft-storage.ts:139-149`), so the active key's value changes. v2 wrote this as `writeActiveSlotNow(envelopeOf(model, playbookId, 'edit'), null)`, which cannot be written: `envelopeOf` is module-private (`use-playbook-draft.ts:585`) and `model` is not in `PlaybookView`'s scope (A-r2-5). **Not** "call `flushActiveSlot` on unmount": that is a no-op here (`draft-storage.ts:153-154`) and reds nothing (F-r1-3). **(c)** give the banner a discard control wired to `clearDraft` — a key disappears from the set. *This row is the whole guarantee of §6.4; it must be written before `PlaybookView` is* |
| **T-3** | `PlaybookChrome` — slots and selection | with `data === undefined` (Q-a **and** Q-b, driven separately), **no breadcrumb link and no tab link is rendered, and `{children}` is still rendered inside the container**; with data, exactly one `aria-current="page"` among three tabs, selected from the pathname; on `routes.playbookEdit(id)`, a breadcrumb and **zero** tabs | (a) render tabs while `data === undefined` — reds the first assertion, which is hazard #3; (b) render the tab strip on `/edit` with no selection — reds the third |
| **T-4** | `VersionDetail` — the nested-route mismatch | `version.playbook_id !== playbook.id` → `notFound()` is called and no step is rendered; equal → the steps render; **and a `playbookId` route param that differs from the response's id only in case renders the steps** | (a) drop the comparison — reds the mismatch assertion alone; (b) compare `version.playbook_id` against the **route param** instead of `playbook.id` — reds the case assertion alone (A-10) |
| **T-5** | `ReadOnlyStep disclosure="collapsible"` | the header is a `button` with `aria-expanded="false"` and `aria-controls`; the body is absent until it is pressed; **the 12-character hash is not part of the button's accessible name** and the full hash is in `title` | put the hash inside the button — the accessible-name assertion reds, and only it |
| **T-6** | `DEFAULT_THEME` and `THEME_INIT_SCRIPT` (R14) | **the assertion:** with no `sh:theme`, evaluating `THEME_INIT_SCRIPT` in jsdom with `matchMedia` stubbed **light** sets `.dark` on `documentElement`. **Two controls:** with `sh:theme='light'` it does not; and, with `sh:theme='system'` stored, a component mounted inside `ThemeProvider` reads `useThemeContext().theme === 'system'` once the mount effect has run. **Not `readStoredTheme()`**: it is module-private (`theme-provider.tsx:19`) and §3.3 adds exactly two exports to that file, so asserting on it would mean widening a module's surface for a test (A-r2-4). The context reading is the same assertion through shipped surface, and it is invariant under the mutation for the same reason: a stored value short-circuits the ternary in `readStoredTheme`, which the provider's mount effect is what calls. | set `DEFAULT_THEME` to `'system'` — **it reds the no-key assertion alone**. The two controls pass before and after *by design*: a stored value short-circuits the `||` in the script and the ternary in `readStoredTheme`, so the default is never consulted on those paths. They are in the row to prove an explicit stored choice still wins, not to be red by this mutation; v1 claimed the mutation red two of them (F-r1-9). *This row is why the default is one constant and the script is built beside it; with four literals the mutation reds nothing* |
| **T-7** | **the banner/editor seam (CP-8)** | for **each of the six cells**, with the *same* seeded `localStorage` and the *same* `PlaybookResponse` fixture: `readStoredDrafts(playbookId, server.current_version.version_number).cell` **equals** `renderHook(() => usePlaybookDraft({ mode: 'edit', playbookId, server })).result.current.loadedAs`. The L5 and L6 fixtures **must** set `baseVersionNumber === current − 1`, and that is load-bearing rather than incidental: at `current − 5` the mutated classifier would still call L5 and L6 stale, both would answer their own cell, and only two of the four would red | **off-by-one the `currentVersionNumber` the banner's half is classified against, inside `readStoredDrafts`** — it passes `currentVersionNumber - 1` to `classifyStoredDrafts`. That is the one point on the row's left-hand side that the row actually executes: `resolveLoad` reads its two envelopes itself and calls `classifyStoredDrafts` directly (§6.3), so the editor's half is untouched and the two sides separate. v2 put the off-by-one in **`PlaybookView`**, which T-7 never renders — nothing the row observes changed and it stayed green on all six cells, the same shape as F-r2-2 and in the row that exists because of F-r1-5 (F-r2-3). Four of the six assertions red: with the fixture below, **L3 → L5** and **L4 → L6** on the banner side while the editor still answers L3/L4, and **L5 → L3** and **L6 → L4** while the editor still answers L5/L6. **L1 and L2 are invariant**, having no active envelope and therefore no staleness axis — they are controls, as in T-6. The decisive property is the other half: **`draft-load.test.ts` and §24.1 row 9 must stay green under it**, and they do, because neither calls `readStoredDrafts` and neither crosses the seam. That is exactly why this row exists and why "T-1 plus row 9 staying green" was not a guard (F-r1-5) |
| **T-8** | **`PlaybookChrome` — the stable element tree (CP-9, F-r1-1)** | a child component rendered as `{children}` increments a counter in a mount effect. Drive the chrome's query **Q-a → Q-c → Q-d** without unmounting the chrome and without changing the pathname: resolve the query, then fail a refetch so the cache keeps the value. Assert the counter reads **1** at the end, and that in the final state the breadcrumb is present and names the cached title | **return `{children}` bare on the pending branch** — v1's rule, in one line. The counter reads **2**. **It reds T-3 as well, by design** (A-r2-3): T-3 asserts that `{children}` is still rendered *inside the container* while `data === undefined`, which is this same invariant observed from the slot side, so a mutation that collapses the tree must red it too. That overlap is the one exception to the rule at the head of §11 — a reviewer who applies this mutation and sees two rows red has confirmed the mutation, not found a bad one. It is kept rather than resolved by moving the containment assertion out of T-3, because T-3 is the only row that drives Q-a and Q-b separately and is therefore where containment is cheapest to observe. A second mutation, "return `{children}` bare when `status === 'error'`", must also red both rows and is the Q-d half of the same defect. |

No test is added for `routes.ts`: `tsc` fails on every stale `routes.version(…)` call, and §24's rule
is not to test what the type checker guarantees. No test is added for the palette: a token-value test
asserts the file against itself. The contrast arithmetic of §3.2.1 is recorded in `TESTS.md` as
deliberately untested, with the checkpoint-1 eye check as its gate.

### 11.4 E2E — the one scenario, rewritten

The current scenario walks the card, "Add step", Publish and the danger zone; all four move. The
replacement keeps both of its load-bearing assertions — the strict-prefix delete gate with
`{ force: true }`, and the quiet 409 that is neither cleared nor claimed as a success — and adds the
two assertions only a browser can make: that the unmount flush is real, and that the read page offers
no discard.

```
e2e/playbooks.spec.ts
  register → `/` → the empty state explains what a playbook is
  topbar "New playbook" → title → quick-add `package nginx` → Publish version
      → lands on /playbooks/{id}, the READ page: a collapsed step row, a 12-char hash,
        the About rail showing Version 1 and 1 step, and NO input on the page
  expand the row → the package name is readable as text
  topbar "Playbooks" → the row list in one frame → open the row → back on the read page
  "Edit" → /playbooks/{id}/edit → Add step → Shell script → script text
      → Directory step with mode "zzz" → Publish → aria-invalid on Mode, the server's
        English verbatim → fix to 0700 → Publish → "Version 2 published.", still on /edit
  Publish again with no edits → the quiet "no changes to publish", nothing cleared
  type one more character into the script, then click the breadcrumb (NO publish)
      → on the read page: the PUBLISHED script is shown, and a banner offers
        "Continue editing" — and the page has no discard control    ← §6.4 and §13.5, live
  "Continue editing" → the typed character is back in the editor
  Versions tab → Version 2 is "current" → open it
      → /playbooks/{id}/versions/{versionId}, hash and steps, Versions tab still current
  Settings tab → rename → the breadcrumb shows the new title immediately
  Settings → danger zone → type "Nginx" against "Nginx on a fresh box" (a STRICT PREFIX)
      → aria-disabled present, force-click issues no request
      → type the exact title → Delete → back on `/`, the empty state again
```

Assertions stay on behaviour a user can reach, never on request counts, never on `toBeDisabled()`.
The rename step asserts "immediately" on purpose: it is the one place in the browser where §7.2's
`setQueryData` is distinguishable from the invalidation alone.

---

## 12. Contract changes and flags

### 12.1 Surfaces this branch does not solely own

| Surface | Change | Compatibility | Rollback |
|---|---|---|---|
| `shared/styles/tokens.css` | every colour value, both themes; two size tokens added | no token added, renamed or removed in the colour set; no call site changes | restore the file |
| `shared/providers/theme-provider.tsx` | `DEFAULT_THEME` and `THEME_INIT_SCRIPT` exported; four `'system'` literals collapse into one constant | additive exports; the preference type and the three values are unchanged | set `DEFAULT_THEME` back to `'system'`; nothing else moves |
| `app/layout.tsx` | the script string is imported instead of declared | behaviour-identical | inline it again |
| `shared/config/routes.ts` | `playbookEdit`, `playbookSettings`, `playbookVersion` added; **`version` removed** | **breaking for one call site**, caught by `tsc` | restore `version` and the deleted route directory |
| `widgets/app-topbar/app-topbar.tsx` | full-bleed width | visual only; reverses one line of the visual pass, with authority (§4.2, A-11) | restore the two classes |
| `features/playbooks/index.ts` | exports `PlaybookView`, `PlaybookChrome`, `PlaybookSettings`, `PlaybookNavList` and their skeletons; `VersionDetail` gains a prop | additive except `VersionDetail` | — |
| `PlaybookDraft` (`use-playbook-draft.ts`) | **`snapshotTitle` and `onRenamed` removed** | breaking for two call sites, both deleted in the same change; argued safe against §13 in §7.2, **and only safe together with §7.2's `setQueryData`** | restore both and the editor's title path |
| `PlaybookEditor` (`use-playbook-editor.ts`) | `rename`, `remove`, `renaming`, `deleting`, `deleteError` and the `'renamed'` notice removed | breaking for one call site, rewritten here | restore them |
| `EditorToolbarProps` | five props removed | breaking for one call site and one test | restore them |
| `ReadOnlyStepProps` | `disclosure` added, **required** | breaking for one call site; required on purpose, so neither caller can inherit the other's behaviour by accident — and that is what keeps `PLAYBOOKS_SPEC.md:790` scoped rather than broken (§6.2) | make it optional with `'expanded'` as the default |
| `VersionRowProps` | `playbookId` added, required | breaking for one call site | — |
| `shared/i18n/messages/{en,ru}.json` | §9's additions and seven removals | additive plus removals; `tsc` enforces parity | revert both files together |

**No API contract changes.** No endpoint, status, field path, error code or schema is used
differently than `PLAYBOOKS_SPEC.md` §3 and §7 specify.

### 12.2 What is deliberately *not* changed

`PLAYBOOKS_SPEC.md` §7 (wire types), §9 (the validation mirror), §13.3 (the eight cells), §13.4 (the
transition table), §13.5–§13.7 (writes, storage failures, what each write carries), §17 (error
mapping and the field-path grammar), §23 (CP-1 … CP-6), §24.1 (the model rows). Not "mostly
unchanged" — **unchanged**, and §1.3 derives why rather than asserting it.

If an implementer finds a cell or a transition that must change to make this design work, that is a
finding: raise it as a SPEC_INCORRECTNESS against **this** document and stop, rather than editing the
table. Three review rounds of `PLAYBOOKS_SPEC.md` were spent on defects that entered as local,
locally-correct edits to that table.

### 12.3 New flag for the backend

| # | What | Why it matters | Ask |
|---|---|---|---|
| **P-9** | **`GET /playbooks` is ordered `created_at DESC, id DESC`** (`playbook_repository.py:102`) while the only timestamp the row renders is `updated_at` | A playbook edited today does not move. With one page it is invisible; past 20 playbooks, the one the user just worked on can sit on page 2 while the list is headed by things they have not touched in months. The sidebar (§4.3) cannot be labelled "recent" for the same reason | Order by `updated_at DESC, id DESC`, or expose `?sort=` |

---

## 13. Document amendments owed

Gated at checkpoint 4, by name, in the PR body.

| # | Document | Edit |
|---|---|---|
| 1 | `docs/planning/PLAYBOOKS_SPEC.md` | Mark **§5**, **§6.2** (width), **§10.1's composition line at `:719`** — the toolbar loses the title/rename pair and the overflow menu — **§15** and **§16** superseded **in place**, each pointing at the section here that replaces it. Do **not** rewrite the document. **§10.3 is *not* superseded**: it is the step row, it holds no toolbar, and the only edit it takes is a scoping clause on its `:790` sentence — "Steps are never collapsed" is **scoped to the editor**, with a pointer to §6.2 here for why the read page is exempt (F-r1-7). Separately amend §16.2's sentence "the only place `hash_id` appears in the product" — R6 adds the read page (§6.2) |
| 2 | `docs/UI/DECISIONS.md` | Record that its one open question is **resolved**: the read-page banner offers continue only, no discard, with a pointer to §6.4 |
| 3 | `docs/planning/PLAYBOOKS_STATE.md` | Journal entries for this branch; note that И-1 … И-11 are untouched; note that the "отложенный визуальный проход" item about `--container-lg` is closed by §4 and §5.3, and that the `Field` `min-h-5` item is still open. **Record explicitly that §4.2 reverses a line of the completed visual pass**: `:830` moved the topbar to `--container-md` so that it matched the content grid, and §4.2 makes it full-bleed again. The authority is **R1** (the information architecture changes, so there is no longer one content width), **R7** (a sidebar on `/`) and the three screenshots in `docs/UI/` — not preference. Note also that `:726`'s sticky-toolbar shadow is still open and is now load-bearing for §5.3.5's third reason (A-11) |
| 4 | `docs/planning/TESTS.md` | §11's **eight** new rows with their mutations; the six moved/rewritten rows; the §3.2.1 contrast arithmetic under "deliberately untested"; and the standing warning at the head of §11 about mutations that cannot red their own rows — now **five** cases, two of them inside rows written to fix the first three — plus the one deliberate mutation overlap (T-8 reds T-3's containment assertion, A-r2-3) |
| 5 | `CLAUDE.md` (this repo) | The Primer claim at `:25` becomes true for the first time — say so; add the seven routes and `src/widgets/app-sidebar/`; add `docs/UI/DECISIONS.md` and this spec to "Read first" |
| 6 | `../monolith/docs/BACKEND_ISSUES.md` | Append **P-9** (§12.3) |

---

## 14. Checkpoints

Each gate is `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, plus what the row names.

| # | Content | Gate |
|---|---|---|
| **1** | `tokens.css` both themes (§3.2) including the `--fgColor-subtle` deviation · `DEFAULT_THEME` + `THEME_INIT_SCRIPT` (§3.3) · the topbar's width (§4.2) · the two size tokens | gate, plus **T-6**, plus both themes compared by eye against the three screenshots in `docs/UI/`, plus a contrast check of `--fgColor-muted`, `--fgColor-subtle` and `--fgColor-accent` on **both canvases in both themes** — `--bgColor-default` *and* `--bgColor-muted`, the latter being where the narrowest subtle pair lives (4.64:1) — plus **`--fgColor-onEmphasis` on `--button-primary-bgColor-rest`**, the narrowest text pair in the palette (4.52:1 in light) (§3.2.1, A-7) |
| **2** | `routes.ts` (§5.2) · `(app)/playbooks/[id]/layout.tsx` + `PlaybookChrome`, `PlaybookBreadcrumb`, `PlaybookTabs` (§5.3) · `classifyStoredDrafts` and the `resolveLoad` refactor (§6.3) · `PlaybookView`, `ReadOnlyStep`'s disclosure, `PlaybookAbout`, `DraftPendingBanner` (§6) | gate, plus **T-1, T-2, T-3, T-5, T-7, T-8 written before the components they cover**, plus proof that §24.1 row 9 and `draft-load.test.ts` are green **without being edited** — both as the refactor's acceptance criterion and as T-7's mutation control |
| **3** | the editor's reduction (§7.1) · `/settings` and `usePlaybookSettings` (§7.2) · the `usePlaybookEditor` split (§7.3) · the versions pair and the mismatch guard (§8.2, §8.3) · `routes.playbookEdit` from "Use as a base" | gate, plus **T-4**, plus the six rewritten/moved component rows of §11.2, plus a check that `onRenamed` and `snapshotTitle` have no remaining reference, plus a check that the rename path calls `setQueryData` **before** any invalidation **and merges `title` and `updated_at` rather than replacing the entry** (§7.2, F-r2-1), plus a check that the editor's load gate reads `data === undefined` (§7.3, A-r2-2) |
| **4** | `widgets/app-sidebar/` and `PlaybookNavList` (§4.3) · the row list (§8.1) · both message files complete (§9) · the rewritten E2E (§11.4) · all six amendments of §13 | gate, plus `pnpm test:e2e` against a running monolith, plus `code-reviewer` |

---

## 15. Migration and rollback

### 15.1 Where this branch sits

```
monolith/feature/playbooks-cas     approved, NOT merged — all eight endpoints 404 without it
        ↓ must ship first
frontend/feature/playbooks         built, reviewed, NOT merged
        ↓ this branch is on top of it
frontend/feature/github-shell      this work
```

**Deployment order is fixed and two deep.** Merge and deploy `playbooks-cas`, then merge
`feature/playbooks`, then merge `feature/github-shell`. Deploying this branch against an API without
CAS produces seven routes that all 404 — the same failure `PLAYBOOKS_SPEC.md` §28 names, one level
deeper.

**Keep them as two pull requests, not one.** `feature/playbooks` carries six rounds of spec review,
three implementation checkpoints and a live backend run in its history; squashing this restructure
into it destroys the ability to bisect a behaviour change to the round that introduced it. The cost
is one rebase.

**If `feature/playbooks` takes further fixes, this branch rebases onto it**, and the conflicts will
be concentrated in exactly five files: `playbook-editor.tsx`, `editor-toolbar.tsx`,
`use-playbook-editor.ts`, `routes.ts` and the two message files. Rebase before each checkpoint rather
than at the end.

### 15.2 Rollback

Revert is **delete the branch** — one `git` command, proposed by the agent and run by the human. No
migration, no server state, no flag, no npm change.

Three things survive a revert, and all three are harmless:

1. `sh:theme` values written while dark was the default. They are explicit user choices in the same
   three-value vocabulary and the old build reads them identically.
2. `sh:draft:*` keys written during testing, both suffixes. No code outside the feature reads the
   prefix, and N-1 removes them after 30 days.
3. The document amendments of §13. Amendments 3, 4, 5 and 6 correct or record facts that are true
   regardless of this branch and should survive; 1 and 2 are tied to it.

A **partial** rollback worth naming: §3 (palette and dark default) is independent of §4–§8 and can be
reverted alone by restoring `tokens.css` and setting `DEFAULT_THEME` back to `'system'`. Nothing in
the restructure depends on a colour value. The reverse is not true: §4–§8 assume Primer's spacing of
tone (`--bgColor-inset` as a distinct surface, the orange underline token) and would look unfinished
on the Notion palette.

---

## 16. Critical paths

CP-1 … CP-6 of `PLAYBOOKS_SPEC.md` §23 are **unchanged and still binding**. This work adds three
invariants of its own; all three are testable and all three reference a decision.

| # | Invariant | Blast radius if violated | Guarded by |
|---|---|---|---|
| **CP-7** | **Exactly four surfaces outside the mounted editor touch a `sh:draft:` key, and this is the closed list** (R3, R5, §6.4): **(1)** N-1's age prune, run once per document from `PlaybookList`'s mount effect on `/` (`playbook-list.tsx:86` → `draft-storage.ts:193`), deleting either suffix of any playbook past `DRAFT_MAX_AGE_MS`; **(2)** T-17's two `clearDraft` calls after a successful delete, which this branch moves from the editor to `/settings` (§7.2); **(3)** T-18's `writeDraft(envelopeFromVersion(…), 'active')` from the frozen-version page (`use-version.ts:53`); **(4)** L8's delete-on-parse-failure inside `readDraft` (`draft-storage.ts:87`), inherited by every reader including `readStoredDrafts`. **`PlaybookView`, `DraftPendingBanner` and `PlaybookChrome` add no fifth** | A read page that destroys a document the user cannot see, or a sixth deletion cause outside §13.4's five — the exact failure CP-3 exists to prevent, reintroduced through a page added to avoid it | **T-2**, mutation-checked, plus the fact that (1), (3) and (4) are unchanged code this branch inherits and does not touch |
| **CP-8** | **The read-page banner and the editor's load derive the cell from the same function, and are given the same inputs wherever one mount can supply them** (R5, §6.3) | The banner tells the user one thing and the editor does another; the user acts on a false statement about work they cannot see | **T-7** — the only row that crosses the seam — plus **T-1** for the cell → copy half and §24.1 row 9 for the cell → phase half. §24.1 row 9 stays green under T-7's mutation; **T-1 reds with it**, because `PlaybookView` is T-1's mount path and calls `readStoredDrafts`. That overlap is named in §11's preamble as the second exception to one-mutation-one-row — it is evidence the seam is real, not a defect in either row |
| **CP-9** | **No layout or chrome above a route changes the element type or position of `{children}` as a function of query state. A mounted editor is unmounted only by navigating away from `/edit`** (R3, §5.3.1) | A dirty editor is destroyed with no click and no navigation; under T-7q the working document is memory-only, so the loss is total, silent and caused by a network hiccup. It also re-enters §13.3 from the layout, defeating the `phase === 'loading'` gate the whole of §13 leans on | **T-8**, mutation-checked, and §5.3.4's enumeration, in which the element-tree column is identical in all twenty-four cells |

> **Why CP-7 is an enumeration and not an absolute.** v1 wrote it as "no surface outside the mounted
> editor writes or deletes a draft key, except T-17's two calls" — a sentence contradicted three
> times by code this branch keeps, one of whose contradictions (`PLAYBOOKS_SPEC.md:1035`) says
> "running on `/`, outside any editor" in as many words. A false absolute has exactly two fates: it
> is noticed and ignored, which costs the invariant its authority; or it is "enforced", and someone
> deletes N-1 to make the document true. Both are worse than a list of four a reader can check
> against the source in a minute. §6.4's refusal of a read-page discard rests on this invariant, so
> it has to be one that survives being checked (F-r1-2).

> **`isDraftStorageAvailable`'s probe is not a fifth accessor.** `draft-storage.ts:62-74` writes
> `sh:draft:probe` and removes it **inside the same call**, before returning, and memoises the answer
> in a module-level `availability` so it runs at most once per document. Its only caller is
> `usePlaybookDraft` (`:644`) — inside the editor, which is the surface CP-7 excludes by construction.
> It therefore adds nothing outside the editor and leaves no key behind, which is also why T-2's
> whole-key-set snapshot is unaffected by it. Recorded because the enumeration is meant to survive
> being checked against the source, and a reader grepping `localStorage.setItem` finds this line.

---

## 17. OUT OF SCOPE

| Not built | Where it goes |
|---|---|
| **A profile page, an author byline, `routes.profile`'s target** | R4 cancels it; P-1 stays open and unworked |
| **Deleting `routes.profile` / `settings` / `settingsSecurity`** | They are stage-③ groundwork that nothing calls; removing declarations is tidy-up this branch does not own |
| **A redirect from `/versions/[id]`** | The route never shipped (§5.1) |
| **A mobile drawer, a hamburger, or any sidebar toggle** | §4.3 — the content is in the centre column; a toggle for a drawer we do not build is a control that cannot work |
| **Tab counters** | §5.3 — the counts are not in the responses the page already has |
| **A second breadcrumb segment on the frozen-version route** | §5.3.3 — the chrome has no version number; the page's own header names it. Q4 records the alternative |
| **A discard control on the read page** | §6.4, resolved. Q1 records what overriding it would cost |
| **Expand-all / collapse-all, or a URL fragment for an expanded step** | §6.2 — per-row local state is the whole feature |
| **A collapsible step row in the editor** | §6.2 — `PLAYBOOKS_SPEC.md:790` stands unchanged there, and `disclosure` is required so the editor cannot acquire one by default |
| **Editing version-level or per-step `context`** | unchanged from `PLAYBOOKS_SPEC.md` §25; Q2 there |
| **A diff between a draft and the published version on the read page** | would turn the read page into an editor surface and put a draft on screen outside `/edit`, which is what R5 forbids |
| **Any change to §13.3, §13.4, §13.5, §13.6 or §13.7** | §12.2 — a design that needs one is a finding, not an edit |
| **`/pull`, `curl`, "run this playbook", a copy-command button, a disabled one, or a "coming soon" row** | nowhere in this client until the backend ships the gate (D5, CP-6) |
| **Fixing `Field`'s reserved error line (`min-h-5`)** | named and deferred by the visual pass; it is shared with the auth forms and needs its own check |
| **Fixing the sticky toolbar's missing shadow (`PLAYBOOKS_STATE.md:726`)** | §5.3.5 cites it as live; fixing it is a separate visual change with its own check, and nothing in this branch depends on it being fixed |
| **Sorting, filtering or searching either list** | no endpoint; P-9 asks for the ordering, not for a control |
| **Any change to `../monolith/src/` or `../monolith/tests/`** | forbidden by `CLAUDE.md` |

---

## 18. Open Questions

| # | Question | Who answers | Blocking |
|---|---|---|---|
| **Q1** | §6.4 **refuses** a discard control on the read page: continue editing is the banner's only action. **Recommendation: leave as specified.** The cost of overriding is enumerated at the end of §6.4 — a new transition with an empty editor column, a fifth member of CP-7 and a sixth deletion cause, a per-cell confirm dialog, and a symptomless cross-tab hole. Note that v1's *ranking* of the reasons was wrong (A-1) and has been corrected; the conclusion did not change | caller | No |
| **Q2** | The provider's `systemPrefersDark` starts `false` on the client, so a stored `'system'` with an OS preferring dark flashes light for one frame. The fix is a lazy initialiser guarded by `typeof window`, and it is hydration-safe because the provider renders no theme-dependent markup. R14 touches the same two files. **Recommendation: take it in checkpoint 1**, as a separate commit | caller | No |
| **Q3** | The sidebar (§4.3) lists **page 1** of a list ordered by `created_at`, so it is "your playbooks", not "recent" (P-9). Past 20 playbooks the sidebar silently shows the 20 oldest-created-first-page entries rather than anything the user is working on. **Recommendation: ship it as specified and raise P-9**; revisit only if the backend adds ordering | caller | No |
| **Q4** | The frozen-version breadcrumb has **no second segment** (§5.3.3, SPEC_INCORRECTNESS-2): the chrome holds the playbook, not the version, and the version's *number* is in a response only the page fetches. **Recommendation: leave as specified** — the page's own header names the version and its hash on the line below, and the Versions tab is already current, so the tail duplicated two things at the cost of a second query axis in the one component whose correctness argument is that it has one. The alternative, if the caller wants the tail: `PlaybookChrome` subscribes to `versionQueryOptions(versionId)` parsed from the pathname, with `enabled` false off R-5, and the tail gates on *that* query's `data === undefined` by the same rule as §5.3.1 | caller | No |
| **Q5** | §7.3 moves the editor's own load gate from `query.error !== null` to `data === undefined`, so that cell C8 — a failed refetch with the value still cached — no longer replaces the editor body with an `ErrorPanel` nor, on a 404, calls `notFound()`. **Recommendation: leave as specified.** The alternative is to accept the body swap as pre-existing and out of this branch's scope, which costs nothing to implement but requires two facts to be written down rather than left implicit: that a dirty document survives the swap **only** because `usePlaybookDraft` is called above the early return (`playbook-editor.tsx:56` vs `:79-91`), and that a refetch answering 404 unmounts the subtree with the blast radius CP-9 names. What is given up by moving it is named in §7.3: no panel and no Retry for a refetch whose failure the publish path already reports. Nothing else in this branch depends on the choice (A-r2-2) | caller | No |

---

## 19. Assumptions Made

| # | Assumption | Why | Reversible |
|---|---|---|---|
| B-1 | The read page's banner is a **projection of §13.3**, computed by a function shared with `resolveLoad` | The only way "the banner never lies about what the editor will do" is close to true by construction — but not fully, which is why CP-8 names the condition and T-7 tests the seam | Yes — at the cost of CP-8 |
| B-2 | `/edit` renders **no** tab strip | §5.3.5's three reasons; chiefly that the tabs would be three more exits from a mounted editor | Yes |
| B-3 | The chrome renders **one element tree in every cell**, with `null` slots while `data === undefined`, rather than returning bare `{children}` | Returning bare `{children}` remounts the subtree below a layout on a query event, which destroys a dirty editor with no navigation (§5.3.1, CP-9). The `null`-slot form buys the same "no links around a 404" property at no structural cost | Yes — at the cost of CP-9, which is the finding that rejected v1 |
| B-4 | Create lands on the **read** page; edit stays on `/edit` after publishing | Create's draft is gone and the thing now exists; edit may still hold a set-aside banner T-13a deliberately kept | Yes |
| B-5 | "Use as a base" pushes `/edit`, not the read page | Otherwise the action whose purpose is to fill the editor ends on a banner asking the user to open the editor | Yes |
| B-6 | The frozen-version page 404s on a playbook/version mismatch, comparing **two response bodies** | A nested route makes the mismatch constructible; rendering B's steps under A's chrome is a lie the server will not catch when both are owned. Comparing against the route param instead would 404 a legitimate uppercase URL (A-10) | Yes — the alternative is to drop `playbookId` from the route, which R10 forbids |
| B-7 | The sidebar is dropped entirely below `md`, with no toggle | Its content is fully present in the same page's centre column; a toggle for an unbuilt drawer is a dead control | Yes |
| B-8 | `--fgColor-subtle` deviates from Primer's current dark value | §3.2.1's arithmetic: Primer's is 4.12:1 on the default canvas and 3.77:1 would be worse on the muted one; this client renders `aria-describedby` text in the token | Yes — by moving every description off the token instead, which is more call sites and more drift |
| B-9 | All new copy sits under `playbooks.*`, including the sidebar's | Keeps the shipped CP-6 guard covering it without modifying a must-not-change test | Yes — by widening the guard, which risks false positives on Russian auth copy (`выполните вход`) |
| B-10 | `onRenamed` and `snapshotTitle` are **removed**, not left in place — but the synchronous title update they provided is **kept**, at its new address (§7.2) | Dead exported surface on a hook whose correctness depends on being readable in one sitting; and a removal that silently drops a fix is a regression wearing a cleanup's clothes | Yes |
| B-11 | The pending banner renders **no heading** — `playbooks.draft.pending.title` is not added | §6.4's table is the complete render contract and gives it no row; a heading above a one-line `Flash` is noise, and it would make T-1's "only" assertions false. Reinstating it means a row in §6.4 per cell and a rewording of T-1 (A-3) | Yes, at that cost |
| B-12 | The sidebar's Playbooks band — heading included — is owned by `PlaybookNavList` and disappears entirely on its own query error | One component must own "render nothing", or an error leaves an orphaned heading; and the page-1 dedupe argument does not hold on `/?page=2` (A-6) | Yes |
| B-13 | The editor's load gate moves to `data === undefined`, matching the chrome's | A page-level gate on `status` has the same failure shape as the layout-level one CP-9 forbids, one level down; and leaving it makes the survival of a dirty document depend on hook order that nothing states and no test pins. The error it suppressed in Q-d is already reported by the publish path that caused the refetch | Yes — at the cost of Q5's two written-down facts |

---

## 20. Project Rules Loaded

| Source | What it constrained |
|---|---|
| `CLAUDE.md` (this repo) | No comments of any kind — **every code block in this document is prose for the reader and none of its annotations may be transcribed into source**, exactly as `PLAYBOOKS_SPEC.md` §18 states · layer boundaries, which decide widget-versus-feature for the sidebar (§4.3) and the chrome (§5.3) · named exports · kebab-case files · Server Components by default · **no colour literal outside `shared/styles/`**, which is what makes R2 a one-file change · **no path literal**, which is what makes §5.3.3's tab selection a comparison against `routes.*` · no `any`, no `!` — which is also why T-2 asserts the pending-writes map through `flushActiveSlot` rather than by reaching into it · `docs/` is prose only · few tests, each aimed at a silent wrongness, mutation-checked · **do not render controls that cannot work**, which decides §4.3's missing drawer toggle, §5.3's empty slots and §5.3's missing tab counters |
| `docs/UI/DECISIONS.md` | R1–R14, A1, A2, A4, A5 — the input, not reopened. Its one open question is resolved in §6.4 |
| `docs/UI/*.png` | The target: full-bleed topbar, left sidebar on the dashboard, tab strip with an orange underline, right "About" rail, framed row lists, dark canvas |
| `docs/planning/REDESIGN_STATE.md` | The coordinator's three independent verifications (§5.3's line 455, `flushActiveSlot`'s early return, the absent visual-pass finding), and his correction of his own report on A-1, and for r2 his three source checks behind F-r2-1, F-r2-2 and F-r2-3, each of which this document re-verified against the files before acting on it |
| `docs/planning/PLAYBOOKS_SPEC.md` r6 | §3 the eight endpoints · §4.1 the widget test · §5.2 the Server-Component route rule · §7 wire types · §9 the mirror · **§13 in full**, including `:1033`'s six columns for T-17 and `:1035`'s "outside any editor" for N-1 · §10.1 `:719` (the toolbar's composition) and §10.3 `:790` (the never-collapse rule) · §16.3 "Use as a base" · §17 error mapping · §21 the key conventions and the CP-6 rule · §23 CP-1…CP-6 · §24's test philosophy and its two tooling warnings · §25 the out-of-scope list |
| `docs/planning/PLAYBOOKS_STATE.md` | И-1…И-11, untouched · the nine implementer notes, chiefly #1 (`setAsideSlot` is memory-only) and #2 (the flush guard lives in one function) · the live-backend findings · `:726`'s open sticky-toolbar shadow, which is §5.3.5's real third reason · the visual pass of `:817-845` in full — its seven findings, of which §4.2 reverses exactly one (`:830`) with cause, and its own recorded lesson that a green test under a mutation is first a reason to doubt the mutation |
| `src/shared/styles/tokens.css`, `src/app/globals.css` | The exact token names R2 must fill and the `@theme inline` map that makes a value change invisible to call sites |
| `src/shared/providers/theme-provider.tsx`, `src/app/layout.tsx` | The four `'system'` literals R14 must collapse into one, and the `||` short-circuit that makes two of T-6's three assertions controls |
| `src/shared/i18n/navigation.ts`, `src/shared/i18n/request.ts` | That `usePathname` is a bare re-export and that no locale segment exists — the corrected premise of §5.3.3 |
| `src/shared/lib/query/query-client.ts`, `src/features/playbooks/model/queries.ts` | `staleTime: 0` on the playbook query and two retries on 5xx — together, what makes cell Q-d reachable and §6.4's invariant conditional |
| `src/shared/ui/*` | `UnderlineNav` (unused, exactly R8) · `Panel`/`PanelRow` (exactly R12) · `Button`'s `aria-disabled`-only gating · `Field`'s description slot, which decides §3.2.1 |
| `src/features/playbooks/**` | `resolveLoad`'s six branches, which §6.3 moves without changing · `draft-storage.ts`'s `readDraft` delete-on-parse-failure and `flushActiveSlot`'s early return · `use-playbook-editor.ts`'s publish path (`:141`, `:151`, `:164`, `:190-191`), which §7.3 does not touch and §7.2 copies from · `use-version.ts:53-54` · `playbook-list.tsx:86,90` · `editor-toolbar.tsx:42-49` · `api/rename-playbook.ts:5-9` and `api/create-playbook.ts:7` — the two return types that decide §7.2 step 1 (`PlaybookSummaryResponse` from `PATCH`, `PlaybookResponse` from `POST`) · `ui/playbook-editor.tsx:56,79-91,254` — the hook above the early return, the gate §7.3 moves, and the panel's home link |
| `src/features/playbooks/model/playbook-copy.test.ts` | Scans `playbooks.*` only — the reason for §9's rule |
| `e2e/playbooks.spec.ts` | The two assertions worth carrying into the rewrite: the strict-prefix delete gate with `{ force: true }`, and the quiet 409 |
| `../monolith/docs/openapi.json`, `monolith/src/.../playbook_repository.py` | That no API change is needed, and that the list is ordered by `created_at` (P-9) |
