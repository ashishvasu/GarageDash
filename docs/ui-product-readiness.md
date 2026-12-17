# GarageDash UI Product Readiness Plan

Branch: `feat/garagedash-live-api`

This document defines the frontend product work required to turn GarageDash into a complete garage operations workspace. Backend contracts remain authoritative. The UI must not invent records, totals, state transitions or endpoint paths.

## Product principles

- Every displayed operational value must be sourced from a verified backend response.
- Every visible action must either perform a real authorized operation or be clearly marked as unavailable.
- Do not render fake zeroes when data failed to load. Distinguish loading, empty, unavailable, forbidden and failed states.
- Keep garage scope explicit. Never reuse data from a previous garage after a garage/session change.
- Respect backend permissions and garage capabilities. A frontend affordance is not authorization.
- Mutations need pending, success and actionable failure feedback. Prevent accidental duplicate submissions.
- Prefer contextual workflows that carry created resource IDs forward rather than asking users to copy/paste IDs.
- Amounts are stored/transmitted in paise where the backend contract requires minor currency units; display INR at the UI boundary.
- Use garage-local time for appointment and reporting views once the garage timezone contract is available.
- Collection pages must use backend pagination/filtering. Never load all records to create a client-side report.

## Implemented in this branch (2026-12-11)

### Dashboard and reporting
- Dashboard KPIs now use the backend dashboard summary rather than totals inferred from incomplete client-side lists.
- Recent job cards, recent bookings and low-stock alerts use dedicated backend read endpoints.
- Dashboard widgets load independently so one forbidden or failed request does not blank the rest of the dashboard.
- Reports show server-calculated revenue, collections, outstanding balance, invoice counts and active job cards for the selected calendar-date range.
- Revenue reports include a paginated invoice-level drill-down with customer details and individual payment records.
- Financial values are converted from paise to INR at the UI boundary.

### Booking desk
- Added the paginated garage booking collection to the booking desk with status filtering and load-more pagination.
- Booking details retain customer, vehicle, appointment, service and booking-source context.
- Front-desk booking creation supports multiple service types and recalculates availability for the selected combination.
- Lifecycle-aware status and reschedule actions are shown; cancellation and no-show actions require confirmation.
- Booking-to-job-card conversion is available from the booking detail.

### Inventory and customers
- Inventory reads use the backend Spring Page response, with pagination and the dedicated low-stock endpoint for dashboard alerts.
- Customer search uses the backend name or phone filters and supports paginated loading.
- Garage membership switching is supported when the authenticated user belongs to multiple garages; workspace state is keyed to the active garage.

### Staff-grade operations workspace
- Replaced the manual invoice/payment ID console with a paginated, searchable, date/status-filtered invoice register backed by the garage invoice endpoint.
- Invoice detail shows backend-calculated subtotal, discount, tax, pickup/drop charges, total, amount paid and balance due in INR.
- Invoice issue/cancel actions follow the backend invoice lifecycle; payment history is shown with method, reference and timestamp.
- Payment collection is contextual to the selected invoice, validates against the outstanding balance, accepts rupees and sends paise, and preserves idempotency keys on failed retries.
- Replaced manual work-order ID entry with a paginated, searchable, date/status-filtered work queue and contextual work-order detail, line items, planned/actual quantities, item completion and valid lifecycle actions (start, hold, resume, complete, cancel).
- Added a unified Job Cards lifecycle workspace: select a customer/vehicle/job card, load its context, update diagnosis and technician notes, and transition the job card through its supported states.
- The lifecycle workspace connects inspection findings, estimate line items and approval, quotes from completed inspection findings and configured services, work-order creation/execution, inventory-linked part consumption, invoice issue and idempotent payment collection.
- Loading a job card rehydrates linked work orders and invoices through the backend's supported job-card search filters; inspection/estimate/quote discovery remains limited where the backend has no job-card-scoped read endpoint.
- Existing Work Orders and Invoices/Payments registers remain available for paginated operational queue management.
- Stable invoice, payment and work-order DTOs are typed in the frontend API layer; raw JSON response dumps were removed from the operations workspace.

### Operational safety and accessibility
- Payment retries reuse the same idempotency key until a successful response; a new key is used for the next deliberate payment.
- Transfer proof is gated behind OTP verification for the matching transfer and proof purpose.
- Capacity, working-hour and closure settings hydrate from the backend read endpoints; an unconfigured capacity is shown explicitly rather than guessed.
- Destructive membership and financial actions have confirmation prompts.
- Detail drawers expose dialog semantics and close on Escape. The inactive notification control was removed rather than presenting a non-functional action.

