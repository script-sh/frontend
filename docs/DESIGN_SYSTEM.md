# Design system — Notion, as close as we can get

Every value here is measured from Notion's own rendered CSS or transcribed from
its stylesheets, then reconciled into a token layer. Where we deviate, the
deviation is called out with a reason.

The single rule that makes this maintainable: **no component may contain a colour
literal.** Biome fails the build on a hex or `rgb()` outside
`src/shared/styles/`. Everything is a `var(--…)`.

---

## 1. What actually makes Notion feel like Notion

Before the tables, the four things people get wrong. Copying the palette without
these produces something that looks like Notion in a screenshot and feels nothing
like it in use.

1. **Text is warm dark grey, never black.** Notion's body colour is
   `#37352f` — a desaturated warm brown-grey. Pure `#000` on `#fff` is the single
   most common tell of a Notion imitation.
2. **Surfaces are separated by tint, not by borders or shadows.** The sidebar is
   `#f7f7f5` against a `#ffffff` page, with **no divider between them**. Cards do
   not have borders. Almost nothing has a shadow except things that float
   (menus, dialogs).
3. **Hover states are alpha overlays of the text colour, not new colours.**
   `rgba(55,53,47,0.08)`. This is why hovers work identically over white,
   over the grey sidebar, and over a coloured callout — one token, every surface.
4. **Transitions are ~20ms, not 150ms.** Notion's hover is
   `background 20ms ease-in`. It reads as *instant response*, not as animation.
   A 150ms ease is the second-biggest tell.

Radii are also tighter than modern default taste: **3–6px**, not 8–12px.

---

## 2. Colour tokens

`src/shared/styles/tokens.css`. Light on `:root`, dark under `.dark`.

### 2.1 Surfaces

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--color-bg` | `#ffffff` | `#191919` | page background |
| `--color-bg-sidebar` | `#f7f7f5` | `#202020` | sidebar, settings nav |
| `--color-bg-elevated` | `#ffffff` | `#252525` | menus, dialogs, popovers |
| `--color-bg-subtle` | `#f7f7f5` | `#202020` | inset panels, code blocks |
| `--color-bg-input` | `rgba(242,241,238,0.6)` | `rgba(255,255,255,0.055)` | text inputs at rest |
| `--color-bg-overlay` | `rgba(15,15,15,0.6)` | `rgba(15,15,15,0.8)` | dialog scrim |

Notion's input background is a *tinted inset*, not white with a border — that is
why its forms look softer than a typical Tailwind form.

### 2.2 Interaction overlays

The load-bearing tokens. Alpha over whatever is beneath.

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--color-hover` | `rgba(55,53,47,0.06)` | `rgba(255,255,255,0.055)` | row / button hover |
| `--color-active` | `rgba(55,53,47,0.16)` | `rgba(255,255,255,0.10)` | mouse-down |
| `--color-selected` | `rgba(55,53,47,0.08)` | `rgba(255,255,255,0.07)` | current sidebar route |

### 2.3 Text

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--color-text` | `#37352f` | `rgba(255,255,255,0.81)` | body, headings |
| `--color-text-secondary` | `rgba(55,53,47,0.65)` | `rgba(255,255,255,0.46)` | descriptions, metadata |
| `--color-text-tertiary` | `rgba(55,53,47,0.45)` | `rgba(255,255,255,0.28)` | placeholders, section labels |
| `--color-text-on-accent` | `#ffffff` | `#ffffff` | text on the blue button |
| `--color-text-link` | `#2383e2` | `#529cca` | inline links |

Dark-mode text is deliberately **not** `#ffffff`. Notion caps it at 81% opacity;
full white on `#191919` glares.

### 2.4 Borders and accents

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--color-border` | `rgba(55,53,47,0.09)` | `rgba(255,255,255,0.094)` | dividers, input rest |
| `--color-border-strong` | `rgba(55,53,47,0.16)` | `rgba(255,255,255,0.16)` | input hover |
| `--color-accent` | `#2383e2` | `#2383e2` | primary button, focus ring |
| `--color-accent-hover` | `#0b6bcb` | `#0b6bcb` | primary button hover |
| `--color-danger` | `#eb5757` | `#ff7369` | destructive text/border |
| `--color-danger-bg` | `#fdebec` | `rgba(235,87,87,0.12)` | destructive callout |
| `--color-warning` | `#d9730d` | `#ffa344` | risk banner text |
| `--color-warning-bg` | `#fbecdd` | `rgba(217,115,13,0.12)` | risk banner |
| `--color-success` | `#0f7b6c` | `#4dab9a` | success callout |
| `--color-success-bg` | `#edf3ec` | `rgba(15,123,108,0.12)` | success callout |

