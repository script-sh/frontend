# Navigation - one job per page

**Written:** 2026-11-02. **Status: built**, phases 1-3 (see *As built*). **Supersedes:** the playbook tab
set of `REDESIGN_SPEC.md` §7 (Steps · Script · Versions · Machines · Settings) and the read-first
page's panel order. **Keeps:** every route that exists, the app shell, `VISUAL_SPEC.md`.

## Why

The playbook's first tab, **Steps**, is the whole product stacked in one column: the run command
with four options and a signing key, the link's expiry and fetch limit editor, the approval notice,
the safety review, recent runs, five action buttons, the explainer - and the steps last, below the
fold. Each feature arrived as one more panel on the page that already existed. A reader who opened
the playbook to see what it does scrolls past how to run it; one who came to run it scrolls past
how often it ran. Settings is the same: six sections in one column, the dangerous ones between the
harmless ones. The organisation page holds nine.

The rule from here on: **a page answers one question, a tab is a question.** A panel that answers a
different question moves to the tab that asks it.

## The playbook

| Tab | Route | The question | What it holds |
|---|---|---|---|
| **Overview** | `/playbooks/[id]` | Is it healthy and used? | KPI row, runs chart, where runs stop, the current version in one card, the run command in one line, the last five runs |
| **Steps** | `/playbooks/[id]/steps` | What does it do? | the steps, the explainer, the safety review (its findings are per step), Edit · Fork · Duplicate · Export |
| **Script** | `/playbooks/[id]/script` | What exactly runs? | unchanged: Bash, Dockerfile, cloud-init |
| **Run** | `/playbooks/[id]/run` | How do I run it? | the run command with its options, drift check, signing key; the link's expiry and fetch limit; approval and hold state |
| **Activity** | `/playbooks/[id]/activity` | Who ran it, how did it go? | run history (100) with the runs chart, the machines that fetched it and their timelines, vulnerabilities |
| **Versions** | `/playbooks/[id]/versions` | How did it change? | unchanged, plus each version's fetches as a thin bar |
| **Settings** | `/playbooks/[id]/settings` | How is it configured? | sections with a sub-navigation: General (title, tags) · Access (visibility, network rules, catalog) · Danger zone (move, delete) |

- `/playbooks/[id]/machines` stays as a route and lands on **Activity** - links already shared keep
  working.
- What a role cannot do is still not rendered (`CLAUDE.md`): a viewer sees no Run options that
  write, and Settings shows only the sections the role may use.
- The about panel (runs on, versions, created, fetches, tags) moves into **Overview**; the other
  tabs get the full width.

### Overview, concretely

1. **KPI row** - four stat tiles, values only, no deltas until the backend gives a previous period
   (B1): *Fetches* (all time, `pulls.count`), *Machines* (distinct identities in 90 days, from
   `/machines`), *Runs that finished* (share of `ok` + `clean` among the last 100 reported runs,
   with the count beside it), *Last run* (its status with icon and label, and when).
2. **Runs per day** - stacked columns, last 30 days, one column per day split by status (`ok`,
   `clean`, `drift`, `failed`), from the last 100 runs. Status colours are the fixed status palette
   with a legend and a table view; the empty state says how to turn reporting on and links to Run.
3. **Where runs stop** - ranked horizontal bars, one per step that a `failed` run stopped at, its
   number and module, largest first, one hue. Hidden when nothing failed.
4. **Current version** - version number, targets, steps, published when, the safety verdict as a
   badge, approval state if four-eyes is on; links to Steps and Versions.
5. **Run it** - the one-line command with Copy, and "More options" to Run.
6. **Last runs** - five rows; "All runs" to Activity.

### Charts

Built as plain SVG components in `shared/ui/chart/` - no chart library: three forms (stat tile,
stacked columns, ranked bars) do not justify a dependency, and the marks follow the dataviz rules
exactly: bars at most 24px, 4px rounded data end, 2px surface gap, hairline recessive grid, one
axis, a legend for two or more series and none for one, text in text tokens never in the series
colour, a hover/focus tooltip on every mark, a table view behind a toggle. Colours are tokens in
`tokens.css` (`--chart-*`): the status steps for run outcomes (good, warning, critical) and the
accent for a single series, defined for both themes.

