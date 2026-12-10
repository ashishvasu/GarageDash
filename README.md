# GarageDash

GarageDash is the garage-owner and staff web dashboard for GaragePilot.

## Product boundaries

- **GarageDash:** garage operations dashboard for owners, managers and staff.
- **goGarageUi:** customer-facing application and visual reference.
- **garagepilot-backend:** shared backend and source of truth for API contracts.

GarageDash is a separate application. Do not modify the customer application or backend as part of dashboard work.

## Current implementation

The live API integration is being developed on `feat/garagedash-live-api`. The current branch includes:
- Secure in-memory access-token handling with refresh-cookie session restoration
- Live garage profile and membership-aware workspace access
- Dashboard job-card, customer and inventory metrics sourced from backend APIs
- Job-card list with multi-status filtering, pagination, detail, create and status transitions
- Customer list and create/garage-association flow
- Vehicle list by garage customer, registration and service-history API wiring
- Inventory list, create and stock adjustment movements
- Staff list, create and deactivation
- Front-desk booking creation using backend-configured services and server-calculated availability slots
- Booking lookup by ID and backend status transitions
- Typed API client methods for inspections, estimates, quotes, work orders, invoices, payments, pickup/drop and garage configuration

**Important:** not every module has a complete UI workflow yet. The backend currently has no garage-wide booking, work-order, quote, invoice, payment or vehicle-transfer collection endpoint, and no consolidated dashboard/report endpoint. Those workspaces must remain contextual or show the missing capability; GarageDash must not fabricate records or counts.

## Branding

The sidebar wordmark and browser favicon share the asset at `public/brand/garagepilot-mark.svg`. Brand name, descriptor and logo path are centralized in `src/brand.tsx`; use `BrandLogo` for any additional logo placement. To replace the logo, swap the SVG at that path (or update `BRAND.logoSrc` once) and all rendered brand marks update together.

## Product principles

- Preserve the approved goGarageUi visual language while adapting layouts for desktop-first garage operations.
- Keep workflows clear, consistent and responsive across desktop, tablet and mobile.
- Prefer list, detail, and create/edit patterns. Use drawers and modals for secondary actions.
- Do not invent API fields, permissions, or state transitions. Confirm contracts against the backend.
- Keep implementation changes within this repository unless explicitly approved.

## Planned capabilities

Dashboard, bookings, customers, vehicles, job cards, inspections, work orders, quotes, invoices, payments, inventory, pickup and drop, staff, reports and settings.

## Technology

- React 19
- TypeScript
- Vite
- lucide-react
- DM Sans typography and custom responsive CSS

## Getting started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `VITE_API_BASE_URL` only after the API contract and authentication review is complete.

## Build

```bash
npm run build
```

See [API integration notes](docs/api-integration-notes.md) for verified authentication, authorization and controller findings.

## Integration rules

1. Verify endpoint paths, request/response DTOs, authentication and permissions in garagepilot-backend before integration.
2. Do not call staff-only endpoints from customer-facing flows.
3. Reflect backend state transitions; do not infer or fabricate state changes in the UI.
4. Keep API transport and feature presentation separated.
5. Document backend gaps rather than silently working around them.