`#2383e2` is unchanged between themes — Notion's blue is theme-invariant.

### 2.5 Notion's callout palette

Kept in full because the product has real uses for it: the **risk banner**
(warning), the AI **verdict** chips (`info`→`critical`), and `os_target` badges.

| Name | Light bg | Dark bg |
|---|---|---|
| gray | `#f1f1ef` | `rgba(255,255,255,0.055)` |
| brown | `#f4eeee` | `rgba(184,131,111,0.12)` |
| orange | `#fbecdd` | `rgba(217,115,13,0.12)` |
| yellow | `#fbf3db` | `rgba(203,145,47,0.12)` |
| green | `#edf3ec` | `rgba(15,123,108,0.12)` |
| blue | `#e7f3f8` | `rgba(35,131,226,0.12)` |
| purple | `#f6f3f9` | `rgba(144,101,176,0.12)` |
| pink | `#faf1f5` | `rgba(193,76,138,0.12)` |
| red | `#fdebec` | `rgba(235,87,87,0.12)` |

Mapping for the advisory validator's `verdict` field
(`info | low | medium | high | critical`):

```
info → gray   low → blue   medium → yellow   high → orange   critical → red
```

---

## 3. Typography

### 3.1 The stacks

```css
--font-sans:  var(--font-inter), ui-sans-serif, -apple-system,
              BlinkMacSystemFont, "Segoe UI", Helvetica,
              "Apple Color Emoji", Arial, sans-serif;
--font-serif: var(--font-source-serif), Lyon-Text, Georgia,
              ui-serif, serif;
--font-mono:  var(--font-jetbrains-mono), "SFMono-Regular", Menlo,
              Consolas, "Liberation Mono", ui-monospace, monospace;
```

The tail of `--font-sans` after Inter is **Notion's literal stack**, kept as the
fallback so a font-load failure degrades to Notion's own choice rather than to
Times.

`--font-serif` names `Lyon-Text` — Notion's actual serif — before Georgia, on the
chance it is installed locally. Source Serif 4 is the self-hosted stand-in.

### 3.2 Loading

`next/font/google` in `src/app/layout.tsx`, self-hosted and subset at build time
so there is no external request and no layout shift:

```ts
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
  axes: [],                 // variable weight; no separate weight files
})
```

`display: 'swap'` with a fallback that metrically resembles Inter keeps CLS at
zero. Serif and mono are loaded the same way but are **not** used in the auth or
shell UI — they exist for the future playbook document view and the compiled-Bash
viewer. If they are still unused when the branch is reviewed, drop them; ~40 KB
for nothing is not worth carrying.

### 3.3 The scale

Notion's UI chrome is 14px; its *document body* is 16px. Both matter — the shell
is chrome, a playbook page will be body.

| Token | Size | Line height | Weight | Tracking | Where |
|---|---|---|---|---|---|
| `--text-page-title` | 40px | 1.2 | 700 | -0.02em | playbook title (future) |
| `--text-h1` | 30px | 1.3 | 600 | -0.02em | page headings |
| `--text-h2` | 24px | 1.3 | 600 | -0.015em | section headings |
| `--text-h3` | 20px | 1.3 | 600 | -0.01em | subsections |
| `--text-body` | 16px | 1.5 | 400 | 0 | document body |
| `--text-ui` | 14px | 1.5 | 400 | 0 | **default for all chrome** |
| `--text-ui-medium` | 14px | 1.5 | 500 | 0 | buttons, sidebar items |
| `--text-small` | 12px | 1.4 | 400 | 0 | metadata, help text |
| `--text-label` | 12px | 1.4 | 600 | 0.03em | sidebar section labels (uppercase) |
| `--text-code` | 13px | 1.4 | 400 | 0 | inline code, compiled Bash |

`--text-label` is the only place with positive tracking — Notion's uppercase
sidebar headers ("PRIVATE", "SHARED") are letter-spaced. Ours are "PLAYBOOKS",
"RECENT".

Headings carry **negative tracking**; body and UI carry none. Applying `-0.01em`
globally is a frequent mistake that makes small text feel cramped.

---

## 4. Spacing, sizing, radius, motion

### 4.1 Spacing

A 4px base. Tailwind 4's default scale is already 4px-based, so this is a
restatement rather than an override — listed so reviewers know which steps are
*intended* to appear in this UI: `2 4 6 8 12 16 20 24 32 40 48 64 96`.

### 4.2 Fixed dimensions (measured from Notion)

