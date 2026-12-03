# Architecture and workflow notes

## Applications

| Project | Responsibility |
|---|---|
| GarageDash | Garage owner and staff dashboard |
| goGarageUi | Customer-facing web application and visual reference |
| garagepilot-backend | Shared backend and API contract source |

## Proposed feature areas

Dashboard, bookings, customers, vehicles, job cards, inspections, work orders, estimates, invoices, payments, inventory, procurement, pickup and drop, drivers, staff, reports, and settings.

## Integration rules

1. Verify endpoint paths, request/response DTOs, authentication and permissions in garagepilot-backend before integration.
2. Do not call staff-only endpoints from customer-facing flows.
3. Reflect backend state transitions; do not infer or fabricate state changes in the UI.
4. Keep API transport and feature presentation separated.
5. Document backend gaps rather than silently working around them.

## Design rules

Use goGarageUi as the visual reference for typography, color, spacing, surfaces, radii and interaction patterns. Adapt the information architecture for operational desktop workflows. Do not copy the customer app's mobile navigation structure where it does not suit the dashboard.
