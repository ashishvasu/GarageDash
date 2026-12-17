# GarageDash API integration notes

This document records implementation findings before live API wiring. The backend repository is the source of truth; re-check controllers and DTOs when implementing each module.

## Authentication: verified implementation

The current backend code contradicts the older paragraph in `docs/frontend-integration-guide.md` that says no general HTTP authentication is enforced.

Verified in `SecurityConfig`, `AuthController`, `JwtTokenService` and `AuthTokenCookieService`:

- The security filter chain is stateless and requires authentication for every route except configured public matchers.
- Requests use a Bearer JWT access token.
- `POST /api/v1/auth/login` accepts `identifier` and `password`, returns `accessToken`, `tokenType` and `expiresInSeconds`.
- Login also sets an HttpOnly refresh-token cookie. The cookie is scoped to `/api/v1/auth`, uses SameSite=Strict, and has a 30-day lifetime. Its Secure flag is configuration-driven.
- `POST /api/v1/auth/refresh` rotates the refresh token and returns a new access token.
- `POST /api/v1/auth/logout` revokes the refresh token and current access token, then clears the cookie.
- Access tokens currently expire after 15 minutes.
- JWT claims include subject/userId, roles, permissions, garageIds and, for linked customer accounts, customerId.
- CORS credentials are enabled; allowed origins are configuration-driven.

Implementation requirement: use an in-memory access-token session and `credentials: 'include'` for auth requests. Do not store access or refresh tokens in localStorage, sessionStorage or URLs. On 401, attempt one refresh and retry the original request once; if refresh fails, clear the session and route to login. On 403, show an access-denied state and do not retry.

## Authorization model

- Garage access requires the user's active membership in the selected garage plus the relevant permission.
- Role priority is not a substitute for feature permissions.
- Effective permissions are carried in the JWT, while controller checks also enforce garage membership and resource scope.
- Garage capabilities are separate from permissions. A feature may require both.
- The backend remains authoritative for every action and state transition.
- Keep the selected `garageId` explicit in every staff-facing route and request.

## Confirmed controller examples

| Feature | Verified route / behavior |
| --- | --- |
| Login | `POST /api/v1/auth/login` |
| Refresh | `POST /api/v1/auth/refresh` |
| Logout | `POST /api/v1/auth/logout` |
| Garage capabilities | `GET /api/v1/garages/{garageId}/capabilities` |
| Job-card list | `GET /api/v1/garages/{garageId}/job-cards?status={JobCardStatus}&page=0&size={n}` |
| Job-card detail | `GET /api/v1/garages/{garageId}/job-cards/{jobCardId}` |
| Job-card create | `POST /api/v1/garages/{garageId}/bookings/{bookingId}/job-card` or standalone `POST /api/v1/garages/{garageId}/job-cards` |
| Job-card status | `POST /api/v1/garages/{garageId}/job-cards/{jobCardId}/status` |
| Booking detail | `GET /api/v1/garages/{garageId}/bookings/{bookingId}` |
| Booking status | `POST /api/v1/garages/{garageId}/bookings/{bookingId}/status` |
| Invoice detail | `GET /api/v1/garages/{garageId}/invoices/{invoiceId}` |
| Create invoice | `POST /api/v1/garages/{garageId}/job-cards/{jobCardId}/invoice` |
| Issue invoice | `POST /api/v1/garages/{garageId}/invoices/{invoiceId}/issue` |
| Record payment | `POST /api/v1/garages/{garageId}/invoices/{invoiceId}/payments` with an `Idempotency-Key` header |

## Before each module is wired

1. Verify collection/list endpoints, filters, pagination and DTOs from the current controller source.
2. Verify the required permission and garage capability from `@PreAuthorize` and service guards.
3. Verify state transitions and conflict responses.
4. Add typed request/response contracts and API tests.
5. Replace sample data only after the end-to-end flow is verified.

## Verified reporting and configuration contracts (backend PR #162)