## UI work required by module

### 1. Dashboard

Available backend contracts:
- Dashboard summary for a selected date.
- Recent booking and recent job-card summaries.
- Low-stock inventory collection.
- Revenue summary for a date range, including total revenue, collections, outstanding balance and invoice counts.
- Summary and revenue endpoints require REPORT_VIEW permission.

UI deliverables:
- Operational KPI row with clear period and last-updated time.
- Today's schedule and upcoming appointments.
- Work-in-progress queue.
- Low-stock alerts.
- Outstanding invoice/payment snapshot.
- Recent activity feed.
- Empty states that distinguish “no records” from “API unavailable”.
- Refresh action and partial-data warnings.

### 2. Bookings

Available backend contracts:
- Paginated garage booking collection with status filter.
- Booking detail by ID plus supported customer and vehicle detail APIs.
- Create, status, reschedule and booking-to-job-card actions.
Remaining gaps:
- Date, customer, vehicle, service and source filters are not exposed by the collection endpoint.
- Calendar/day-week views and query-state persistence remain UI work.

UI deliverables:
- Day/week schedule and list views.
- Search and filters with URL/query-state persistence where routing supports it.
- Booking table with customer, vehicle, services, appointment, source and status.
- Booking detail drawer.
- Create/reschedule flow with availability slots for combined services.
- Valid lifecycle actions only.
- Job-card conversion with duplicate prevention and a direct link to the created job card.

### 3. Job cards

Required backend contracts:
- Paginated list and detail DTO with customer/vehicle display data.
- Status history, technician assignment and linked booking/inspection/estimate/quote/work-order/invoice identifiers.
- Supported lifecycle transitions.

UI deliverables:
- Queue/board grouped by status plus searchable list.
- Job-card detail workspace with timeline.
- Check-in data, odometer, reported issue, diagnosis and technician notes.
- Contextual links to inspection, quote, work order, invoice and vehicle transfer.
- Status transition confirmation and conflict feedback.

### 4. Customers and vehicles

Available backend contracts:
- Customer collection search by name or phone, paged using page and size parameters.
- Customer detail, customer vehicles, vehicle detail and service history.
Remaining gaps:
- Customer collection currently returns a list rather than page metadata; the UI uses page-size continuation.
- Registration-number search and richer customer history still need supported APIs.

UI deliverables:
- Customer profile with contact details and visit history.
- Vehicle profile with registration, make/model, odometer and service history.
- Create/edit forms with backend validation messages.
- Clear ownership and active/inactive states.

### 5. Inspections

Required backend contracts:
- Inspection detail including checklist items and evidence metadata.
- Supported checklist categories/conditions and completion rules.
- Image upload/evidence storage contract if photos are supported.

UI deliverables:
- Guided checklist grouped by vehicle area/system.
- Condition, notes, recommendation and estimated cost per item.
- Evidence/photo capture where backend supports it.
- Draft/completed state and inspection-to-quote handoff.

### 6. Estimates and quotes

Required backend contracts:
- Paginated list and detail for estimates and quotes.
- Typed line-item DTOs and authoritative totals/tax/discount calculations.
- Approval/rejection and revision history.

UI deliverables:
- Line-item editor with labour/parts/service classification.
- Server-calculated subtotal, discount, tax and total.
- Customer-facing preview/share state if supported.
- Approval status, revisions and audit history.

### 7. Work orders

Required backend contracts:
- Paginated list/detail, line items, assignment, state history and actual quantities.
- Links to source quote/estimate and inventory consumption.

UI deliverables:
- Work queue by status/technician.
- Item checklist with planned vs actual quantity.
- Start/pause/complete actions where permitted.
- Parts consumption and technician notes.
- Completion summary.

### 8. Invoices and payments

Required backend contracts:
- Paginated invoice and payment collections.
- Invoice DTO with tax breakdown, paid amount, balance and status.
- Payment history and reconciliation identifiers.
- Refund/credit-note APIs only if the product supports those operations.

UI deliverables:
- Invoice list with status/date/customer filters.
- Invoice detail and printable/shareable view.
- Payment collection form with supported methods.
- Idempotency-aware submission UX and duplicate-submit protection.
- Payment timeline, balance due and reconciliation status.
- Explicit distinction between invoice value and money collected.

### 9. Inventory

Available backend contracts:
- Paginated stock list, low-stock list, stock movements, adjustment and job-card consumption.
Remaining gaps:
- A dedicated inventory item detail endpoint is not exposed.