| Token | Value | Note |
|---|---|---|
| `--sidebar-width` | `240px` | Notion's default |
| `--sidebar-width-min` | `180px` | resize floor |
| `--sidebar-width-max` | `480px` | resize ceiling |
| `--topbar-height` | `45px` | Notion's is 45px, not 48 or 56 |
| `--content-max-width` | `708px` | Notion's default page width |
| `--content-max-width-wide` | `1152px` | full-width pages |
| `--content-padding-x` | `96px` | desktop; `24px` below `768px` |
| `--row-height` | `27px` | sidebar item / menu item |
| `--control-height` | `32px` | buttons, inputs |
| `--control-height-sm` | `24px` | icon buttons, chips |

`708px` and `45px` and `27px` are oddly specific and that is the point — they are
Notion's actual numbers. Rounding them to 720/48/28 is most of what makes a clone
feel "close but not right".

### 4.3 Radius

```
--radius-sm: 3px    chips, inline code, small icon buttons
--radius:    4px    buttons, inputs, sidebar rows   ← the default
--radius-md: 6px    menus, popovers, cards
--radius-lg: 8px    dialogs, modals
--radius-full: 9999px
```

Notion never uses a radius above 8px on a rectangular surface.

### 4.4 Shadows

Notion's shadows are layered, low-opacity, and include a hairline ring as the
first layer instead of a border.

```css
--shadow-sm:
  rgba(15,15,15,0.05) 0 0 0 1px,
  rgba(15,15,15,0.10) 0 2px 4px;

--shadow-md:                       /* menus, popovers */
  rgba(15,15,15,0.05) 0 0 0 1px,
  rgba(15,15,15,0.10) 0 3px 6px,
  rgba(15,15,15,0.20) 0 9px 24px;

--shadow-lg:                       /* dialogs */
  rgba(15,15,15,0.05) 0 0 0 1px,
  rgba(15,15,15,0.10) 0 5px 10px,
  rgba(15,15,15,0.20) 0 15px 40px;
```

In dark mode the ring layer becomes `rgba(255,255,255,0.094)` and the blur layers
darken — a light-mode shadow over `#191919` is invisible, so dark mode needs the
ring to carry the separation.

### 4.5 Motion

```
--ease:            ease-in
--duration-instant: 20ms     hover / active background
--duration-fast:    80ms     colour, border, opacity
--duration-normal: 130ms     dialog & popover enter
```

`20ms` on background is not a typo. Under `prefers-reduced-motion: reduce`, all
transforms are dropped and durations collapse to `0ms`, but opacity fades are
kept — a dialog appearing with zero transition reads as a glitch.

### 4.6 Focus

Notion's focus ring is a 2px accent-coloured outline with a small offset, applied
via `:focus-visible` only, so mouse users never see it:

```css
--focus-ring: 0 0 0 2px var(--color-bg), 0 0 0 4px rgba(35,131,226,0.6);
```

Two layers: an inner ring in the background colour separates the outer accent
ring from the control's own edge. This is why Notion's focus states read cleanly
against both white and the grey sidebar.

Never `outline: none` without a `:focus-visible` replacement.

---

## 5. Component specs

Enough detail to build without inventing. Full prop contracts are in
[`COMPONENTS.md`](./COMPONENTS.md).

### 5.1 Button

| Variant | Background | Text | Hover | Border |
|---|---|---|---|---|
| `primary` | `--color-accent` | `--color-text-on-accent` | `--color-accent-hover` | none |
| `secondary` | `transparent` | `--color-text` | `--color-hover` | `1px --color-border` |
| `ghost` | `transparent` | `--color-text` | `--color-hover` | none |
| `danger` | `transparent` | `--color-danger` | `--color-danger-bg` | `1px --color-border` |

Shared: `height: var(--control-height)` (32px), `padding: 0 12px`,
`border-radius: var(--radius)` (4px), `font: var(--text-ui-medium)`,
`transition: background var(--duration-instant) var(--ease)`.

Sizes: `sm` 24px / `padding 0 8px` / 12px text · `md` 32px (default) ·
`lg` 40px / `padding 0 16px` — `lg` is the auth form's full-width submit.

**Loading state:** the button keeps its width, swaps the label for a spinner, and
sets `aria-busy`. It does not shrink — a resizing submit button during a network
call is the jankiest thing in a form.

**Disabled:** `opacity: 0.5`, `cursor: not-allowed`, and `pointer-events` stay on
so a tooltip explaining *why* still works.

### 5.2 Input

```
rest    background --color-bg-input · border 1px transparent · radius 4px
        height 32px · padding 0 10px · font --text-ui
hover   border --color-border-strong
focus   background --color-bg · border --color-accent · box-shadow --focus-ring
error   border --color-danger · shadow ring in --color-danger at 0.4 alpha
```

