# GarageDash product and API integration baseline

**Status:** Contract audit baseline  
**Frontend branch:** `feat/garagedash-live-api`  
**Backend branch:** `feat/garagedash-live-api`  
**Backend contract source:** `garagepilot-backend` controller and request/response DTO source on `main`, reviewed 2026-12-09. The backend feature branch contains the multi-status job-card list change.

This document replaces assumptions made by the original dashboard mock-up. The backend controller/DTO is authoritative where older integration notes disagree.

## Product principles

1. Every visible action must either perform a real, verified API operation or be visibly disabled with an explanation. No dead buttons, preview-only create drawers, or fake success.
2. Never show seeded/sample records as live data. Empty, loading, error, forbidden, and unsupported states must be distinct.
3. Every staff API call must carry the selected `garageId`. The backend enforces membership, permissions, resource scope and capability guards.
4. Frontend permission checks are for UX only. The backend remains authoritative. Use the JWT permission list and the garage capability response; do not infer permissions from role labels.
5. Forms must match controller DTOs exactly, validate required fields before submission, display backend validation/conflict errors, disable submit while pending, and refresh the affected resource after success.
6. Respect server state transitions. Do not show an action that the current state cannot take. On HTTP 409, reload the resource and explain that it changed.
7. Currency fields are integer paise in API requests/responses. Format rupees only at the presentation boundary. Never send floating-point currency.
8. Do not expose internal UUIDs as user-facing identity. IDs may be used internally and shown in technical diagnostics only when appropriate.
9. Do not retry 403. On 401 refresh once, retry once, then clear session. Avoid automatic retry loops on 429; show retry guidance and respect Retry-After if present.

## Verified module contract matrix

| Module | Backend contract found | Baseline UI behavior |
|---|---|---|
| Dashboard | No consolidated dashboard/analytics endpoint. Job-card list, customers list and inventory list exist. | Show only explicitly labelled live counts from those resources. Do not fabricate bookings, revenue or trends. |
| Bookings | Staff create `POST /garages/{garageId}/bookings/front-desk`, detail `GET /bookings/{bookingId}`, reschedule and status actions. No staff collection/list endpoint in BookingController. | Do not render a fake booking list. Backend list API is required for a true bookings workspace. Front-desk create can be enabled when customer, vehicle and availability selection are wired. |
| Job Cards | List (single status and multi-status), detail, standalone create, create from confirmed booking, update and status transition. Inspection endpoints exist. | Full resource list/detail/create/update/status flow. Create standalone requires customerId/vehicleId when supplied; booking-based creation requires a confirmed/rescheduled booking. |
| Customers | Garage-scoped list/search, create, get, update, deactivate. Create DTO: name, Indian 10-digit phone, optional email and address object. | Real list/search/create/edit/deactivate. Refresh after mutation. |
| Vehicles | Garage-scoped vehicle APIs are nested under customer: list/create/get/update/status/service-history. Customer must have active garage association. Vehicle DTO requires registrationNumber, make, model, odometerReading; vehicleType optional. | Select a garage customer first, then list/create/update vehicles. No global garage vehicle list endpoint was found. |
| Work Orders | Create from job card, get detail with items, map quote/estimate, add item, complete item, transition. No work-order collection endpoint. | Reach from a job card and load by returned ID. A global list requires a backend collection endpoint. |
| Quotes & Estimates | Estimate has create/get/add/update/delete items/send/approve/reject/cancel. Quote has create from job card with required non-empty inspection-derived items, add item, send/cancel; customer quote endpoints are separate. | Keep Quote and Estimate as separate domain models. No combined list endpoint. Do not invent quote status actions not present on QuoteController. |
| Invoices | Create draft from job card, get, issue, record payment with Idempotency-Key, list payments for an invoice, cancel. No invoice collection endpoint. | Create from job card, detail and payment actions. A global invoice list requires backend endpoint. |
| Payments | Payment creation and history are nested under invoice; payment capture requires invoice state and PAYMENTS capability. | Show payments in invoice detail. No global payment collection endpoint. |
| Inventory | List, low stock, create, adjust, consume, movement history. Mutations require INVENTORY_UPDATE and INVENTORY capability. | Full list/create/adjust/consume/history. Quantity is server-owned; refresh after mutation. |
| Pickup & Drop | Pricing update; create transfer from job card; detail/list-by-job-card; transition. Additional assign/tracking/proof APIs exist in separate controllers. | Manage from job-card context. No global garage transfer list found in VehicleTransferController. Respect transfer lifecycle and tracking-token secrecy. |
| Staff | List/create/deactivate. Create DTO requires name, phone, role; optional email. | Real list/create/deactivate, gated by USER permissions and backend role-management checks. |
| Reports | No report/analytics controller found for garage reports. | Explain unavailable; do not show mock charts or fabricated totals. |
| Settings | Garage profile get/patch, capabilities get/patch, services, capacity, working hours and closures. | Implement actual settings forms with GARAGE_VIEW/GARAGE_UPDATE and returned capability states. |

