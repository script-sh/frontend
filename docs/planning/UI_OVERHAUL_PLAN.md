# UI/UX overhaul - boards, less text, clear navigation

Asked 2026-11-28. Builds on `UX_REVIEW.md` (findings, merged as frontend #72 and #73) and `APP_VISUAL_PLAN.md`
(the look: panels, data rows, pills). This plan adds the **structure**: customizable boards of widgets,
collapsible detail, visual data instead of paragraphs, and a navigation model that scales as features are added.
Desktop only (memory: no mobile yet). Each phase is one PR in `frontend`, live-checked in both themes and both
languages, screenshots in `.plans/shots/overhaul-uN/`.

## The ask, as requirements

| # | Requirement | Answer in this plan |
|---|---|---|
| Q1 | Few words on screen | one line per card at most; mechanics move into a `?` hint (`HelpTip`); numbers, tags and charts replace sentences |
| Q2 | Clear navigation | grouped sidebar that folds to an icon rail, one page-header pattern, a command palette (Ctrl/Cmd+K) |
| Q3 | Collapse / expand details | every widget folds from its header and remembers it; `Disclosure` for secondary detail inside widgets |
| Q4 | Diagrams, charts, analytics, numbers, tags | a small visual kit: stat tiles, sparkline, donut, meter, composition bar, the delivery pipeline diagram, status pills, tags |
| Q5 | Logical blocks and tabs | each page = header + tabs; a tab is either a **board** (overview of widgets) or a focused view (form, table) |
| Q6 | Obvious copy/paste and where analytics live | one `CopyField` look for every value to copy (exists, #69); an **Analytics** widget family; the run command is always one widget with one copy button |
| Q7 | Drag-and-drop, hover | boards: drag to reorder, drag the edge to resize, hover reveals widget actions; icon buttons get tooltips |
| Q8 | Kanban-like grid, choose blocks, resize | the **Board** engine (below) |
| Q9 | Cheap to extend | adding a widget = one registry entry; adding a board = one registry file; saved layouts reconcile themselves |

## Architecture

### Board engine - `shared/ui/board/` (domain-free)

- **Grid:** 12 columns, CSS grid, `grid-auto-flow: row dense`, on fixed 48 px rows (a block header). A widget has a
  **span** (3, 4, 6, 8, 12 columns) and a **height in rows** (3-14); content that does not fit scrolls inside. Blocks in
  one row always share their edges (asked 2026-11-28: content-sized heights left ragged rows), and a folded block is one row.
- **Modes:** *view* (default) - header with icon, title, count, collapse chevron, actions on hover; *customize*
  (a toggle in the page header) - drag handle, resize handles on the right edge (span) and the bottom edge (rows), hide, **Add widget** drawer (hidden and available widgets with icon and one line), **Reset**.
- **Drag:** `@dnd-kit/sortable` (already a dependency) with keyboard sensors; resize by pointer, and Shift+arrows on
  the handle for the keyboard.
- **Model (pure, tested):** `BoardLayout = {version, items: [{id, span, height, collapsed, hidden}]}` in order.
  `reconcile(saved, definitions)` keeps the saved order, drops unknown ids, appends widgets new to the registry at
  their default place, clamps spans to each widget's `minSpan`, and falls back to the default on corrupt data.
  `move`, `resize`, `setHeight`, `toggleCollapsed`, `toggleHidden`, `reset`.
- **Persistence:** `LayoutStore` interface; first implementation `localStorage` `sh:board:<boardId>:<userId>`,
  wrapped in try/catch. A server-side store (per user, later a workspace default set by an admin) replaces it
  without touching any widget.
- **Widget definition:** `{id, icon, title, hint?, defaultSpan, minSpan, defaultHeight, available(ctx), render(ctx)}`.
  `available` hides a widget the role or data does not allow (it is not offered in Add widget either).

### Where boards live (FSD rules hold)

`shared/ui/board` knows nothing of playbooks. A board whose widgets come from one feature (and what it already imports) lives in that feature - the playbook board is `features/playbooks/ui/overview-board.tsx`; a board mixing features is a widget:
`widgets/playbook-board`, later `widgets/machine-board`, `widgets/home-board`. Features export the panels; the
registry wraps them. Features never import widgets; widgets never import widgets (pages pass them in).

### Visual kit - `shared/ui`

`Tooltip`, `HelpTip` (the `?` popover), `Disclosure`, `StatusPill`, `Tag`, `Sparkline`, `Donut`, `Meter`,
`CompositionBar` (share of each step module, module colours), `PipelineDiagram` (proposed -> checked -> approved ->
signed -> applied -> reported, current stage lit), `EmptyState` (icon, one line, one action), `PageHeader`
(breadcrumb, title, pills, primary action, the rest in an overflow menu), `OverflowMenu` (on the existing Radix menu).
Popover and tooltip on `@radix-ui/react-popover` and `@radix-ui/react-tooltip` (same family as the dialogs we use).

### Navigation

- Sidebar groups: **Build** (Assistant, Playbooks, Explore), **Operate** (Fleet, Requests with its badge), then
  Settings; workspace switcher on top. Folds to a 56 px icon rail with tooltips, remembered.
- Command palette (Ctrl/Cmd+K): pages, the workspace's playbooks and machines, actions (New playbook, Customize this
  board). Commands come from a registry, so a new page adds one line.
- Page header everywhere: breadcrumb, title, status, one primary action, the rest under `...`.

## Boards per page (defaults; the user rearranges)

**Playbook - Overview tab (pilot).** Tabs become **Overview · Run · Versions · Activity · Settings**; Overview is the
board, opening with the steps large on the left so the read-first decision holds.

| Widget | Default | What it shows |
|---|---|---|
| Steps | 8 cols | the step list (existing `ReadOnlyStep`), composition bar in the header, explain toggle |
| Run | 4 | the run command with copy, drift/sudo toggles, link to Run tab |
| Facts | 4 | version, targets as OS tags, visibility, tags, author, updated, ids with copy |
| Safety review | 4 | verdict pill, risk meter, findings count, expand for detail |
| Usage | 6 | stat tiles: fetches, machines, finished share, last run, each with a sparkline |
| Runs per day | 6 | column chart (existing) |
| Machines | 6 | machines using it, status dots, link to Fleet filtered |
| Versions | 6 | the last five versions as a timeline, compare link |
| Steps by module | 4, hidden | donut of modules |
| Where it stops | 6, hidden | the existing stops bar list |

**Machine page (U5):** status, facts, disks as meters, services, packages, playbooks, jobs, a terminal of the last log.
**Home / assistant (later):** the chat stays primary; a side board of pending requests, fleet health, recent runs.
Settings and the workspace page are forms, not boards: section nav on the left, collapsible cards, `?` hints.

## Phases

| Phase | PR | Content |
|---|---|---|
| U1+U2+U4 | `feature/boards` | visual kit needed by the pilot, the board engine with tests, the playbook Overview board, i18n en/ru |
| U3 | `feature/nav-shell` | grouped sidebar + icon rail, `PageHeader` on every page, command palette |
| U5 | `feature/machine-board` | machine page as a board, fleet list with a health strip (donut, OS mix), label tags |
| U6 | `feature/requests-visual` | pipeline diagram on requests and versions, inbox with status tabs and counts, compare polish |
| U7 | `feature/settings-structure` | workspace and account settings: section nav, collapsible cards, `HelpTip` replaces paragraphs |
| U8 | `feature/assistant-dock` | assistant docks as a side panel (review #10), onboarding trimmed, motion pass |

## Rules

- Copy: one line per widget, at most 12 words; mechanics go into `HelpTip`; no paragraph above a form.
- Every icon button has a tooltip and an `aria-label`. Drag and resize work from the keyboard.
- Colour carries state only. Mono for machine values. Tokens only (`lint:tokens`).
- No comments in code (memory). Tests only where a function can be silently wrong: `reconcile` and the layout
  operations, not rendering.
- Existing spotlight keys (`data-spotlight`) stay on the widgets that carry them, so the assistant can still point.
