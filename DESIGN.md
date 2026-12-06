# DESIGN.md — Flota Samochodowa (międzynarodowa)

Rules every UI change in this project must follow. If a rule conflicts with a request, stop and ask.

## 0. Audit of the repo (as of 2026-12-06)

- Initial audit: the repo held only the course PDF. The app has since been scaffolded; Section 6 lists the real components.
- Course constraint (PDF §4.1, §11): three frameworks from three categories (A app, B UI, C test). Planned: **Next.js (A) + Tailwind CSS with shadcn/ui (B) + Playwright (C)**. Tailwind is listed as an allowed UI framework in the PDF; shadcn/ui is built on it.

## 1. Aesthetic direction: **Night dispatch console**

A dispatcher's screen on a night shift: asphalt-dark surface, hi-vis amber for everything that needs attention (unassigned orders, expiring documents, primary actions), condensed road-sign capitals for headlines. Dark, technical, high-contrast. It must not look like paper, a document or a SaaS template.

## 2. Fonts

| Role    | Family | Weights | Notes |
|---------|--------|---------|-------|
| Display | **Big Shoulders** | 200, 800 | Condensed industrial capitals (set uppercase in `.font-display`). Page titles, KPI numbers, section titles. |
| Body    | **Barlow** | 400, 500 | Road-signage-derived grotesque. Tables, forms, prose. |
| Mono    | **Chivo Mono** | 400, 700 | Order numbers, plates, dates, km, kg, currency, labels. |

Loaded via `next/font/google` with only the weights listed.

**NEVER use:** Inter, Roboto, Open Sans, Arial, Helvetica, system-ui, `-apple-system`, `Segoe UI`, Space Grotesk, Montserrat, Poppins, Lato, DM Sans, Fraunces, Hanken Grotesk.

## 3. Colour (CSS variables only)

Dominant: **night** (asphalt). Accent: **signal** (hi-vis amber). `--fg` is a near-white tinted toward the dominant hue.

```css
:root {
  --night:  #0E1215;  /* dominant: page surface */
  --fg:     #E8ECEF;  /* text, rules, outlines */
  --signal: #FFB300;  /* the single accent: primary actions, alerts, active states */
  --surface: color-mix(in oklab, var(--night) 90%, var(--fg)); /* row hover */
  --fg-2:    color-mix(in oklab, var(--fg) 58%, var(--night)); /* secondary text */
}
```

Tailwind names: `bg-night`, `text-fg`, `text-fg-2`, `border-fg`, `bg-surface`, `text-signal`, `bg-signal`. Text on amber uses `text-night`. Do not use `text-base` for colour: it is Tailwind's font-size.

- **Banned:** purple or indigo gradients, a second accent hue, pure `#000` / `#fff`, light/paper backgrounds.
- Background: the amber glow and faint diagonal lane marks in `app/globals.css`. No photos, no blobs.

## 4. Spacing and type scale

- **Spacing:** 8px rhythm. Allowed values: 4 (hairline only), 8, 16, 24, 32, 48, 64, 96. Nothing else.
- **Type scale (3× jumps for display sizes):** 12 → 36 → 108 px.
  - 12px Chivo Mono, uppercase, letter-spacing 0.08em: labels, eyebrows, table headers.
  - 16px Barlow: body and table cells (base; sits between the 12 and 36 steps).
  - 36px Big Shoulders 200 or 800: section titles and page titles.
  - 108px Big Shoulders 800: landing hero only. Never inside the app shell.
- **Weight extremes:** headlines use 200 or 800 only. No 600. Body uses 400 or 500.
- **Line heights:** display 0.95; body 1.5; mono 1.4.

Note: a strict 3× step between body (16) and display (36) does not hold; body is kept at the base size so tables stay readable. Confirm if you want body at 12 instead.

## 5. Layout and density

- **Hierarchy comes from type and space, not boxes.** Use a 1px `--fg` rule above section titles, not a bordered card around every item.
- **Table rows:** 48px high, 16px body, 12px mono numerics, hairline `--fg`/15 dividers, no zebra striping on more than 20 rows.
- **Left nav** (≥1024px) with section labels in 12px mono; collapses to a top bar with a sheet on mobile.
- **Max content width:** 1200px. Forms: 640px.
- **Mobile:** tables reflow into stacked key/value rows under 640px. Tap targets ≥44px.

## 6. Components

Implemented (as of the freight-forwarding version). shadcn/ui was **not** installed: primitives are hand-written Tailwind components in `components/fleet/primitives.tsx`. Reuse them before writing anything new:

```ts
import { Field, StatusBadge, Expiry, SkeletonRows, EmptyState, ErrorState, ConfirmDialog,
         buttonClass, primaryButtonClass, dangerButtonClass, inputClass, eyebrow } from "@/components/fleet/primitives";
import ResourceForm from "@/components/fleet/ResourceForm";   // any resource, driven by lib/schema.ts
import ResourceList from "@/components/fleet/ResourceList";   // table + search + status chips + pagination
import StatusActions from "@/components/fleet/StatusActions"; // order workflow buttons
import DeleteButton from "@/components/fleet/DeleteButton";   // delete with ConfirmDialog
```

New fields or resources are added in `lib/schema.ts`, not by writing new forms.

## 7. Forbidden

- Three rounded cards in a row.
- Centred-everything hero sections.
- Drop shadows at 0.1 opacity on everything. Shadows are banned except on the open dialog, at most one shadow per screen.
- Lorem ipsum, "Feature one / Feature two", or invented brand copy. Content is real fleet data: truck plates (e.g. `PO4821K`), order numbers (`ZL/2026/0003`), EU load/unload places, PLN and EUR rates.
- More than one accent colour.
- Generic fonts listed in section 2.
- Gradients on white.

## 8. Every-time checklist

1. Colours come from the CSS variables in section 3.
2. Fonts are the three in section 2.
3. Spacing is on the 8px grid.
4. Every list has loading (Skeleton), empty (EmptyState), error (ErrorState) and a long-text row.
5. Every delete goes through a Dialog confirm.
6. Every form shows field-level errors and disables submit while invalid or saving.
7. Screens checked at 375px and 1280px.
