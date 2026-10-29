# Spec: `visual-redesign` — script.sh gets its own face

Spec version: **1** · Date: 2026-10-29 · Branch: `feature/visual-redesign`

## 1. The brief

The customer, 2026-10-29: the interface is too plain, it must be user-friendly with UX/UI of the
highest level, **stop copying GitHub**, make it very beautiful.

This **overturns** two settled decisions in `docs/UI/DECISIONS.md`: **R2** (real GitHub Primer
values) and the visual half of **R7** (GitHub-style sidebar on `/` only). The information
architecture — the seven routes, the read-first playbook page, the tabs — is kept: it works, the
tests are pinned to it, and the brief is about the face, not the floor plan.

## 2. What was wrong, measured on screenshots of every route in both themes

| # | Defect | Kind |
|---|---|---|
| A1 | `globals.css` redefines spacing keys 4/8/12/16/24/32/40/48 as pixels while the code uses the default scale everywhere else, so `px-4` is 4px next to `px-3` at 12px. Text is pressed against panel edges app-wide | systemic bug |
| A2 | The sign-in screen renders "Google · GitHub — coming soon": a control that cannot work, which `CLAUDE.md` rule 3 forbids | rule violation |
| A3 | The home sidebar repeats the main list word for word | UX |
| A4 | A playbook row shows a blue title and one grey line: no OS, no visibility, no "can it run", no way to copy the command | UX |
| A5 | The editor is a column of heavy forms with Publish in a corner, far from the work | UX |
| A6 | Versions is one row in an empty page | UX |
| A7 | Green primary buttons, blue links, flat grey panels, system font: GitHub without its craft, and no identity of its own | visual |

## 3. Direction

**Precise, quiet, a little luminous.** A developer tool in the line of Linear, Vercel and Raycast,
with its own signature: a **violet-to-teal** brand gradient used sparingly — the mark, the hero
glow, focus — on calm zinc neutrals.

| Decision | Choice | Reason |
|---|---|---|
| Type | **Geist** and **Geist Mono** via `next/font` | A product about commands deserves a monospace that is a pleasure to read; Geist pairs a neutral sans with a mono drawn alongside it |
| Primary action | **Inverted neutral** — near-white on dark, near-black on light | Colour is reserved for meaning (status, focus, brand). A coloured primary on every screen is the GitHub look being retired |
| Accent | Violet `#7c6cff` family, teal as the gradient's second stop | Distinct from every tool this is likely to sit beside |
| Surfaces | Canvas → card → inset, separated by **hairline borders** and, in light mode, soft layered shadow | Depth without boxes inside boxes |
| Radius | 8 controls · 12 cards · 16 hero panels | Friendly without being bubbly |
| Motion | 120–180 ms, `cubic-bezier(0.2, 0, 0, 1)`; nothing animates on `prefers-reduced-motion` | Feedback, not decoration |
| Spacing | Tailwind's **default** scale, everywhere | Fixes A1 at the root rather than per screen |
| Default theme | Dark, unchanged (R14 stands) | |

## 4. Structure

- **App shell:** a persistent left sidebar on desktop (brand, *New playbook*, navigation, the
  account card with theme, language and sign-out); a compact top bar on phones. The top bar of
  R7 goes. The home page loses its duplicate list (A3).
- **Auth:** a split screen — the form, and a brand panel with the tagline and a live-looking
  terminal showing what the product does. The *coming soon* block goes (A2).
- **Home:** a page header, then **playbook cards**: OS mark, visibility, version and step count,
  whether it can be served, updated time. An empty state that explains the product in one line
  and offers the first action.
- **Playbook:** a header with title and badges; the run command in a **terminal block**; steps as
  a numbered list with a coloured mark per module.
- **Editor, settings, versions:** the same vocabulary — a sticky action bar for the editor (A5),
  a timeline for versions (A6), sectioned cards for settings.

## 5. Rules that still bind

No comments; no colour literals outside `src/shared/styles/`; no `lucide-react` outside
`shared/ui/icon.tsx`; layer boundaries; no controls that cannot work. Every token is a CSS
variable, so a later change of mind about the accent is one file.

## 6. Checkpoints

1. **Foundation** — fonts, tokens for both themes, the spacing fix, every `shared/ui` primitive.
2. **Shell and auth.**
3. **Home and playbook pages.**
4. **Editor, settings, versions; responsive and both-theme pass.**

Each ends with the full gate (lint, typecheck, tests, build) and the same 44 screenshots as the
audit, compared before and after.

## 7. What the build found

Recorded in `TESTS.md` with the method that found each: the spacing defect (A1, fixed at the
root), a phone-width horizontal scroll on the playbook page, a doubled border from a ring inside
the resting shadow, a `raw_shell` hint that still claimed the script was unchecked, and two
light-theme colours under 4.5:1. The "coming soon" block (A2) and the unused `Logo` component with
its image fetch are gone, which also clears the only two lint warnings the project carried.