## Important API contracts

### Job-card list

`GET /api/v1/garages/{garageId}/job-cards?page=0&size=50`

Optional query parameters:
- `status=OPEN` for one status (backward compatible).
- Repeat `statuses` for a combined query, e.g. `statuses=OPEN&statuses=IN_PROGRESS&statuses=READY_FOR_DELIVERY&statuses=CLOSED&statuses=CANCELLED`.

The combined list returns one normal paginated response. Status enum: `OPEN`, `IN_PROGRESS`, `READY_FOR_DELIVERY`, `CLOSED`, `CANCELLED`.

Allowed transitions:
- OPEN → IN_PROGRESS or CANCELLED
- IN_PROGRESS → READY_FOR_DELIVERY or CANCELLED
- READY_FOR_DELIVERY → CLOSED or IN_PROGRESS

### Customer and vehicle

Garage customer create: `POST /garages/{garageId}/customers`
```json
{
  "name": "Customer name",
  "phone": "9876543210",
  "email": "optional@example.com",
  "address": {
    "addressLine": "Street",
    "city": "City",
    "state": "State",
    "pincode": "174027"
  }
}
```

Vehicle create: `POST /garages/{garageId}/customers/{customerId}/vehicles`
```json
{
  "registrationNumber": "HP12AB1234",
  "make": "Maruti",
  "model": "Swift",
  "variant": "optional",
  "manufacturingYear": 2022,
  "fuelType": "Petrol",
  "vin": "optional",
  "odometerReading": 12000,
  "vehicleType": "CAR"
}
```

### Staff and inventory

Staff create: `POST /garages/{garageId}/users`
```json
{ "name": "Staff name", "phone": "9876543210", "email": "optional@example.com", "role": "STAFF" }
```

Inventory create: `POST /garages/{garageId}/inventory/items`
```json
{ "sku": "SKU-001", "name": "Engine oil", "brand": "Brand", "category": "Consumable", "unitPrice": 25000, "quantity": 10, "reorderLevel": 2 }
```
`unitPrice` is paise. Adjust/consume operations must use their specific DTOs and backend movement types; never patch stock quantity locally.

## Backend gaps before all modules can be called complete

The following collection/read-model APIs are needed for useful standalone workspaces:
- `GET /garages/{garageId}/bookings` with status/date/page filters.
- `GET /garages/{garageId}/work-orders` with status/page filters.
- `GET /garages/{garageId}/quotes` and/or a job-card quote summary read model.
- `GET /garages/{garageId}/invoices` with status/date/page filters.
- `GET /garages/{garageId}/payments` or a collections read model.
- `GET /garages/{garageId}/vehicle-transfers` with status/date/page filters.
- A garage dashboard/report summary endpoint for bookings, revenue, collections and productivity.

These are not to be simulated in the frontend. Until they exist, modules should be contextual (opened from a parent resource) or display a clear backend capability gap.

## Known documentation drift

The older backend integration guide says there is no general HTTP authentication, but current backend code has a stateless security filter chain, bearer JWT, refresh-cookie flow and controller-level authorization. Follow the current SecurityConfig/AuthController/JWT code and the frontend's secure in-memory token implementation, not that stale paragraph.

The guide describes Quote create DTOs in a simplified form in one section. Current QuoteController requires a non-empty list of inspection-derived items on quote creation. Always verify controller DTOs before implementing.

## Current implementation status on feat/garagedash-live-api

The following staff-facing flows now call the backend:
- Garage profile and authenticated membership context.
- Dashboard job-card totals and recent job cards, customer list and inventory list.
- Job-card list (multi-status and paginated), detail, standalone create and status transition.
- Customer list/create and garage association removal.
- Vehicle list per garage customer, create and service-history retrieval.
- Inventory list/create and adjustment movement.
- Staff list/create/deactivation.
- Booking front-desk create using active configured services and availability slots, booking detail lookup by ID and status transition.

The API client also has methods for garage profile/configuration writes, inspections, estimates, quotes, work orders, invoice/payment operations and vehicle-transfer operations. A method in the API client does not mean its full UI workflow is complete; those flows still need contextual screens and permission-aware actions.

## Remaining backend read-model gaps

Confirmed absent from the current backend branch:
- Garage-wide bookings list/search.
- Garage-wide work-order list.
- Garage-wide quote list/read model.
- Garage-wide invoice list/search.
- Garage-wide payments/collections list.
- Garage-wide vehicle-transfer list.
- Consolidated dashboard and reporting summary.

Do not work around these gaps with fake counts or client-side guesses. Booking lookup by ID and parent-resource contextual workflows are the supported interim UX. Report the required backend additions separately if standalone list screens are required.

## Definition of done per action

- Route and DTO verified against backend source.
- Permission and capability verified.
- Form fields and units match DTO exactly.
- Pending, success, validation, forbidden, conflict and rate-limit states handled.
- Successful writes refresh the canonical backend resource.
- No local-only mutation masquerades as persistence.
- Unit/build/API contract checks pass.
