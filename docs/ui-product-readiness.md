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

## Current work started

### Booking desk

- Improved booking lookup result with customer, vehicle, appointment, service and booking-source context.
- Added multi-service selection to front-desk booking creation; availability is recalculated for the selected service combination.
- Added lifecycle-aware rescheduling controls and kept terminal booking states from showing a reschedule form.
- Connected the dashboard Quick action menu to open create flows for booking, job card and customer.
- Added an explicit product explanation that the garage-wide booking schedule depends on the backend collection API.
- No fake booking rows or summary metrics are shown.

### Dashboard

- Replaced the generic “Not connected to backend yet” panel with actionable links into booking and invoice workflows.
- Removed the inaccurate static “All systems operational” footer text; it now reflects current dashboard sync/backend state.

## UI work required by module

### 1. Dashboard

Required backend contracts:
- Garage dashboard summary with a selected date/range.
- Today's and upcoming booking summaries.
- Job-card counts by status and recent job cards.
- Customer and vehicle counts with explicit total semantics.
- Low-stock summary.
- Revenue collected vs invoice value vs outstanding balance, each with documented definitions.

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

Required backend contracts:
- Paginated garage booking collection with date/status/customer/vehicle/service/source filters.
- Booking summary endpoint.
- Booking detail enriched with customer and vehicle display fields, or stable IDs with supported detail APIs.
- Existing create, status, reschedule and booking-to-job-card actions.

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

Required backend contracts:
- Paginated customer list and customer detail.
- Customer vehicles and vehicle detail/history.
- Customer booking/job-card/invoice history where authorized.
- Search by phone, name, registration number and supported identifiers.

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

Required backend contracts:
- Paginated stock list, item detail and movements.
- Low-stock summary.
- Stock adjustment and work-order/job-card consumption responses.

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
3. Job-card detail and full lifecycle.
4. Customer/vehicle profiles and history.
5. Inspection → estimate/quote → approval.
6. Work order → inventory consumption.
7. Invoice → payment → reconciliation.
8. Pickup & Drop.
9. Staff/permissions and settings completeness.
10. Reports and analytics.

## Current backend-dependent blockers

The frontend must not invent endpoints for these. Re-check backend source after the backend implementation lands:
- Garage-wide booking collection and booking summary.
- Dashboard aggregates.
- Collection/detail APIs for work orders, quotes, invoices, payments and vehicle transfers.
- Read APIs for saved configuration values.
- Report/analytics APIs.
