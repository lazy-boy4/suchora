# Suchora Parfums Design Direction

`Dial: ENERGY 2 / RHYTHM 2 / MOTION 1`

## Identity & Mood

- **Product:** Suchora Parfums, an editorial luxury fragrance emporium serving Bangladesh (`BDT / ৳`) with custom admin operations.
- **Character:** Quiet nocturnal editorial, tactile print restraint, warm bronze highlights against deep obsidian ink.
- **Theme:** Fixed dark mode across storefront and admin (`Midnight & Bronze`), paired with explicit CSS `color-scheme: dark` so native controls match. (Do not expose a half-wired light theme toggle unless explicitly requested.)

## Core Palette (Dark Surface)

| Role                     | Token                           | Value                    | Purpose & Contrast Rule                                                                        |
| ------------------------ | ------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------- |
| Canvas background        | `--background` / `--midnight`   | `240 25% 4%` (`#08080d`) | Primary page canvas                                                                            |
| Elevated surface / cards | `--card` / `--midnight-surface` | `240 22% 9%` (`#12121c`) | Product cards, header scrolled backdrop, checkout panels                                       |
| Primary text             | `--foreground` / `--ivory`      | `40 30% 96%` (`#f8f6f2`) | Headlines and primary copy (`18.51:1` on midnight)                                             |
| Secondary copy           | `--muted-foreground`            | `33 18% 68%`             | Descriptions, metadata, supporting labels (`>= 4.5:1` AA)                                      |
| Primary accent           | `--primary` / `--bronze`        | `33 44% 51%` (`#b8864a`) | Prices, active states, primary CTA fills, hairline highlights (`6.36:1` on midnight)           |
| Hairline decoration      | `--bronze-deep`                 | `22 42% 24%` (`#5a3a24`) | Non-text rules and subtle frame borders only (never for readable text, as contrast is `< 2:1`) |

- Maintain `>= 4.5:1` contrast for normal text, `>= 3:1` for large text (`18px+`), and `>= 3:1` for input/control boundaries where interactive focus or form affordance matters.

## Typography

- **Editorial headings (`.dark`):** `Cormorant Garamond` (`--font-serif-display`) and `Playfair Display` (`--font-display`), weight `400` with gentle negative display tracking.
- **UI labels & metadata:** `Karla` (`--font-sans-luxury`) for crisp micro-labels and nav links.
- **Body & forms:** `Inter` (`--font-body`) with `tabular-nums` on all prices, cart quantities, and totals (`৳`).
- No em dashes (`U+2014`) in UI copy; use commas, colons, periods, or interpuncts (`·`) where separating compact specs.

## Layout, Motion & Craft

- **Rhythm:** Alternate full-bleed hero, staggered left/right editorial product bands, centered manifesto quote, and focused newsletter card (`RHYTHM 2`).
- **Motion:** Subtle opacity/color feedback and purposeful hover wipes only (`MOTION 1`); animate compositor properties (`opacity`, `transform`) rather than layout dimensions (`transition-all`), and wrap entrance/reveal motion in `@media (prefers-reduced-motion: no-preference)`.
- **Data honesty:** Keep numbers, store locations, policies, and copy backed by `SiteConfig` or PostgreSQL catalog records; never ship placeholder Unsplash bios or hard-coded metrics.
