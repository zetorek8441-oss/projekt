# DESIGN.md — Flota Samochodowa (międzynarodowa)

Rules every UI change in this project must follow. If a rule conflicts with a request, stop and ask.

## 0. Audit of the repo (as of 2026-12-06)

- Repo contains only `Frameworki_programowania_projekt_zaliczeniowy.pdf`. No `package.json`, no Tailwind config, no `globals.css`, no components.
- Therefore there are no existing components to reuse yet. Section 6 lists the planned structure; it must be updated after scaffolding.
- Course constraint (PDF §4.1, §11): three frameworks from three categories (A app, B UI, C test). Planned: **Next.js (A) + Tailwind CSS with shadcn/ui (B) + Playwright (C)**. Tailwind is listed as an allowed UI framework in the PDF; shadcn/ui is built on it.

## 1. Aesthetic direction: **Editorial logbook**

A fleet ledger printed like a serious travel/shipping journal: warm paper, ink, one hot signal colour for things that need attention (overdue service, expired insurance, border-crossing paperwork). Typography carries the hierarchy. Not brutalist, not dashboard-chrome, not SaaS-blue.

## 2. Fonts

| Role    | Family            | Weights used     | Notes |
|---------|-------------------|------------------|-------|
| Display | **Fraunces**      | 200 (light), 800 (black) | Variable serif with optical sizes. Headlines, vehicle names, page titles. Use `font-variation-settings` `"opsz"` at large sizes. |
| Body    | **Hanken Grotesk**| 300, 500         | Tables, forms, prose. |
| Mono    | **Martian Mono**  | 400, 700         | Plates (registration), VINs, dates, km, litres, currency, all numeric columns. |

Loaded via `next/font/google`, with `display: "swap"` and only the weights listed above.

**NEVER use:** Inter, Roboto, Open Sans, Arial, Helvetica, system-ui, `-apple-system`, `Segoe UI`, Space Grotesk, Montserrat, Poppins, Lato, DM Sans.

## 3. Colour (CSS variables only)

Dominant: **paper**. Accent: **signal**. Text colour (`--ink`) is a shade of the dominant hue, not a new hue.

```css
:root {
  --paper:  #EEEAE0;  /* dominant: page surface */
  --ink:    #17181A;  /* text, rules, primary buttons */
  --signal: #E5461B;  /* the single accent: alerts, overdue, primary CTA focus */
  --paper-2: color-mix(in oklab, var(--paper) 92%, var(--ink)); /* subtle row/zebra */
  --ink-2:   color-mix(in oklab, var(--ink) 62%, var(--paper));  /* secondary text */
}
```

- Dark theme (later, optional): invert `--paper` ↔ `--ink`; keep `--signal`.
- **Banned:** purple or indigo gradients, any gradient on white, more than one accent hue, pure `#000` or `#fff`.
- Backgrounds may use a single layered gradient of `--paper` → `--paper-2` plus a faint ruled-line pattern (CSS `repeating-linear-gradient`, 8px rhythm). No photos, no blobs.

## 4. Spacing and type scale

- **Spacing:** 8px rhythm. Allowed values: 4 (hairline only), 8, 16, 24, 32, 48, 64, 96. Nothing else.
- **Type scale (3× jumps for display sizes):** 12 → 36 → 108 px.
  - 12px Martian Mono, uppercase, letter-spacing 0.08em: labels, eyebrows, table headers.
  - 16px Hanken Grotesk: body and table cells (base; sits between the 12 and 36 steps).
  - 36px Fraunces 200 or 800: section titles and page titles.
  - 108px Fraunces 800: landing hero only. Never inside the app shell.
- **Weight extremes:** headlines use 200 or 800 only. No 600. Body uses 300 or 500.
- **Line heights:** display 0.95; body 1.5; mono 1.4.

Note: a strict 3× step between body (16) and display (36) does not hold; body is kept at the base size so tables stay readable. Confirm if you want body at 12 instead.

## 5. Layout and density

- **Hierarchy comes from type and space, not boxes.** Use a 1px `--ink` rule above section titles, not a bordered card around every item.
- **Table rows:** 48px high, 16px body, 12px mono numerics, hairline `--paper-2` dividers, no zebra striping on more than 20 rows.
- **Left nav** (≥1024px) with section labels in 12px mono; collapses to a top bar with a sheet on mobile.
- **Max content width:** 1200px. Forms: 640px.
- **Mobile:** tables reflow into stacked key/value rows under 640px. Tap targets ≥44px.

## 6. Components

### Planned imports (not yet in repo — create with shadcn CLI, then update this list)

```ts
import { Button }    from "@/components/ui/button";
import { Input }     from "@/components/ui/input";
import { Label }     from "@/components/ui/label";
import { Select }    from "@/components/ui/select";
import { Table }     from "@/components/ui/table";
import { Dialog }    from "@/components/ui/dialog";        // destructive confirm
import { Alert }     from "@/components/ui/alert";        // error states
import { Skeleton }  from "@/components/ui/skeleton";     // loading
import { Toaster, toast } from "@/components/ui/sonner";  // "Zapisano"
import { Badge }     from "@/components/ui/badge";        // status chips
```

Project-level components (to create in `components/fleet/`):

- `components/fleet/AppShell.tsx` — left nav + top bar.
- `components/fleet/VehicleTable.tsx` — reusable table, mobile reflow built in.
- `components/fleet/VehicleForm.tsx` — validated form (client validation + server errors).
- `components/fleet/EmptyState.tsx`, `ErrorState.tsx` — every list needs both.

Rules: reuse the primitives above before writing anything new. No hand-rolled buttons, inputs or modals.

## 7. Forbidden

- Three rounded cards in a row.
- Centred-everything hero sections.
- Drop shadows at 0.1 opacity on everything. Shadows are banned except on the open dialog, at most one shadow per screen.
- Lorem ipsum, "Feature one / Feature two", or invented brand copy. Content is real fleet data: plates (e.g. `WX 12345`), VINs, Polish and EU place names, PLN and EUR amounts.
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
