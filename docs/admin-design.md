# Admin design direction

The admin is a calm, modern SaaS dashboard that clearly belongs to the public site: the same DM Sans,
the same tight medium-weight headings, the same neutral greys (#222 text, #6A6A6A secondary, #DDD
borders, #F7F7F7 surfaces), rounded-xl cards and rounded-full chips. Everything is built from
`src/components/admin-ui.tsx`. The reference pages are `admin.index.tsx`, `admin.users.index.tsx` and
`admin.users.$id.tsx`. Copy them.

## Principles

1. **Quiet by default.** Grey canvas, white cards, 1px borders, `shadow-xs` at most. Colour is for meaning.
2. **Ink, not red.** The main buttons are near-black (`ActionButton`), like "I'm a landlord" on the public
   site. The brand red (`primary`) is an accent only: the wordmark, the active nav icon, a highlighted
   chart bar. White on `#FF385C` is 3.5:1 and red text on white fails AA, so red never carries text.
3. **Status is semantic.** Green means good, amber means "act soon", red means failed or broken, grey
   means finished or inactive. Always through `StatusPill`, `Notice` or `KpiCard attention`.
4. **Numbers first.** Big numbers are DM Sans medium with tight tracking and `tabular-nums`. Every
   number gets one line of context (a hint or a trend).
5. **Kwacha and dollars are never added up.** Show both with `MoneyPair`.
6. **Every list has an empty state** that says what's empty and what to do.
7. **Presentation only.** Restyling never changes data, permissions, actions or copy that carries
   meaning.

## Layout

- **Shell** (`src/routes/admin.tsx`): shadcn `Sidebar variant="inset"`. The sidebar sits on the grey
  canvas (`--sidebar`, re-pointed to neutral greys under `.admin-shell` in `styles.css`), and the page is
  a white rounded panel with a border.
- **Sidebar**: the Anton `INSTAYHOMES` wordmark in brand red plus an "Admin" chip, then groups with
  small uppercase labels: Overview; People (Users, Team); Money (Finance, Promo codes, Partners,
  Traffic sources); Inventory (Listings, Landlords, Universities); Trust (Reports); Content (Blog posts);
  System (Activity log). An item shows only if the person has its permission, and a group with no items
  is hidden. The active item is a white raised pill with a red icon. At the bottom: "View website" and
  the demo user switcher, a compact user card with a native `<select>` laid over it.
  New pages: add an entry to `adminNav` with a `group`.
- **Top bar**: sticky, 56px. Sidebar trigger, then the "Group / Page" context, then a "Sample data" chip
  on the right.
- **Content**: `max-w-[1200px]`, `px-4 py-6` on phones, `md:px-8 md:py-8`. Space between blocks is `mt-6`
  or `gap-6`, inside a KPI grid it's `gap-3`, and card padding is `p-5` (`p-4` on KPI tiles on phones).

## Type scale

| Use | Classes |
| --- | --- |
| Page title (`PageHeader`) | `text-[26px] md:text-[28px] font-medium tracking-[-0.035em]` |
| KPI value | `text-[26px] md:text-[28px] font-medium tracking-[-0.04em] tabular-nums` |
| Card / section title | `text-[15px] font-semibold` |
| Body, table cells | `text-sm` (14px) |
| Labels, KPI labels | `text-[13px] font-medium text-muted-foreground` |
| Meta, hints, table headers | `text-xs` muted; table headers `font-medium`, sentence case |
| Sidebar group labels | `text-[11px] font-semibold uppercase tracking-[0.06em]` |

Anton (`font-display`) is used only for the sidebar wordmark. Never use it for headings or numbers in
the admin. Never use `font-bold` for titles. Use `font-medium` with tight tracking, as on the public site.

## Colour

- Text: `text-foreground`, secondary `text-muted-foreground`. Links in content use `textLink` (ink,
  underline on hover), or `mutedLink` for "See all" in a card header.
- Tones (`Tone`): `success` (emerald), `warning` (amber), `danger` (red), `info` (sky), `neutral` (grey),
  `outline` (white with a ring), `brand` (faint red, rarely). Chips are `bg-*-50` with `*-700/800` text and
  a faint inset ring, plus a dot.
- Status keys already mapped: live/published/active/succeeded → success; expiring → warning;
  payment-failed/failed → danger; hidden/ended/expired/abandoned/refunded/online → neutral;
  draft/signed-up/manual → outline. You can also pass a tone name directly: `<StatusPill status="warning" label="Pending" />`.
- Destructive actions use the `destructive` Button variant (AA on white).
- Charts use `var(--chart-1..5)` and never hard-coded hex values.
- Dark mode works through tokens. Tone classes carry `dark:` variants. Don't add raw `bg-white` or `text-black`.

## Components (`admin-ui.tsx`)

- **PageHeader**: `title`, `sub`, `action` (wrap buttons in `Toolbar`), `eyebrow` (a `BackLink` on detail
  pages), `meta` (a status chip next to the title), `leading` (an `Avatar` on a person's page).
- **KpiCard** in a **KpiGrid** (2 across on phones, 4 on desktop). Label, value, then `hint` or `trend`.
  Use `attention` for "act on this" counts that are above zero, and `linkProps` to make the tile a link
  to the filtered list.
- **Public-site structure** (the Overview follows the public account page; move other pages to it
  over time): `PageSection` (a plain `text-xl`/`22px` heading, optional grey line, an action on the
  right as a `pillLink`, then the content, with `order` staggering the `enterCls` entrance) instead of a
  `Panel` with a header bar. Content sits in `boxCls` (`rounded-2xl border`, no shadow). Lists are
  `divide-y` rows with `rowLinkCls`: a `size-10` round bubble, a semibold title, a grey second line, a chevron.
- **StatStrip** with **StatCell**s: headline numbers on one grey `rounded-2xl` strip split by hairlines,
  like the account page's quick numbers. Counts that need action belong in a to-do list, not a tile.
- **SegmentedControl**: a grey rounded-full track with a white raised pill for the choice, for switching
  a page's period or view (This month · Last month · 90 days · Custom). Status filters with counts stay `PillTabs`.
- **Panel**: a card with an optional title, description and action. Use `flush` when a table or list runs edge to edge.
- **Tables**: for page-level lists, `TableCard` with `toolbar` (a `FilterBar`) and `footer`. Then `THead`
  with `Th` cells, `Tr` (hover) and `Td`. Right-align money and counts with `align="right"`. Put the
  first column in a `CellStack` (name, plus a muted second line), or in an `Avatar` + link. For no rows,
  use `TableEmpty`. Set `minWidth` so the table scrolls sideways on phones. Legacy `th`/`td` strings
  still work.
- **Filters**: `PillTabs` (status tabs with counts, ink when selected, arrow keys move between them)
  sit above the table. `SearchInput` and native selects with `selectCls` go inside the table's `FilterBar`.
- **Forms and dialogs**: shadcn `Dialog`. Wrap each control in `Field` (label, `hint`, `error`). Selects
  use `fieldSelectCls`, inputs use `h-10`. Show errors as `<Notice tone="danger">`. `DialogFooter` has a
  top border, with Cancel (outline) then the confirm button (`ActionButton`, or `variant="destructive"`).
  Ask for a reason on every change that goes into the audit log.
- **Detail page**: `PageHeader` (`BackLink`, title, status chip, `Toolbar` actions) → a status `Notice` →
  `DetailLayout`. The main column holds tables and history. The `aside` (340px) holds the details
  (`DefinitionList` with `Row`s) and notes. History and notes use `Feed` / `FeedItem`.
- **EmptyState**: icon, title, one sentence, optional action. Inside a card or a table.
- **Charts**: `BarChart` (CSS columns, value labels, a hidden data table for screen readers,
  `highlightLast` for the current period) and `ShareBar` (a top-N list). Keep charts simple: no axes
  libraries, no legends unless there are two or more series.
- **MoneyPair**: Kwacha · dollars, with a configurable `empty` text.
- **Avatar**: initials, decorative (`aria-hidden`). Always put the name next to it.

## Mobile

- The sidebar becomes a sheet, opened from the top bar's trigger. Tapping a link closes it.
- KPI tiles go 2 across. Detail pages stack, with the aside below the main column.
- Tables scroll sideways inside their card (`TableCard minWidth`). For short lists, prefer stacked
  rows: the `Latest sign-ups` pattern of avatar, two-line text and a chip on the right.
- `PillTabs` scroll sideways. Toolbars wrap. Make tap targets at least 32px high (buttons are 36px).

## Accessibility

- One `h1` per page (`PageHeader`), with `h2` for card titles (`Panel`/`SectionHeader`).
- Every input has a label (`Field`, or `aria-label` on filter controls). Tabs use `role="tab"` and
  `aria-selected`. Tables have `aria-label`, and `Th` sets `scope="col"`.
- Focus: use `focusRing` on custom links and buttons. Never remove an outline without replacing it.
- Contrast: muted text (#6A6A6A) is 5.4:1 on white. Don't go lighter than `text-muted-foreground` for
  meaningful text.

## Do

- Build from the kit. If a pattern repeats on two pages, add it to the kit.
- Use one `ActionButton` (ink) per view for the main action, and outline buttons for the rest.
- Give every KPI context: a hint, a trend, or a link to the list behind it.
- Use `tabular-nums` on every number in a table, tile or chart.
- Write empty states in plain words: "Nobody matches these filters".

## Don't

- Don't use `text-primary` for text or links, or `bg-primary` buttons in the admin.
- Don't use `font-bold` headings, uppercase titles or Anton outside the wordmark.
- Don't nest cards inside cards. Use a `bg-muted/50` tile inside a card instead, as in "What they've done".
- Don't use heavy shadows, gradients or coloured card backgrounds (only `Notice` gets a tint).
- Don't sum Kwacha and dollars, or join them with "+".
- Don't add a chart library for one chart.
- Don't change logic in `src/lib/*` while restyling.
