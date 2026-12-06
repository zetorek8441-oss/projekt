# DESIGN.md — Flota Samochodowa (międzynarodowa)

Rules every UI change in this project must follow. If a rule conflicts with a request, stop and ask.

## 0. Audit of the repo (as of 2026-12-06)

- Initial audit: the repo held only the course PDF. The app has since been scaffolded; Section 6 lists the real components.
- Course constraint (PDF §4.1, §11): three frameworks from three categories (A app, B UI, C test). Planned: **Next.js (A) + Tailwind CSS with shadcn/ui (B) + Playwright (C)**. Tailwind is listed as an allowed UI framework in the PDF; shadcn/ui is built on it.

## 1. Aesthetic direction: **Fleet-management SaaS (light work surface, navy sidebar)**

Changed on the user's request to follow a reference screenshot: light grey page, dark navy sidebar with grouped navigation and icons, white rounded cards as list rows (icon tile, title + subtitle, right-aligned date/price, coloured status pill), small icon section headings.

## 2. Fonts

One family, **Public Sans** (400, 500, 600, 700), loaded via `next/font/google` as `--font-public`. Numbers use `font-variant-numeric: tabular-nums`. Hierarchy comes from size and weight (page title 28/700, section 16/600, body 15/400, labels 12 to 14).

**NEVER use:** Inter, Roboto, Open Sans, Arial, Helvetica, system-ui, `-apple-system`, `Segoe UI`, Space Grotesk, Montserrat, Poppins, Lato, DM Sans.

## 3. Colour (tokens in `app/globals.css`, used as Tailwind classes)

| Token | Value | Use |
|---|---|---|
| `page` | #EEF1F5 | page background |
| `card` | #FFFFFF | cards, inputs |
| `line` | #E3E8EF | borders, dividers |
| `ink` / `ink-2` | #18222F / #66727F | text / secondary text |
| `nav`, `nav-hover`, `nav-text` | #0D1829, #16253B, #AAB7C8 | sidebar (the dominant dark colour) |
| `brand`, `brand-dark`, `brand-bg` | #2563EB, #1D4ED8, #E2EBFD | the single accent: primary actions, links, active nav and filters |
| `danger`, `warn`, `ok`, `mute` (+ `-bg`) | red, amber, green, grey | **status colours only** (pills, deadlines, icon tiles) |

Banned: purple/indigo gradients, extra accent hues beyond the status colours, pure `#000`.

## 4. Spacing and type

- 4px base; common gaps 8, 12, 16, 20, 24, 32. Cards use 16 to 24px padding, radius 12px (`rounded-xl`), 1px ring plus a very light shadow.
- Page title 28/700, section title 16/600, body 15/400, secondary 14, labels 12 to 14.

## 5. Layout and density

- Sidebar 240px on large screens (sticky, grouped: Transport, Flota, Kierowcy); on small screens it becomes a top bar with horizontally scrolling links.
- Content max width 1100px. Lists are stacked cards (`RowCard`), 3 to 5 items per section on the dashboard; forms are grouped into white cards, max 820px.
- On phones the cards drop the middle and right columns and keep icon, title, subtitle and status pill. Tap targets at least 40px.

## 6. Components

Implemented. shadcn/ui was **not** installed: primitives are hand-written Tailwind components in `components/fleet/primitives.tsx`. Reuse them before writing anything new:

```ts
import { PageHeader, SectionTitle, RowCard, Pill, StatusBadge, Expiry, Field, SkeletonRows, EmptyState,
         ErrorState, ConfirmDialog, card, inputClass, buttonClass, primaryButtonClass,
         dangerButtonClass } from "@/components/fleet/primitives";
import { Icon } from "@/components/fleet/icons";
import Sidebar from "@/components/fleet/Sidebar";
import ResourceForm from "@/components/fleet/ResourceForm";   // any resource, driven by lib/schema.ts
import ResourceList from "@/components/fleet/ResourceList";   // card rows + search + status chips + pagination
import StatusActions from "@/components/fleet/StatusActions"; // order workflow buttons
import DeleteButton from "@/components/fleet/DeleteButton";   // delete with ConfirmDialog
```

New fields or resources are added in `lib/schema.ts`, not by writing new forms.

## 7. Forbidden

- Hand-rolled buttons, inputs or modals when a primitive exists.
- Lorem ipsum or invented brand copy. Content is real freight data: truck plates (`PO4821K`), order numbers (`ZL/2026/0003`), EU load/unload places, PLN and EUR rates.
- Status colours used decoratively, or any additional accent colour.
- Colours as raw hex in components (use tokens).

## 8. Every-time checklist

1. Colours come from the tokens in section 3.
2. Font is Public Sans only.
3. Spacing follows section 4.
4. Every list has loading (Skeleton), empty (EmptyState), error (ErrorState) and a long-text row.
5. Every delete goes through a Dialog confirm.
6. Every form shows field-level errors and disables submit while invalid or saving.
7. Screens checked at 375px and 1280px.