UI deliverables:
- Searchable stock catalogue.
- Low-stock/reorder view.
- Item detail and movement ledger.
- Adjustment and consumption dialogs with reason/reference.
- Stock level refresh after mutations.

### 10. Staff and permissions

Required backend contracts:
- Effective permissions and enabled capabilities for the current membership.
- Staff list/detail, invitation/creation, role change and deactivation APIs.
- Technician assignment support.

UI deliverables:
- Staff directory.
- Role and permission-aware actions.
- Team member details and activation state.
- Assignment selectors in job-card/work-order/transfer workflows.
- Access-denied state when backend returns 403.

### 11. Pickup & Drop

Required backend contracts:
- Paginated transfer collection and detail.
- Transfer status history and assignment details.
- OTP/proof/tracking contracts and pricing retrieval.
- Evidence upload contract if proof photos are supported.

UI deliverables:
- Transfer queue with pickup/delivery states.
- Driver assignment and handover checklist.
- OTP request/verification UX.
- Odometer, fuel and condition proof capture.
- Tracking state and customer tracking link.
- Clear handling of expired/invalid OTP and failed location updates.

### 12. Garage settings

Required backend contracts:
- Read and update garage profile, services, capacity, working hours, closures, pickup/drop pricing, tax settings and timezone.
- Capability and permission read models.

UI deliverables:
- Settings grouped into business profile, services/pricing, operating hours, capacity, closures, taxes, pickup/drop and access.
- Load existing values before editing.
- Save state, validation and unsaved-change protection.
- Avoid presenting write-only settings as if their saved value is known.

### 13. Reports

Required backend contracts:
- Server-side date-range and grouping filters.
- Documented metrics for revenue, collections, job-card volume, service mix, technician productivity, inventory usage, booking conversion and no-show/cancellation trends.
- Pagination/export contract for detailed reports.

UI deliverables:
- Date range and comparison controls.
- Charts with definitions and currency units.
- Drill-down from metric to source records.
- Export only when supported by backend.
- Explicit “not available” states for unsupported metrics.

## Shared frontend platform work

- Add a typed API contract module for every new backend DTO; avoid `unknown` for stable domain responses.
- Add reusable data-table, pagination, filter-bar, status badge, detail drawer, confirmation dialog and form-field components.
- Standardize loading skeleton, empty, error, forbidden, stale-data and retry states.
- Add mutation confirmation for destructive or financially consequential actions.
- Add permission/capability-aware navigation and action visibility, while retaining backend enforcement.
- Add accessible labels, keyboard navigation, responsive layouts and clear focus states.
- Add route-level deep links for customer, vehicle, booking, job card, invoice and transfer details.
- Add component/API contract tests and critical workflow tests.
- Add observability for request IDs and safe error diagnostics; never expose tokens or sensitive payloads.

## Integration gates

For each module, do not mark it complete until:
1. The backend endpoint and DTO are verified from source.
2. The UI request/response types match the backend contract.
3. Loading, empty, error, forbidden and mutation states are handled.
4. The user can complete the workflow without manually copying resource IDs.
5. The backend response is reflected in the UI after mutation.
6. Authorization and capability behavior is verified.
7. Relevant build/tests pass.
8. The flow is smoke-tested against a running backend and representative garage account.

## Recommended delivery order

1. Booking collection + booking desk.
2. Dashboard summary + booking/job-card schedule.
3. Customer/vehicle profile editing and vehicle service-history drill-down.
4. Job-card lifecycle workspace and its permission/capability E2E coverage.
5. Add job-card-scoped inspection/estimate/quote read endpoints for durable restoration after a browser refresh.
8. Pickup & Drop.
9. Staff/permissions and settings completeness.
10. Reports and analytics.

## Current backend-dependent blockers

The following are still not implemented in the frontend because the current backend does not expose the required read contracts or the workflow needs a richer UI:
- Date/customer/vehicle/service/source filters for the garage booking collection.
- Garage-wide collections for bookings and quotes, quote GET-by-ID, and garage-wide vehicle-transfer collections.
- Garage-wide transfer collection, transfer status history and saved pickup/drop pricing retrieval.
- Detailed analytics for service mix, technician productivity, inventory usage, booking conversion and no-show trends.
- Effective permission/capability-driven navigation and full role-specific action visibility.

## Operational register filter scope

- Invoice and work-order status filters are sent to the backend and apply across the paginated collection.
- Text search and created-date filters are explicitly scoped to the currently loaded page in the UI. They must not be described as all-record filters.
- Cross-page text/date filtering requires a verified backend query contract. The frontend must not fetch every page and synthesize a client-side register to simulate server-side filtering.
