# GarageDash

GarageDash is the garage-owner and staff web dashboard for GaragePilot.

## Product boundaries

- **GarageDash:** garage operations dashboard for owners, managers and staff.
- **goGarageUi:** customer-facing application and visual reference.
- **garagepilot-backend:** shared backend and source of truth for API contracts.

GarageDash is a separate application. Do not modify the customer application or backend as part of dashboard work.

## Current implementation

The responsive dashboard foundation is available on `feat/dashboard-foundation`. It includes:
- Desktop sidebar and mobile navigation drawer
- Garage switcher and user profile shell
- Dashboard KPI cards
- Today's bookings table with client-side search
- Revenue trend visualization
- Active job-card progress list
- Attention queue and quick-action menu
- Reusable operational workspaces for Bookings, Job Cards, Customers, Vehicles, Work Orders, Quotes & Estimates, Invoices, Payments, Inventory, Pickup & Drop and Staff
- Reports, Settings and Help & Support overview panels
- Shared search, status filters, record-detail drawers and create-form previews
- Dynamic local date and GitHub Actions TypeScript/production-build verification

**Important:** all dashboard metrics, records and garage/profile details currently use sample data. Module drawers and create forms are previews only; no live backend API is wired yet.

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