## The organisation page

Today nine sections in one column. It becomes tabs on `/workspaces/[id]` with `?tab=`:
**General** (name, deletion) · **Members** (members, invitations) · **Machines** (machine tokens) ·
**Policy** (policy, four-eyes, waiting approvals, network rules) · **Notifications** · **Activity**.
A role sees only the tabs it can use.

## Account settings

`/settings` becomes sections with a sub-navigation: **Profile** (username) · **Sign-in**
(methods, two-factor) · **Access tokens**.

## The machine page

`/fleet/[id]` gets tabs: **Overview** (system, disks as meters, labels, revoke) · **Packages** ·
**Services**.

## Backend asks (for `../monolith/docs/BACKEND_ISSUES.md`)

| # | Ask | For |
|---|---|---|
| **B1** | `GET /playbooks/{id}/stats?days=30`: per day - fetches, distinct identities, runs by status, median and p95 run seconds; and the same totals for the previous period | a *Fetches per day* chart on Overview, deltas on the KPI tiles, run duration over time |
| **B2** | `GET /playbooks/{id}/runs` accepting `since` and `status`, beyond the 100 kept per version | Activity's run history over a chosen range |
| **B3** | `GET /workspaces/{id}/stats?days=30`: fetches, runs by status, active machines per day, top playbooks | a dashboard on the home page |
| **B4** | per-step outcome counts (`step`, `module`, `failed`, `drift`) across a version's runs | *Where runs stop* from all runs rather than the last 100 |
| **B5** | machine heartbeat history (seen per hour, 7 days) | an availability strip on the machine page |

None of these is required for phase 1: every chart in it is computed from what the API returns
today and labelled with its window ("last 100 runs").

## Phases

1. **The playbook** - Overview, Steps, Run, Activity; Settings sections; the charts and their
   tokens. Machines route kept.
2. **The organisation page** - tabs.
3. **Account settings and the machine page.**

Each phase passes `pnpm lint && pnpm typecheck && pnpm test` and the e2e test, and is looked at in
a browser before it is called done.

## As built

- **Edit moved to the header.** The playbook header carries Edit beside the title on every tab, for
  a role that may edit; Steps keeps Export, Fork and Duplicate. Overview was the landing page and
  offered no way to edit, which the e2e test caught.
- **Activity has no chart.** Charts live on Overview only; Activity is the two lists (runs,
  machines), so the same picture is not drawn twice.
- **Run copy lives under `playbooks.delivery`.** `playbook-copy.test.ts` (`DELIVERY_SPEC.md` §7)
  confines words about running to the delivery namespaces; the Overview copy is
  `playbooks.delivery.dashboard` and the Run tab's name is `playbooks.delivery.tab`.
- **Runs per day is an emphasis chart, not a status stack.** The validator failed every status
  palette for adjacent segments under colour-vision deficiency (green against amber and against
  red), so the chart shows two series: finished (`ok` + `clean`) in a neutral grey and failed or
  drift in the critical red - `--chart-neutral` / `--chart-critical`, CVD Delta E above 10 in both
  themes. The per-status split is in the tooltip and the table view.
- **Charts are interactive through real buttons.** The SVG is decorative; a transparent button over
  each column carries its accessible name and opens the tooltip on hover and on keyboard focus.
- **The organisation page** gives roles below admin one tab, Members; an admin gets all six.
- **Settings sections share `shared/ui/section-nav.tsx`** (`SectionLayout`, `SectionGroup`) on the
  playbook and the account pages.
- **The machine page** draws each disk as a meter (accent, attention past 75%, critical past 90%)
  with a native `<meter>` for assistive technology.

## The Run tab, round two

The first cut moved the run panel to its own tab unchanged, and the tab was still a wall: four
commands, two checkboxes with a paragraph each, a public key printed in full, the link's limit form
always open. Now:

