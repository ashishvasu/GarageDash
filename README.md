# GarageDash

GarageDash is the garage-owner and staff web dashboard for GaragePilot.

## Product boundaries

- **GarageDash:** garage operations dashboard for owners, managers and staff.
- **goGarageUi:** customer-facing application and visual reference.
- **garagepilot-backend:** shared backend and source of truth for API contracts.

GarageDash is a separate application. Do not modify the customer application or backend as part of dashboard work.

## Product principles

- Preserve the approved goGarageUi visual language while adapting layouts for desktop-first garage operations.
- Keep workflows clear, consistent and responsive across desktop, tablet and mobile.
- Prefer list, detail, and create/edit patterns. Use drawers and modals for secondary actions.
- Do not invent API fields, permissions, or state transitions. Confirm contracts against the backend.
- Keep implementation changes within this repository unless explicitly approved.

## Planned capabilities

- Dashboard and operational overview
- Bookings and customer management
- Vehicles and job cards
- Vehicle inspections and work orders
- Estimates, invoices and payments
- Inventory and procurement
- Pickup and drop operations
- Staff and access management
- Reports and settings

## Technology direction

React, TypeScript and Vite, aligned with the existing goGarageUi frontend stack. Exact dependencies and versions will be selected during the implementation baseline.

## Project status

Repository bootstrap only. Screen audit, route design, API contract review and implementation are separate planned steps and require approval before implementation.

## Getting started

Setup instructions will be added with the application scaffold.
