# Suchora Parfums

Luxury fragrance e-commerce storefront and admin platform built for Bangladesh (`BDT / ৳`) with Next.js App Router, PostgreSQL, and Drizzle ORM.

## Overview

Suchora Parfums pairs an editorial dark storefront (`Midnight & Bronze` theme) with an integrated operations console at `/admin`. Store configuration, content pages, shipping zones, and Bangladesh payment settings live in a Zod-validated `SiteConfig` persisted in PostgreSQL (`store_settings`).

## Features

- **Storefront:** Editorial home page (Hero, Featured Products, Brand Story, Newsletter), Shop catalog, Collections, Product detail pages (`/product/[slug]`), search, cart, multi-step checkout (`/cart`, `/checkout/shipping`, `/checkout/payment`, `/checkout/confirmation`), customer profile and wishlist, plus configurable policy and brand pages (`/story`, `/craftsmanship`, `/sustainability`, `/careers`, `/stores`, `/shipping`, `/faq`, `/contact`, `/privacy`, `/terms`).
- **Admin Console (`/admin`):** Role-based access (`owner`, `manager`, `staff`, `customer`), product & collection management, order lifecycle (status updates, internal notes, refunds), customer insights, discount codes, analytics, CMS content & landing page editors, and shipping zone pricing.
- **Auth & Persistence:** `jose` HS256 JWT access tokens with rotating opaque refresh tokens in HTTP-only cookies, `bcryptjs` password hashing, and Drizzle ORM schemas over PostgreSQL.
- **Bangladesh Commerce:** `BDT (৳)` formatting, regional shipping zones (Dhaka Metro, Dhaka Suburbs, Outside Dhaka), Cash on Delivery settings, plus configuration UIs for mobile payments (`bKash`, `Nagad`, `Rocket`, `Upay`, `Uddokta Pay`) and couriers (`Steadfast`, `Pathao`, `RedX`).

> **Integration status:** Local image uploads currently write to `public/uploads` ([`src/app/api/admin/upload/route.ts`](src/app/api/admin/upload/route.ts)), transactional email ([`src/lib/email.ts`](src/lib/email.ts)) is a structured logging stub awaiting live SMTP/Resend wiring, and payment/courier adapters await live merchant credentials and SDK hooks.

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 18, TypeScript
- **Styling & UI:** Tailwind CSS, shadcn/ui (Radix UI), Lucide icons, Recharts
- **Database & Validation:** PostgreSQL (`postgres`), Drizzle ORM (`drizzle-kit`), Zod
- **State & Auth:** TanStack Query, Zustand, React Hook Form, `jose`, `bcryptjs`
- **Tooling:** Bun, ESLint, Prettier, Husky, `lint-staged`

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) (or Node.js 22+)
- PostgreSQL database (Supabase or Neon)

### Setup

1. Clone the repository and install dependencies:

   ```sh
   git clone https://github.com/lazy-boy4/zavira-s-fragrance-emporium.git
   cd zavira-s-fragrance-emporium
   bun install
   ```

2. Configure environment variables:

   ```sh
   cp .env.example .env
   ```

   Fill the required keys in `.env`:
   - `DATABASE_URL` - PostgreSQL connection string
   - `JWT_SECRET` and `JWT_REFRESH_SECRET` - random secrets (`>= 32` bytes in production)
   - `NEXT_PUBLIC_SITE_URL` and `CORS_ORIGIN` - app origin (for example `http://localhost:3000`)

   Optional keys for payment gateways, courier APIs, and SMTP are documented in [`.env.example`](.env.example).

3. Run database migrations:

   ```sh
   bun run db:migrate
   ```

4. Start the development server:

   ```sh
   bun run dev
   ```

   Open `http://localhost:3000`.

### Admin Access

New registrations receive the `customer` role. To promote an account to `owner`, assign the `owner` role to that user in the `user_roles` PostgreSQL table (`owner` unlocks team, payment, delivery, and store settings endpoints).

## Scripts

| Command               | Description                                |
| --------------------- | ------------------------------------------ |
| `bun run dev`         | Start Next.js development server           |
| `bun run build`       | Build production bundle                    |
| `bun run start`       | Start production server                    |
| `bun run typecheck`   | Run `tsc --noEmit`                         |
| `bun run lint`        | Run `eslint .`                             |
| `bun test`            | Run unit tests (`bun test`)                |
| `bun run db:generate` | Generate Drizzle SQL migrations            |
| `bun run db:migrate`  | Apply Drizzle migrations to `DATABASE_URL` |
| `bun run db:push`     | Push Drizzle schema directly               |

## Project Structure

```text
src/
  app/            Next.js App Router pages, /admin console, and /api routes
  components/     Storefront, home sections, auth, admin, and shadcn/ui components
  contexts/       Client providers for Auth, Cart, and SiteConfig
  db/             Drizzle client (index.ts) and PostgreSQL schema (schema.ts)
  hooks/          Client hooks (analytics, mobile breakpoint, reveal, toast)
  lib/            Auth/JWT helpers, SiteConfig schema & server loader, commerce, email, validation
drizzle/          SQL migration files and snapshots
docs/             Agent workflow notes
```

See [`DESIGN.md`](DESIGN.md) for visual tokens and [`AGENTS.md`](AGENTS.md) for architecture rules.
