# Admin design direction

Calm, rounded, panel-based dashboard. Quiet, flat and roomy, but compact in its controls: a business
tool, not a marketing page. Depth comes from borders and surface steps, not shadows. Everything is
built from the kit: `src/components/admin-ui.tsx`, `admin-overlay.tsx`, `admin-users-kit.tsx` and
`admin-icons.ts`. If a pattern repeats on two pages, it belongs in the kit.

**Restyling is presentation only.** Never change data, permissions, actions, routes, search params,
validation, or wording that carries meaning.

## Colour roles

Defined in `src/styles.css` under `:root:has(.admin-shell)`, so the public site is untouched.

| Role | Class | Used for |
| --- | --- | --- |
| page | `bg-page` | App background; the sidebar sits directly on it |
| panel | `bg-background` / `bg-card` | Content panel, cards, inputs, modals, menus |
| subtle | `bg-subtle` | Hover fills, notes, segmented track, skeletons, icon tiles |
| selected | `bg-selected` | Active sidebar row |
| line | `border` (default colour) | Every border and divider, always 1px |
| text / soft / muted | `text-foreground` / `text-soft` / `text-muted-foreground` | Main / idle nav / secondary |
| primary / strong / tint | `bg-primary` / `bg-primary-strong` / `bg-tint` | Actions / hover / pale wash |
| status | `success`, `warning`, `destructive`, `info` | Status only; each means the same everywhere |

`primary` is the brand red deepened so it passes AA with white text and as text on white.

## Type

Poppins (`font-display`) for page titles, headings, big numbers and the brand name; all `h1`–`h3`
default to it. Inter for everything else. Body 14/20.

| Class | Size | Where |
| --- | --- | --- |
| `type-stat` | 28px | KPI numbers |
| `type-page` | 22px | Page title |
| `type-heading` | 18px | Pane and drawer titles |
| `type-title` | 15px 600 | Card, form-section and empty-state titles |
| `type-subtitle` | 14px 600 | Modal titles, sections inside drawers |
| `text-sm` | 14px | Body |
| `text-[13px]` | 13px | Hints, small buttons, previews, chips |
| `text-xs` | 12px | Timestamps, field hints, badges, table heads |

Weights: 400 body; 500 nav, labels, buttons, item names; 600 section titles. **Never `font-bold`.**
No text over 28px. No uppercase labels or wide letter spacing. Sentence case everywhere.
`tabular-nums` on every number, time, count and price. Remove ad-hoc `tracking-[…]`.

## Shape, spacing, elevation

- `rounded-full`: buttons, filter chips, range switch, progress bars, switches.
- `rounded-2xl` (16px): cards, grouped lists, modals, drop zones.
- `rounded-xl` (12px): menus, popups, choice cards, small inner boxes.
- `rounded-lg` (8px): inputs, nav rows, list rows, notes, icon tiles.
- `rounded-md` (6px): badges and tags. Nothing larger than 16px (`rounded-3xl` is not used).
- 4px grid. Card header `min-h-12 px-4 py-2` with a bottom line; body and rows `px-4 py-3`.
- Between page blocks `20px` (`mt-5`, `space-y-5`, `gap-5`). KPI grid `gap-3`. Form fields `gap-3`/`gap-4`.
- Cards have **no shadow**. Selected segment and toasts `shadow-sm`; menus `shadow-lg`; modals and
  drawers `shadow-xl`. No `shadow-soft`, no gradients on surfaces.
- Lists inside cards use full-width dividers (`divide-y`), not separate boxes.

## Shell (`src/routes/admin.tsx`)

`100dvh`; the page never scrolls, the panel does. Sidebar 232px with no fill and no border, content in
a `panel` inset 8px from top, right and bottom. Below 1024px the panel goes edge to edge and the
sidebar becomes a left drawer. Page content is padded 16px (24px from 640px), max 1152px, centred.
Don't add another max-width wrapper or outer page padding. `sticky` inside a page is relative to the
panel: use `top-4` and `bottom-0`.

## Pages

- **Header:** always `PageHeader` (`title`, `sub`, `eyebrow` for a `BackLink`, `meta`, `action`,
  `leading`). It draws its own band with a line across the panel. One `h1` per page.
- **Overview grid:** a 4-column KPI row (2 on phones), then 3 columns: main work takes 2, upkeep 1.
- **Settings and forms:** `FormRows` / `FormRow` (200px title column, dividers). Don't wrap each form
  section in a card.
- **Cards:** `Panel` (header band plus body; `flush` for tables and lists). `PageSection` is a heading
  above a box.
- **Lists:** rows split by dividers: name (500) + chips + time pushed right (12px muted), second line
  muted and truncated; the whole row hovers `bg-subtle`. `rowLinkCls` for link rows.
