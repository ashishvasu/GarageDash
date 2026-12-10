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

## Known integration gaps to resolve

- The dashboard needs a bookings collection endpoint; the reviewed `BookingController` exposes detail and mutation routes, but not a list route. Check for a separate query controller before implementation.
- Invoice and payment collection/list endpoints need to be verified; the reviewed `InvoiceController` exposes invoice detail and per-invoice payment routes.
- The current Job Card list requires a `status` query parameter. The UI must support the backend's canonical statuses and pagination rather than assume one unfiltered list.
- The older integration guide and current authentication implementation need documentation reconciliation in the backend repository. GarageDash will follow the code until the backend docs are updated.

## Current frontend state (feat/garagedash-live-api)

Implemented live UI/API flows:
- Authentication/session restoration and garage profile loading.
- Dashboard job-card totals (using backend page totals), active job-card totals, customer list size and inventory list size.
- Job-card multi-status list with backend pagination, detail, standalone create and allowed status transitions.
- Customer list/create and removal of a customer association from the garage.
- Vehicle list by garage customer, registration and service-history retrieval.
- Inventory list/create and stock adjustments through the backend movement endpoint.
- Staff list/create/deactivation.
- Front-desk booking creation using active garage services and server-calculated availability; booking lookup by ID and status transitions.

The API client also exposes verified contextual methods for inspections, estimates, quotes, work orders, invoices/payments, vehicle transfers and garage configuration. These are not all surfaced as complete UI workflows yet.

Do not represent a contextual detail/mutation API as a collection endpoint. The backend does not currently expose garage-wide list/read models for bookings, work orders, quotes, invoices, payments or vehicle transfers, and does not expose a consolidated dashboard/report summary. Until those contracts exist, keep the relevant screens contextual or show a clear unsupported state. Never synthesize records, counts, revenue or analytics.

Known remaining frontend work:
- Add complete contextual job-card workflows for inspection → estimate/quote → work order → invoice/payment.
- Surface vehicle update/status and customer profile update forms.
- Surface inventory consume/movement history and staff/customer action details cleanly.
- Implement garage settings UI using the available configuration endpoints.
- Add API contract/component tests and verify all actions under each permission/capability combination.