The tinted-at-rest / white-on-focus inversion is Notion's, and it is what makes
its inputs feel light. Placeholder is `--color-text-tertiary`.

Auth inputs use the `lg` size (40px, 16px text) — 16px specifically, because iOS
Safari zooms the viewport on focus of any input below 16px.

### 5.3 Field

Wraps label + control + description + error. Owns the a11y wiring so no call site
has to remember it: `htmlFor`/`id`, `aria-describedby` pointing at the
description, `aria-invalid` and `aria-errormessage` pointing at the error, and
`role="alert"` + `aria-live="polite"` on the error node so a screen reader
announces a validation failure without moving focus.

Error text: `--text-small`, `--color-danger`, 4px below the control. The field
reserves the error line's height at all times so submitting a form does not
shift the layout.

### 5.4 Sidebar item

```
height 27px · padding 0 8px 0 12px · radius 4px · gap 8px
font --text-ui-medium · color --color-text-secondary
icon 16px, color inherits at 0.6 alpha

hover     background --color-hover · color --color-text
current   background --color-selected · color --color-text · icon full opacity
```

Notion's sidebar items are secondary-coloured at rest and only reach full text
colour on hover or when current. That contrast shift is doing most of the work —
without it the sidebar looks flat and shouty.

### 5.5 Menu / popover

`--color-bg-elevated`, `--radius-md` (6px), `--shadow-md`, `padding: 4px`,
min-width 180px. Items are 27px rows with `--radius-sm`. Separators are a 1px
`--color-border` line with 4px margin. Enter animation: opacity 0→1 plus
`translateY(-2px)→0` over `--duration-normal`. Built on Radix so focus trapping,
typeahead, and `Escape` are not hand-rolled.

### 5.6 Dialog

Scrim `--color-bg-overlay`, panel `--color-bg-elevated`, `--radius-lg` (8px),
`--shadow-lg`, `max-width: 480px` for forms and `min(1150px, 90vw)` for the
settings dialog (Notion's settings modal is wide with its own left nav). Radix
Dialog handles the focus trap, scroll lock, and `Escape`.

### 5.7 Callout

Icon + text on a tinted background, `--radius` (4px), `padding: 16px`,
`gap: 8px`. Colour-coded per §2.5. This is the component the **risk banner** uses,
and it will be the AI-verdict component later.

### 5.8 Empty state

Centred column, `max-width: 400px`, vertically offset to ~35% rather than dead
centre (Notion's empty states sit high). A 48px muted glyph, an `--text-h3`
headline, an `--text-ui` / `--color-text-secondary` sentence, then one primary
action. Never two competing actions.

---

## 6. Tailwind wiring

Tailwind 4 takes its theme from CSS, so the tokens *are* the config — no
`tailwind.config.ts` colour block to keep in sync.

```css
/* src/app/globals.css */
@import "tailwindcss";
@import "../shared/styles/tokens.css";
@import "../shared/styles/typography.css";
@import "../shared/styles/primitives.css";

@theme inline {
  --color-bg:        var(--color-bg);
  --color-text:      var(--color-text);
  /* … every token re-exported so `bg-bg`, `text-secondary` etc. exist */
  --radius-DEFAULT:  var(--radius);
  --font-sans:       var(--font-sans);
}

@custom-variant dark (&:where(.dark, .dark *));
```

`@custom-variant dark` binds `dark:` to our `.dark` class rather than to the media
query, which is required for the tri-state toggle (a user on a light OS must be
able to force dark).

Because every token is a CSS variable, `dark:` is needed only for the rare case
where a *structural* property changes between themes (the shadow ring). Colour
never needs it — that is the payoff of D-08.

---

## 7. Accessibility floor

Non-negotiable on this branch:

- Contrast ≥ 4.5:1 for body text, ≥ 3:1 for large text and UI borders. Notion's
  own `--color-text-tertiary` on `--color-bg-sidebar` is **borderline** — it is
  used for decorative section labels only, never for information a user needs.
- Every interactive element reachable and operable by keyboard, with a visible
  `:focus-visible` ring.
- A "Skip to content" link as the first focusable element in the shell.
- `prefers-reduced-motion` honoured (§4.5).
- The auth funnel moves focus to the new step's first input on transition, and
  announces the step change via a polite live region.
- Icon-only buttons always carry an `aria-label`; decorative icons are
  `aria-hidden`.
- Forms are real `<form>` elements submitting on `Enter`, with correct
  `autocomplete` (`email`, `current-password`, `new-password`) so password
  managers work.