- **KPI:** `KpiCard` in `KpiGrid`, or `StatStrip` + `StatCell`.

## Buttons

`buttonCls(variant, size)` from `admin-ui`, or `primaryButton` / `secondaryButton` / `ghostButton` /
`destructiveButton` / `dangerButton` from `admin-overlay`, or `ActionButton`.

- Sizes: default 36px, `sm` 32px, `icon` 36px, `submit` 44px full width (bottom of an add drawer).
  Don't override heights or padding (no `h-11`, `h-12`).
- **One primary button per screen area.** Everything else is outline or ghost. Row actions are never
  primary (`pillSoft`, not `pillInk`).
- `destructive` is outline with danger text. Solid `dangerButton` only confirms in a confirmation.
- While saving, change the label ("Saving", "Uploading"); no spinners. Buttons are verbs.

## Forms

- Field: label (14px 500) → control → hint (12px muted), 6px apart. `Field` does this.
- `inputCls`, `textareaCls`, `selectCls`, `fieldSelectCls`: 36px, 8px radius, primary focus ring.
  No grey filled fields. Placeholders are real examples ("+260 97 000 0000").
- `SearchInput` for every search box.
- Choices: `OptionCards` (cards with a radio) or `OptionPills`. Views: `SegmentedControl`
  (`variant="range"` for a time period in a page header).
- Setting rows with switches: one `rounded-2xl border divide-y` box; rows `px-4 py-3.5`, title (500) and
  13px muted explanation left, `Switch` right.
- Drop zone: dashed border, `rounded-2xl`, `px-6 py-8`, 48px round `bg-tint text-primary` icon, title
  (500), 13px muted limits; hover and drag-over `border-primary bg-tint`.
- Validation: 13px `text-destructive` under the form or beside save, saying how to fix it.
- Note box: `noteCls` or `Notice`.
- Save bar: hidden until something changes; `sticky bottom-0`, top line, `bg-background`, fades in.
  Left "Unsaved changes" / "Saving" / "Saved" (13px muted); right ghost Discard, primary Save.

## Overlays (`admin-overlay.tsx`)

- `ResponsiveModal`: 568px, centred title, close top-left, scrolling body, footer right-aligned
  (outline Cancel, then primary); bottom sheet under 768px. Doesn't close on outside click unless
  `dismissable`. `size="lg"` only for two-column content.
- Confirmation: title is a question ("Delete Starter plan?"), one sentence on the consequence,
  Cancel + a verb.
- `DetailDrawer`: from the right, close top-right, `width` 320 / 520 / 560. Footer buttons right-aligned.
  It already has side padding: don't add more.
- Inside a drawer, sections are split by lines with a `type-subtitle` heading; details are
  `DefinitionList` + `Row` (88px label column, 13px). Hide empty values.

## Chips, badges, tables

- `PillTabs`: filter chips, selected solid dark. `Tabs`: underline tabs.
- `StatusPill`: 6px radius badge; `dot` pulses for something happening now. Tags: `tagCls`.
- Tables: in a card, no vertical lines, no zebra, no grey head band. `TableCard`, `THead`, `Th`, `Tr`,
  `Td` (cells 8px, 16px at the card edge). First column: 32px `bg-subtle rounded-lg` icon tile or avatar,
  title (500), 12px muted subtitle. Row actions behind a "⋯" `iconPill`.

## States

- `EmptyState`: 48px round icon, title, one line, small buttons. Say why it's empty: not started, no
  results, or all done (`tone="success"`). Empty data hides a whole section, heading included; a page's
  main list gets an empty state.
- Loading: pulsing `bg-subtle` skeletons shaped like the content. No spinners, and never an empty state
  while loading.
- Error: warning icon, "Could not load this", the message, small outline "Try again".

## Icons

Phosphor only, through `src/components/admin-icons.ts` (add new ones there; never import
`lucide-react` or Phosphor directly in a page). Duotone by default, set in the shell; small control
glyphs are pinned to regular. Sizes: 20px nav and action tiles, 16px buttons, inputs and menus, 14px
disclosure chevrons, 12px inside badges and tags, 24px empty states and drop zones. `strokeWidth` does
nothing on Phosphor: use `weight="bold"`.

## Motion

150ms hover, press, colour; 200ms fades; 260ms sidebar group; 300ms drawers and progress fill. Exits
are shorter than enters. Press scale 0.97 for buttons and chips, 0.98 for rows and cards. Reduced
motion keeps fades and drops movement. Keyboard focus is a 2px primary outline (`focusRing`, or
`focusInset` on full-width rows). No chart animation.
