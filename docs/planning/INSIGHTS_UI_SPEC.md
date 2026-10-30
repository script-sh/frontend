# Spec: `insights-ui` — filling the interface

Spec version: **1** · Date: 2026-10-30 · Branch: `feature/insights-ui` (on `feature/visual-redesign`) · **Built** — see `TESTS.md`

## 1. The brief

The customer, 2026-10-29, after the redesign: the design is good but most of it is empty, only
playbooks show. They chose four directions: **script view + diff, playbook templates, AI
generation + explain, stats and tags**, with AI behind a port and a fake adapter until a key
exists. This branch is the frontend half of the first and the third of those that need no AI;
the AI work is a later PR.

The backend is `script-sh/monolith#13` (`docs/INSIGHTS_SPEC.md` there) plus the IP rules of #12,
which have had no screen until now.

## 2. Surfaces

| # | Surface | Where | API |
|---|---|---|---|
| U1 | **Search and tag filter** on the home list; the query lives in the URL (`?q=&tag=&page=`) so a filtered view is linkable and Back works | `/` | `GET /playbooks?q=&tag=`, `GET /tags` |
| U2 | **Tags and pull count on every card** | `/` | summary fields |
| U3 | **Script tab** — the compiled Bash of the current version, line-numbered, copy and download | `/playbooks/[id]/script`, new tab | `GET /versions/{id}/script` |
| U4 | **Script on a version page** — the same viewer, collapsed by default | `/playbooks/[id]/versions/[versionId]` | same |
| U5 | **Pull stats** — total and last pull in the About rail; per version in the history | view, versions | `pulls` |
| U6 | **Compare versions** — steps added, removed and kept, plus target and context changes | `/playbooks/[id]/compare?base=&head=` | two `GET /versions/{id}` |
| U7 | **Tags editor** in settings | settings | `PUT /playbooks/{id}/tags` |
| U8 | **IP rules** in settings: list, add, remove, and what each rule does *now* | settings | `/playbooks/{id}/ip-rules` |
| U9 | **Templates** on an empty New playbook: one click fills the editor | `/playbooks/new` | none — presets in the client |

## 3. Decisions

| # | Decision | Reason |
|---|---|---|
| D1 | The diff is computed in the client, by longest common subsequence over a step identity of `hash_id` **plus its context** | `hash_id` deliberately excludes context, so two steps with one hash and different `cwd` are different steps to the person reading the diff |
| D2 | "Compare with previous" is offered on a history row only when the previous version is on the same page | The row knows its neighbour; fetching a second page to find one would be a request per row. No link that cannot work |
| D3 | Templates go through the editor's existing `replaceAll` action, only while the draft is empty | Writing storage directly would bypass the draft model and could overwrite unsaved work |
| D4 | Every template must pass `validateEditorState`, enforced by a test | A template that fails on Publish is worse than none |
| D5 | An allow rule on a public playbook is shown **inactive**, not hidden; a private playbook with no allow rule says it is refused to everyone | `FRONTEND_INTEGRATION.md` — so going private surprises no one |
| D6 | Search input updates the URL after a 300 ms pause and resets to page 1 | A page number from another filter is meaningless |
| D7 | Copy for scripts and pulls lives under `playbooks.delivery.`, IP rules under `playbooks.settings.access.` | The copy guard (`playbook-copy.test.ts`) exempts exactly those namespaces; nothing new is exempted |
| D8 | Download is a Blob of the bytes already fetched, named `<title>-v<n>.sh` | No second request, and no link to `/pull` from the owner UI |

## 4. Tests (each aimed at a silent failure, mutation-checked)

- `diffSteps`: insert, delete, reorder, identical hash with different context, duplicate steps.
- Search params: a changed `q` drops `page`; blank `q` is omitted rather than sent (the API answers 422 to `q=`).
- `ruleEffect`: allow on public is inactive; deny is active in both visibilities.
- Every template validates.
- Tag input: commas and spaces split, case folded, duplicates collapse, the limit counts distinct tags.

## 5. Out of scope

AI generation and explain (next PR); a diff of the compiled scripts (the step diff is the one a
person reads); tag rename across playbooks.