- **One command, one terminal.** What it does is a segmented choice, **Apply / Check for drift**
  (the drift check only when the version's compiler supports it), beside **Pinned / Always latest**
  when the moving link is on. The terminal shows each `&&` part on its own line; Copy copies the
  single line.
- **A private playbook copies the command that works.** The token header is on by default, as a
  chip that can be turned off for a server on the allow list - the old panel led with a command
  that answers 404 and printed the working one below, without Copy.
- **Options are chips in one row** - Report runs back here, Verify the signature, Use an access
  token; their explanations, the drift check's and the progress line's, are one *How these options
  work* disclosure.
- **Before you run it** is a short checklist, only of what applies: Alpine's packages, the
  variables to export, the token to export - each with an inline Copy.
- **The signing key is one line** (key id and Copy), not the key in a block.
- **The link's limits collapse** to a summary line (*Never expires · Unlimited*) with *Set limits*
  opening the form; a hold notice stays visible.

## Round three

1. **New playbook starts with a choice**: template, blank, fork by link, describe it (AI, only when a
   provider is configured). The editor opens after the choice; `?from=` (duplicate) skips it.
2. **The version page** gets the same split: its steps first, the run command collapsed to one line
   with a link to the Run tab, the review and the approval as compact notices.
3. **Cold loads**: measure the production build; reserve space for panels that arrive later.
4. **The sidebar** lists the five most recently updated playbooks and links to all of them.
5. **Activity's machine rows** link to the machine's Fleet page when it is an enrolled machine.
6. **A personal workspace's page** says so instead of "not a member".

As built:

- New playbook shows **How do you want to start?** - Describe it (only with a provider), From a
  template, Blank playbook, Fork a shared playbook. Check and Publish appear once a start is chosen
  (a template or a generated draft counts); *Other ways to start* goes back. A stored draft or
  `?from=` opens the editor directly.
- The version page reads top to bottom: the version and its actions, the approval notice, the
  explainer, the steps, the context, the review; *Show how to run this version* and *Show compiled
  script* collapse the rest.
- **Cold loads were a dev-server artefact.** On the production build the playbook Overview shows
  its content 228 ms after navigation; every API call answered in 6-32 ms. What remains is a short
  waterfall (session, then the playbook, then its runs and machines), not worth a prefetch layer.
- The sidebar shows **Recent playbooks** (five, by last update, plus the open one if older) and
  *All playbooks (N)*.
- Activity's machine rows, expanded, link an enrolled machine (`host:<id>`) to its Fleet page.
- A personal workspace's page explains that organisations hold members, tokens and policies, and
  links to account settings.

## B1 wired

`GET /playbooks/{id}/stats` (`script-sh/monolith#59`, `PLAYBOOK_STATS_SPEC.md`) feeds Overview: the
KPI tiles read the last 30 days with the change against the 30 before (fetches, machines, the
finished share in points); a **Fetches per day** chart (one series, accent) joins **Runs per day**,
which now counts every kept report in the reader's time zone (the browser sends its IANA zone)
instead of bucketing the last 100 in the client - `runsPerDay` and `finishedShare` are gone.
*Where runs stop* and *Last run* still read the run history.

## Jobs (A3.3)

`script-sh/monolith#60` lets a person apply or check a version on enrolled machines. The question
"how do I run it?" now has a second answer, so the **Run** tab and a **version's page** carry **Run it on
your machines** below the command: Apply (admins) and Check for drift (editors) open one dialog,
machines by labels or picked from a list, with the note that a machine following the latest link goes
back to it. What happened lives where results live: **Activity** lists the playbook's jobs above the
run reports, and the machine page gets a **Jobs** tab. A row reads outcome, kind, machine or version,
and only the counts that are not zero; details show each step, who sent it, the log (admin) and Cancel
(queued).

## Tests that must exist

- The tab bar marks exactly one tab current on every playbook route, including `/machines` landing
  on Activity.
- *Runs per day* puts each run in its local day and its status, and a day with no runs is a zero,
  not a missing column.
- *Runs that finished* counts `ok` and `clean` as finished and `drift` and `failed` as not.
- *Where runs stop* counts only `failed` runs, by the step they stopped at.
- A viewer's Run tab renders the command and no control that writes.