- `GET /api/v1/garages/{garageId}/dashboard/summary` returns dashboard summary metrics.
- `GET /api/v1/garages/{garageId}/dashboard/revenue?from={date}&to={date}` returns server-calculated revenue, collected, outstanding and invoice counts for inclusive calendar dates in Asia/Kolkata.
- `GET /api/v1/garages/{garageId}/dashboard/revenue/transactions?from={date}&to={date}&page=0&size=20` returns a paginated invoice-level drill-down with customer summary and individual payments. Optional `paymentStatus` values are `PAID`, `PARTIALLY_PAID` and `UNPAID`.
- `GET /api/v1/garages/{garageId}/invoices` and `GET /api/v1/garages/{garageId}/work-orders` support pagination, status, search and inclusive `fromDate`/`toDate` filters.
- `GET /api/v1/garages/{garageId}/configuration/capacity` reads configured service-bay capacity. A garage without configured capacity returns the backend's not-configured response.
- `GET /api/v1/garages/{garageId}/configuration/working-hours` returns all weekdays; unconfigured days are represented as closed and are not persisted by the read.
- `GET /api/v1/garages/{garageId}/configuration/closures` returns configured closure dates.
- Quote GET-by-ID, garage-wide transfer list and pickup/drop pricing read are still not available in the verified contracts. The garage booking list is available with pagination and status filtering; date/customer/vehicle/service/source filters are not exposed.

## Current frontend state (feat/garagedash-live-api)

### Live garage workflows now surfaced in the UI

- Authentication: login, refresh-cookie restoration, one refresh attempt after 401, logout and expired-session routing.
- Garage workspace: garage profile and capability retrieval; profile update, capability toggles, service configuration, service activation, service-bay capacity, working hours and closure creation.
- Dashboard and reports: live dashboard summary and revenue aggregates, plus a paginated invoice-level revenue drill-down with payment details. Amounts are converted from paise to INR at the UI boundary.
- Bookings: paginated garage-wide list with status filtering; staff front-desk create using configured services and availability slots; lookup by ID; confirm/cancel/complete/no-show; reschedule; create a job card from a confirmed booking.
- Job cards: multi-status paginated list, detail, standalone create, create from booking, diagnosis/work-performed/technician-note update and allowed status transitions.
- Inspections: create, retrieve, add/update checklist findings and complete.
- Estimates: create, retrieve, add/update/delete line items and send/approve/reject/cancel.
- Quotes: create from inspection findings and configured services, add items, send and cancel. Backend currently has no quote GET-by-ID endpoint.
- Work orders: create, retrieve, map quote/estimate items, add items, complete items and transition status.
- Invoices and payments: create/retrieve/issue/cancel invoice; record idempotent offline payment and retrieve payments for an invoice.
- Customers: list, create, retrieve, update and remove garage association.
- Vehicles: list by garage customer, create, retrieve, update, activate/deactivate and retrieve service history.
- Inventory: list, low-stock endpoint, create, adjust, consume against a job card and retrieve movement history.
- Staff: list, create membership and deactivate membership.
- Pickup & Drop: configure pricing; create/retrieve/list transfers by job card; transition status; assign pickup/delivery person; request/verify OTP; record proof; start/stop tracking; submit driver location and read public tracking view.

### Backend collection/read-model gaps (do not fabricate)

The current backend still does not expose garage-wide collection endpoints for quotes or vehicle transfers; quote has no GET-by-ID endpoint, and pickup/drop pricing has no verified read endpoint. Invoice and work-order collections and dashboard revenue reports are available. Capacity, working hours and closure read endpoints are available and are now hydrated by Settings. The UI must continue to use contextual IDs and explicit unavailable states for the remaining unsupported collections.

### Backend endpoints outside GarageDash staff scope

Customer-only booking/quote/estimate/invoice/transfer-intent and platform-fee flows, public discovery, account registration/OAuth, webhook callbacks and platform administration endpoints are not garage-staff dashboard workflows. They should be integrated into the customer app or platform/admin surface rather than exposed indiscriminately in GarageDash.

### Verification requirements

- Keep all amounts in paise where the backend contracts use integer minor units.
- Preserve Idempotency-Key on invoice payment writes.
- Respect backend permission and capability guards; a visible control does not imply the current user is authorized.
- Do not retry 403. Retry a 401 at most once after refresh. Show 429 and Retry-After to the user.
- Do not create fake rows, totals or analytics to fill absent collection endpoints.
- Verify the production build and test each flow with a garage account that has the required permissions and enabled capabilities.
Known remaining frontend work:
- Complete the contextual job-card workflow from inspection through estimate/quote, work order, invoice and payment, with durable links and refreshed server state.
- Surface vehicle update/status and customer profile update forms consistently.
- Improve inventory consume/movement history and staff/customer action details.
- Add calendar/query-state support for bookings without inventing unsupported server-side filters.
- Add API contract/component tests and verify actions under each permission/capability combination.
- Complete live browser smoke tests against representative garage accounts.
