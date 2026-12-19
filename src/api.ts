const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

export class ApiError extends Error { constructor(message: string, readonly status: number) { super(message); this.name = 'ApiError' } }

export type AuthSession = { accessToken: string; tokenType: string; expiresInSeconds: number }
export type JwtClaims = { sub: string; userId?: string; customerId?: string; garageIds?: string[]; roles?: string[]; permissions?: string[]; exp?: number }

let accessToken: string | null = null
let refreshPromise: Promise<boolean> | null = null
let sessionExpiredHandler: (() => void) | null = null
const GET_CACHE_TTL_MS = 1_500
const getRequestCache = new Map<string, { expiresAt: number; promise: Promise<unknown> }>()

function clearGetRequestCache() { getRequestCache.clear() }

export function setSessionExpiredHandler(handler: (() => void) | null) { sessionExpiredHandler = handler }
export function setAccessToken(token: string | null) {
  if (accessToken !== token) clearGetRequestCache()
  accessToken = token
}
export function getAccessToken() { return accessToken }
export function getApiBaseUrl() { return API_BASE_URL }

export function decodeAccessToken(token: string): JwtClaims {
  const payload = token.split('.')[1]
  if (!payload) throw new Error('Invalid access token returned by server')
  const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
  return JSON.parse(decodeURIComponent(Array.from(atob(normalized), c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''))) as JwtClaims
}

async function refreshAccessToken(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/api/v1/auth/refresh`, { method: 'POST', credentials: 'include' })
      .then(async response => {
        if (!response.ok) return false
        const session = await response.json() as AuthSession
        setAccessToken(session.accessToken)
        return true
      })
      .catch(() => false)
      .finally(() => { refreshPromise = null })
  }
  return refreshPromise
}

async function performApiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!API_BASE_URL) throw new Error('VITE_API_BASE_URL is missing. Set it in .env.local and restart Vite.')
  const method = (init.method || 'GET').toUpperCase()
  if (method !== 'GET') clearGetRequestCache()
  const send = () => {
    const headers = new Headers(init.headers)
    if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
    if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
    return fetch(`${API_BASE_URL}${path}`, { ...init, headers, credentials: 'include' })
  }
  let response = await send()
  if (response.status === 401 && !path.startsWith('/api/v1/auth/')) {
    if (await refreshAccessToken()) response = await send()
    else {
      setAccessToken(null)
      sessionExpiredHandler?.()
    }
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { message?: string; error?: string } | null
    const retryAfter = response.headers.get('Retry-After')
    const rateLimitHint = response.status === 429 && retryAfter ? ` Please retry in ${retryAfter} seconds.` : ''
    const message = response.status === 403
      ? 'You do not have permission to perform this action.'
      : (payload?.message || payload?.error || `Request failed (${response.status})`) + rateLimitHint
    throw new ApiError(message, response.status)
  }
  if (response.status === 204) return undefined as T
  const result = await response.json() as T
  if (method !== 'GET') clearGetRequestCache()
  return result
}

export function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method || 'GET').toUpperCase()
  if (method !== 'GET') return performApiRequest<T>(path, init)

  const cached = getRequestCache.get(path)
  if (cached && cached.expiresAt > Date.now()) return cached.promise as Promise<T>
  if (cached) getRequestCache.delete(path)

  const promise = performApiRequest<T>(path, init)
  getRequestCache.set(path, { expiresAt: Date.now() + GET_CACHE_TTL_MS, promise })
  promise.catch(() => {
    if (getRequestCache.get(path)?.promise === promise) getRequestCache.delete(path)
  })
  return promise
}

export async function loginWithGoogle(idToken: string, phone?: string) {
  const session = await apiRequest<AuthSession>('/api/v1/auth/oauth/google', {
    method: 'POST',
    body: JSON.stringify({ idToken, ...(phone ? { phone } : {}) }),
  })
  setAccessToken(session.accessToken)
  return decodeAccessToken(session.accessToken)
}

export async function login(identifier: string, password: string) {
  const session = await apiRequest<AuthSession>('/api/v1/auth/login', { method: 'POST', body: JSON.stringify({ identifier, password }) })
  setAccessToken(session.accessToken)
  return decodeAccessToken(session.accessToken)
}

export async function restoreSession(): Promise<JwtClaims | null> {
  if (!API_BASE_URL) return null
  const ok = await refreshAccessToken()
  return ok && accessToken ? decodeAccessToken(accessToken) : null
}

export async function logout() {
  try { if (accessToken) await apiRequest<void>('/api/v1/auth/logout', { method: 'POST' }) }
  finally { setAccessToken(null) }
}

export type Garage = { id: string; name: string; phone?: string; email?: string; addressLine1?: string; addressLine2?: string; city?: string; state?: string; pincode?: string; active: boolean }
export type Capability = { key: string; name: string; description?: string; enabled: boolean }
export type JobCard = { id: string; garageId: string; bookingId?: string; customerId: string; vehicleId: string; status: 'OPEN'|'IN_PROGRESS'|'READY_FOR_DELIVERY'|'CLOSED'|'CANCELLED'; odometerReading?: number; reportedIssue?: string; diagnosis?: string; workPerformed?: string; technicianNotes?: string; createdAt: string; updatedAt: string }
export type Page<T> = { content: T[]; page?: number; number?: number; size: number; totalElements: number; totalPages: number; hasNext?: boolean; last?: boolean; first?: boolean }
export type DashboardSummary = { totalJobCards: number; activeJobCards: number; todaysBookings: number; upcomingBookings: number; pendingBookingRequests: number; totalCustomers: number; totalVehiclesServiced: number; revenueCollected: number; outstandingPayments: number; pendingInvoices: number; lowStockInventory: number; asOfDate: string }
export type DashboardRevenue = { fromDate: string; toDate: string; totalRevenue: number; totalCollected: number; outstanding: number; invoiceCount: number; paidInvoiceCount: number }
export type RevenueTransaction = {
  invoiceId: string
  jobCardId: string
  customer: { id: string; name: string; phone?: string }
  invoiceDate: string
  status: string
  invoiceTotal: number
  amountCollected: number
  outstandingAmount: number
  payments: { id: string; amount: number; method: string; reference?: string; paidAt: string }[]
}
export type GarageCapacity = { id: string; serviceBays: number }
export type GarageClosure = { id: string; closureDate: string; reason?: string }
export type Invoice = { id: string; garageId: string; jobCardId: string; quoteId?: string; status: 'DRAFT'|'ISSUED'|'PARTIALLY_PAID'|'PAID'|'CANCELLED'; subtotal: number; discount: number; tax: number; pickupDropCharges: number; total: number; amountPaid: number; notes?: string; createdAt: string; updatedAt: string }
export type InvoicePayment = { id: string; invoiceId: string; amount: number; method: string; reference?: string; paidAt: string }
export type WorkOrderItem = { id: string; workOrderId: string; estimateItemId?: string; quoteItemId?: string; type: 'LABOUR'|'PART'|'SERVICE'|'OTHER'; description: string; stockItemId?: string; plannedQuantity: number; actualQuantity: number; unitPrice: number; discount: number; tax: number; technicianNotes?: string; completedAt?: string }
export type WorkOrder = { id: string; garageId: string; jobCardId: string; estimateId?: string; quoteId?: string; status: 'OPEN'|'IN_PROGRESS'|'ON_HOLD'|'COMPLETED'|'CANCELLED'; notes?: string; items: WorkOrderItem[]; createdAt: string; updatedAt: string }

export type DashboardJobCard = { id: string; customerName: string; vehicleRegistration: string; status: string; createdAt: string }
export type DashboardBooking = { id: string; customerName: string; vehicleRegistration: string; serviceType: string; startTime: string; status: string }
export type Customer = { id: string; name: string; phone?: string; email?: string }
export type Vehicle = { id: string; customerId: string; registrationNumber: string; make: string; model: string; variant?: string; manufacturingYear?: number; fuelType?: string; vin?: string; odometerReading: number; active: boolean; vehicleType?: string }
export type StockItem = { id: string; garageId: string; sku: string; name: string; brand?: string; category?: string; unitPrice: number; quantityOnHand: number; reorderLevel: number; active: boolean }
export type GarageUser = { id: string; userId: string; garageId: string; name: string; phone: string; email?: string; role: string; active: boolean }
export type BookingStatus = 'REQUESTED'|'CONFIRMED'|'RESCHEDULED'|'CANCELLED'|'COMPLETED'|'NO_SHOW'
export type GarageServiceType = 'GENERAL_SERVICE'|'BRAKE'|'AC'|'TYRE'|'BATTERY'|'ENGINE'|'ELECTRICAL'|'DENTING_PAINTING'|'ROADSIDE_ASSISTANCE'
export type Booking = { id: string; garageId: string; customerId: string; vehicleId: string; serviceTypes: GarageServiceType[]; startTime: string; endTime: string; status: BookingStatus; bookingSource: 'CUSTOMER'|'GARAGE_STAFF'; customerNote?: string; pickupDropIntentId?: string }
export type AvailabilitySlot = { startTime: string; endTime: string; durationMinutes: number; serviceTypes: GarageServiceType[] }
export type CustomerWriteRequest = { name: string; phone: string; email?: string; address?: { addressLine?: string; city?: string; state?: string; pincode?: string } }
export type VehicleWriteRequest = { registrationNumber: string; make: string; model: string; variant?: string; manufacturingYear?: number; fuelType?: string; vin?: string; odometerReading: number; vehicleType?: 'CAR'|'BIKE' }
export type StockMovement = { id: string; stockItemId: string; type: string; quantity: number; referenceId?: string; note?: string }
export type GarageService = { id: string; serviceType: GarageServiceType; category: string; displayName: string; durationMinutes: number; basePrice: number; active: boolean }
export type WorkingHour = { day: string; openTime?: string; closeTime?: string; closed: boolean }

export const garageApi = {
  garage: (id: string) => apiRequest<Garage>(`/api/v1/garages/${id}`),
  dashboardSummary: (id: string, date?: string) => apiRequest<DashboardSummary>(`/api/v1/garages/${id}/dashboard/summary${date ? `?date=${date}` : ''}`),
  dashboardRevenue: (id: string, from: string, to: string) => apiRequest<DashboardRevenue>(`/api/v1/garages/${id}/dashboard/revenue?from=${from}&to=${to}`),
  revenueTransactions: (id: string, from: string, to: string, page = 0, size = 20, paymentStatus?: string) => {
    const params = new URLSearchParams({ from, to, page: String(page), size: String(size) })
    if (paymentStatus && paymentStatus !== 'ALL') params.set('paymentStatus', paymentStatus)
    return apiRequest<Page<RevenueTransaction>>(`/api/v1/garages/${id}/dashboard/revenue/transactions?${params.toString()}`)
  },
  dashboardRecentBookings: (id: string, limit = 8) => apiRequest<{ bookings: DashboardBooking[] }>(`/api/v1/garages/${id}/dashboard/recent-bookings?limit=${limit}`),
  dashboardRecentJobCards: (id: string, limit = 8) => apiRequest<{ jobCards: DashboardJobCard[] }>(`/api/v1/garages/${id}/dashboard/recent-job-cards?limit=${limit}`),
  capabilities: (id: string) => apiRequest<Capability[]>(`/api/v1/garages/${id}/capabilities`),
  jobCards: (id: string, statuses?: JobCard['status'][] | JobCard['status'], page = 0, size = 50, customerId?: string, vehicleId?: string) => {
    const params = new URLSearchParams({ page: String(page), size: String(size) })
    if (Array.isArray(statuses)) statuses.forEach(status => params.append('statuses', status))
    else if (statuses) params.set('status', statuses)
    if (customerId) params.set('customerId', customerId)
    if (vehicleId) params.set('vehicleId', vehicleId)
    return apiRequest<Page<JobCard>>(`/api/v1/garages/${id}/job-cards?${params.toString()}`)
  },
  customers: (id: string, page = 0, size = 20, search = '') => { const params = new URLSearchParams({ page: String(page), size: String(size) }); if (search.trim()) params.set(/^\+?[\d\s()-]+$/.test(search.trim()) ? 'phone' : 'name', search.trim()); return apiRequest<Customer[]>(`/api/v1/garages/${id}/customers?${params.toString()}`) },
  customer: (garageId: string, customerId: string) => apiRequest<Customer>(`/api/v1/garages/${garageId}/customers/${customerId}`),
  inventory: (id: string, page = 0, size = 20) => apiRequest<Page<StockItem>>(`/api/v1/garages/${id}/inventory/items?page=${page}&size=${size}`),
  lowStock: (id: string) => apiRequest<StockItem[]>(`/api/v1/garages/${id}/inventory/low-stock`),
  staff: (id: string) => apiRequest<GarageUser[]>(`/api/v1/garages/${id}/users`),
  createJobCard: (garageId: string, request: { customerId: string; vehicleId: string; odometerReading?: number; reportedIssue?: string }) => apiRequest<JobCard>(`/api/v1/garages/${garageId}/job-cards`, { method: 'POST', body: JSON.stringify(request) }),
  createJobCardFromBooking: (garageId: string, bookingId: string, request: { odometerReading?: number; reportedIssue?: string }) => apiRequest<JobCard>(`/api/v1/garages/${garageId}/bookings/${bookingId}/job-card`, { method: 'POST', body: JSON.stringify(request) }),
  jobCard: (garageId: string, jobCardId: string) => apiRequest<JobCard>(`/api/v1/garages/${garageId}/job-cards/${jobCardId}`),
  updateJobCard: (garageId: string, jobCardId: string, request: { odometerReading?: number; reportedIssue?: string; diagnosis?: string; workPerformed?: string; technicianNotes?: string }) => apiRequest<JobCard>(`/api/v1/garages/${garageId}/job-cards/${jobCardId}`, { method: 'PUT', body: JSON.stringify(request) }),
  updateJobCardStatus: (garageId: string, jobCardId: string, status: JobCard['status']) => apiRequest<JobCard>(`/api/v1/garages/${garageId}/job-cards/${jobCardId}/status`, { method: 'POST', body: JSON.stringify({ status }) }),
  vehicles: (garageId: string, customerId: string) => apiRequest<Vehicle[]>(`/api/v1/garages/${garageId}/customers/${customerId}/vehicles`),
  vehicle: (garageId: string, customerId: string, vehicleId: string) => apiRequest<Vehicle>(`/api/v1/garages/${garageId}/customers/${customerId}/vehicles/${vehicleId}`),
  createBooking: (garageId: string, request: { customerId: string; vehicleId: string; serviceTypes: GarageServiceType[]; startTime: string; customerNote?: string }) => apiRequest<Booking>(`/api/v1/garages/${garageId}/bookings/front-desk`, { method: 'POST', body: JSON.stringify(request) }),
  bookings: (garageId: string, status?: BookingStatus, page = 0, size = 20) => { const params = new URLSearchParams({ page: String(page), size: String(size) }); if (status) params.set('status', status); return apiRequest<Page<Booking>>(`/api/v1/garages/${garageId}/bookings?${params.toString()}`) },
  booking: (garageId: string, bookingId: string) => apiRequest<Booking>(`/api/v1/garages/${garageId}/bookings/${bookingId}`),
  updateBookingStatus: (garageId: string, bookingId: string, status: BookingStatus) => apiRequest<Booking>(`/api/v1/garages/${garageId}/bookings/${bookingId}/status`, { method: 'POST', body: JSON.stringify({ status }) }),
  rescheduleBooking: (garageId: string, bookingId: string, startTime: string) => apiRequest<Booking>(`/api/v1/garages/${garageId}/bookings/${bookingId}/reschedule`, { method: 'POST', body: JSON.stringify({ startTime }) }),
  availability: (garageId: string, date: string, serviceTypes: GarageServiceType[], slotIntervalMinutes = 30) => {
    const params = new URLSearchParams({ date, slotIntervalMinutes: String(slotIntervalMinutes) })
    serviceTypes.forEach(type => params.append('serviceTypes', type))
    return apiRequest<AvailabilitySlot[]>(`/api/v1/garages/${garageId}/availability/slots?${params.toString()}`)
  },
  createCustomer: (garageId: string, request: CustomerWriteRequest) => apiRequest<Customer>(`/api/v1/garages/${garageId}/customers`, { method: 'POST', body: JSON.stringify(request) }),
  updateCustomer: (garageId: string, customerId: string, request: CustomerWriteRequest) => apiRequest<Customer>(`/api/v1/garages/${garageId}/customers/${customerId}`, { method: 'PUT', body: JSON.stringify(request) }),
  removeCustomer: (garageId: string, customerId: string) => apiRequest<void>(`/api/v1/garages/${garageId}/customers/${customerId}`, { method: 'DELETE' }),
  createVehicle: (garageId: string, customerId: string, request: VehicleWriteRequest) => apiRequest<Vehicle>(`/api/v1/garages/${garageId}/customers/${customerId}/vehicles`, { method: 'POST', body: JSON.stringify(request) }),
  updateVehicle: (garageId: string, customerId: string, vehicleId: string, request: VehicleWriteRequest) => apiRequest<Vehicle>(`/api/v1/garages/${garageId}/customers/${customerId}/vehicles/${vehicleId}`, { method: 'PUT', body: JSON.stringify(request) }),
  setVehicleActive: (garageId: string, customerId: string, vehicleId: string, active: boolean) => apiRequest<Vehicle>(`/api/v1/garages/${garageId}/customers/${customerId}/vehicles/${vehicleId}/status`, { method: 'PATCH', body: JSON.stringify({ active }) }),
  vehicleHistory: (garageId: string, customerId: string, vehicleId: string) => apiRequest<unknown[]>(`/api/v1/garages/${garageId}/customers/${customerId}/vehicles/${vehicleId}/service-history`),
  createStaff: (garageId: string, request: { name: string; phone: string; email?: string; role: string }) => apiRequest<GarageUser>(`/api/v1/garages/${garageId}/users`, { method: 'POST', body: JSON.stringify(request) }),
  deactivateStaff: (garageId: string, userId: string) => apiRequest<void>(`/api/v1/garages/${garageId}/users/${userId}`, { method: 'DELETE' }),
  createInventoryItem: (garageId: string, request: { sku: string; name: string; brand?: string; category?: string; unitPrice: number; quantity: number; reorderLevel: number }) => apiRequest<StockItem>(`/api/v1/garages/${garageId}/inventory/items`, { method: 'POST', body: JSON.stringify(request) }),
  adjustInventory: (garageId: string, itemId: string, request: { quantity: number; type: 'PURCHASE'|'ADJUSTMENT_IN'|'ADJUSTMENT_OUT'|'RETURN'; referenceId?: string; note?: string }) => apiRequest<StockItem>(`/api/v1/garages/${garageId}/inventory/items/${itemId}/adjust`, { method: 'POST', body: JSON.stringify(request) }),
  consumeInventory: (garageId: string, itemId: string, request: { quantity: number; jobCardId: string; note?: string }) => apiRequest<StockItem>(`/api/v1/garages/${garageId}/inventory/items/${itemId}/consume`, { method: 'POST', body: JSON.stringify(request) }),
  inventoryMovements: (garageId: string, itemId: string) => apiRequest<StockMovement[]>(`/api/v1/garages/${garageId}/inventory/items/${itemId}/movements`),
  garageServices: (garageId: string, activeOnly = true) => apiRequest<GarageService[]>(`/api/v1/garages/${garageId}/configuration/services?activeOnly=${activeOnly}`),
  saveGarageService: (garageId: string, serviceType: GarageServiceType, request: { category: string; displayName: string; durationMinutes: number; basePrice: number; active: boolean }) => apiRequest<GarageService>(`/api/v1/garages/${garageId}/configuration/services/${serviceType}`, { method: 'PUT', body: JSON.stringify(request) }),
  setGarageServiceActive: (garageId: string, serviceType: GarageServiceType, active: boolean) => apiRequest<GarageService>(`/api/v1/garages/${garageId}/configuration/services/${serviceType}/status`, { method: 'PATCH', body: JSON.stringify({ active }) }),
  garageCapacity: (garageId: string) => apiRequest<GarageCapacity>(`/api/v1/garages/${garageId}/configuration/capacity`),
  setGarageCapacity: (garageId: string, serviceBays: number) => apiRequest<GarageCapacity>(`/api/v1/garages/${garageId}/configuration/capacity`, { method: 'PUT', body: JSON.stringify({ serviceBays }) }),
  workingHours: (garageId: string) => apiRequest<WorkingHour[]>(`/api/v1/garages/${garageId}/configuration/working-hours`),
  garageClosures: (garageId: string) => apiRequest<GarageClosure[]>(`/api/v1/garages/${garageId}/configuration/closures`),
  setWorkingHours: (garageId: string, day: string, request: { openTime?: string; closeTime?: string; closed: boolean }) => apiRequest<WorkingHour>(`/api/v1/garages/${garageId}/configuration/working-hours/${day}`, { method: 'PUT', body: JSON.stringify(request) }),
  addGarageClosure: (garageId: string, request: { closureDate: string; reason?: string }) => apiRequest<{ id: string; closureDate: string; reason?: string }>(`/api/v1/garages/${garageId}/configuration/closures`, { method: 'POST', body: JSON.stringify(request) }),
  updateGarage: (garageId: string, request: Partial<Pick<Garage, 'name'|'phone'|'email'|'addressLine1'|'addressLine2'|'city'|'state'|'pincode'>>) => apiRequest<Garage>(`/api/v1/garages/${garageId}`, { method: 'PATCH', body: JSON.stringify(request) }),
  createInspection: (garageId: string, jobCardId: string, overallNotes?: string) => apiRequest<unknown>(`/api/v1/garages/${garageId}/job-cards/${jobCardId}/inspection`, { method: 'POST', body: JSON.stringify({ overallNotes }) }),
  inspection: (garageId: string, inspectionId: string) => apiRequest<unknown>(`/api/v1/garages/${garageId}/inspections/${inspectionId}`),
  addInspectionItems: (garageId: string, inspectionId: string, items: unknown[]) => apiRequest<unknown[]>(`/api/v1/garages/${garageId}/inspections/${inspectionId}/items`, { method: 'POST', body: JSON.stringify(items) }),
  updateInspectionItem: (garageId: string, inspectionId: string, itemId: string, request: unknown) => apiRequest<unknown>(`/api/v1/garages/${garageId}/inspections/${inspectionId}/items/${itemId}`, { method: 'PUT', body: JSON.stringify(request) }),
  completeInspection: (garageId: string, inspectionId: string) => apiRequest<unknown>(`/api/v1/garages/${garageId}/inspections/${inspectionId}/complete`, { method: 'POST' }),
  createEstimate: (garageId: string, jobCardId: string, notes?: string) => apiRequest<unknown>(`/api/v1/garages/${garageId}/job-cards/${jobCardId}/estimate`, { method: 'POST', body: JSON.stringify({ notes }) }),
  estimate: (garageId: string, estimateId: string) => apiRequest<unknown>(`/api/v1/garages/${garageId}/estimates/${estimateId}`),
  addEstimateItem: (garageId: string, estimateId: string, request: unknown) => apiRequest<unknown>(`/api/v1/garages/${garageId}/estimates/${estimateId}/items`, { method: 'POST', body: JSON.stringify(request) }),
  updateEstimateItem: (garageId: string, estimateId: string, itemId: string, request: unknown) => apiRequest<unknown>(`/api/v1/garages/${garageId}/estimates/${estimateId}/items/${itemId}`, { method: 'PUT', body: JSON.stringify(request) }),
  deleteEstimateItem: (garageId: string, estimateId: string, itemId: string) => apiRequest<void>(`/api/v1/garages/${garageId}/estimates/${estimateId}/items/${itemId}`, { method: 'DELETE' }),
  estimateAction: (garageId: string, estimateId: string, action: 'send'|'approve'|'reject'|'cancel') => apiRequest<unknown>(`/api/v1/garages/${garageId}/estimates/${estimateId}/${action}`, { method: 'POST' }),
  createQuote: (garageId: string, jobCardId: string, request: unknown) => apiRequest<unknown>(`/api/v1/garages/${garageId}/job-cards/${jobCardId}/quote`, { method: 'POST', body: JSON.stringify(request) }),
  addQuoteItem: (garageId: string, quoteId: string, request: unknown) => apiRequest<unknown>(`/api/v1/garages/${garageId}/quotes/${quoteId}/items`, { method: 'POST', body: JSON.stringify(request) }),
  quoteAction: (garageId: string, quoteId: string, action: 'send'|'cancel') => apiRequest<unknown>(`/api/v1/garages/${garageId}/quotes/${quoteId}/${action}`, { method: 'POST' }),
  createWorkOrder: (garageId: string, jobCardId: string) => apiRequest<WorkOrder>(`/api/v1/garages/${garageId}/job-cards/${jobCardId}/work-order`, { method: 'POST' }),
  workOrder: (garageId: string, workOrderId: string) => apiRequest<WorkOrder>(`/api/v1/garages/${garageId}/work-orders/${workOrderId}`),
  mapWorkOrderQuote: (garageId: string, workOrderId: string) => apiRequest<unknown[]>(`/api/v1/garages/${garageId}/work-orders/${workOrderId}/map-quote`, { method: 'POST' }),
  mapWorkOrderEstimate: (garageId: string, workOrderId: string) => apiRequest<unknown[]>(`/api/v1/garages/${garageId}/work-orders/${workOrderId}/map-estimate`, { method: 'POST' }),
  addWorkOrderItem: (garageId: string, workOrderId: string, request: unknown) => apiRequest<unknown>(`/api/v1/garages/${garageId}/work-orders/${workOrderId}/items`, { method: 'POST', body: JSON.stringify(request) }),
  completeWorkOrderItem: (garageId: string, workOrderId: string, itemId: string, request: unknown) => apiRequest<unknown>(`/api/v1/garages/${garageId}/work-orders/${workOrderId}/items/${itemId}/complete`, { method: 'POST', body: JSON.stringify(request) }),
  transitionWorkOrder: (garageId: string, workOrderId: string, status: string) => apiRequest<unknown>(`/api/v1/garages/${garageId}/work-orders/${workOrderId}/transition`, { method: 'POST', body: JSON.stringify({ status }) }),
  invoices: (garageId: string, status?: Invoice['status'], page = 0, size = 20, search?: string) => { const params = new URLSearchParams({ page: String(page), size: String(size) }); if (status) params.set('status', status); if (search?.trim()) params.set('search', search.trim()); return apiRequest<Page<Invoice>>(`/api/v1/garages/${garageId}/invoices?${params.toString()}`) },
  workOrders: (garageId: string, status?: WorkOrder['status'], page = 0, size = 20, search?: string) => { const params = new URLSearchParams({ page: String(page), size: String(size) }); if (status) params.set('status', status); if (search?.trim()) params.set('search', search.trim()); return apiRequest<Page<WorkOrder>>(`/api/v1/garages/${garageId}/work-orders?${params.toString()}`) },
  createInvoice: (garageId: string, jobCardId: string, notes?: string) => apiRequest<Invoice>(`/api/v1/garages/${garageId}/job-cards/${jobCardId}/invoice`, { method: 'POST', body: JSON.stringify({ notes }) }),
  invoice: (garageId: string, invoiceId: string) => apiRequest<Invoice>(`/api/v1/garages/${garageId}/invoices/${invoiceId}`),
  issueInvoice: (garageId: string, invoiceId: string) => apiRequest<Invoice>(`/api/v1/garages/${garageId}/invoices/${invoiceId}/issue`, { method: 'POST' }),
  recordInvoicePayment: (garageId: string, invoiceId: string, idempotencyKey: string, request: { amount: number; method: 'CASH'|'UPI'|'CARD'|'BANK_TRANSFER'; reference?: string }) => apiRequest<InvoicePayment>(`/api/v1/garages/${garageId}/invoices/${invoiceId}/payments`, { method: 'POST', headers: { 'Idempotency-Key': idempotencyKey }, body: JSON.stringify(request) }),
  invoicePayments: (garageId: string, invoiceId: string) => apiRequest<InvoicePayment[]>(`/api/v1/garages/${garageId}/invoices/${invoiceId}/payments`),
  cancelInvoice: (garageId: string, invoiceId: string) => apiRequest<Invoice>(`/api/v1/garages/${garageId}/invoices/${invoiceId}/cancel`, { method: 'POST' }),
  savePickupDropPricing: (garageId: string, request: { pickupEnabled: boolean; dropEnabled: boolean; baseFee: number; includedKm: number; perKmFee: number }) => apiRequest<unknown>(`/api/v1/garages/${garageId}/pickup-drop/pricing`, { method: 'PUT', body: JSON.stringify(request) }),
  setCapabilities: (garageId: string, updates: Record<string, { enabled: boolean }>) => apiRequest<Capability[]>(`/api/v1/garages/${garageId}/capabilities`, { method: 'PATCH', body: JSON.stringify(updates) }),
  recordTransferProof: (garageId: string, transferId: string, request: { type: 'PICKUP'|'DELIVERY'; odometer?: number; fuelLevel?: string; conditionNotes?: string; evidenceUrl?: string }) => apiRequest<unknown>(`/api/v1/garages/${garageId}/vehicle-transfers/${transferId}/proof`, { method: 'POST', body: JSON.stringify(request) }),
  requestTransferOtp: (garageId: string, transferId: string, purpose: 'PICKUP'|'DELIVERY'|'CUSTOMER_REGISTRATION') => apiRequest<void>(`/api/v1/garages/${garageId}/vehicle-transfers/${transferId}/otp/request`, { method: 'POST', body: JSON.stringify({ purpose }) }),
  verifyTransferOtp: (garageId: string, transferId: string, purpose: 'PICKUP'|'DELIVERY'|'CUSTOMER_REGISTRATION', otp: string) => apiRequest<void>(`/api/v1/garages/${garageId}/vehicle-transfers/${transferId}/otp/verify`, { method: 'POST', body: JSON.stringify({ purpose, otp }) }),
  assignTransfer: (garageId: string, transferId: string, personId: string, role: 'PICKUP'|'DELIVERY') => apiRequest<unknown>(`/api/v1/garages/${garageId}/vehicle-transfers/${transferId}/assign`, { method: 'POST', body: JSON.stringify({ personId, role }) }),
  startTransferTracking: (garageId: string, transferId: string, personId: string) => apiRequest<unknown>(`/api/v1/garages/${garageId}/vehicle-transfers/${transferId}/tracking/start?personId=${encodeURIComponent(personId)}`, { method: 'POST' }),
  stopTransferTracking: (garageId: string, transferId: string, personId: string) => apiRequest<void>(`/api/v1/garages/${garageId}/vehicle-transfers/${transferId}/tracking/stop?personId=${encodeURIComponent(personId)}`, { method: 'POST' }),
  updateTransferLocation: (transferId: string, personId: string, trackingToken: string, request: { latitude: number; longitude: number; accuracyMeters?: number; recordedAt?: string }) => apiRequest<void>(`/api/v1/tracking/${transferId}/location?personId=${encodeURIComponent(personId)}`, { method: 'POST', headers: { 'X-Tracking-Token': trackingToken }, body: JSON.stringify(request) }),
  publicTransferTracking: (token: string) => apiRequest<unknown>(`/api/v1/tracking/${encodeURIComponent(token)}`),
  transferByJobCard: (garageId: string, jobCardId: string) => apiRequest<unknown[]>(`/api/v1/garages/${garageId}/job-cards/${jobCardId}/vehicle-transfers`),
  createVehicleTransfer: (garageId: string, jobCardId: string, request: unknown) => apiRequest<unknown>(`/api/v1/garages/${garageId}/job-cards/${jobCardId}/vehicle-transfers`, { method: 'POST', body: JSON.stringify(request) }),
  vehicleTransfer: (garageId: string, transferId: string) => apiRequest<unknown>(`/api/v1/garages/${garageId}/vehicle-transfers/${transferId}`),
  jobCardTransfers: (garageId: string, jobCardId: string) => apiRequest<unknown[]>(`/api/v1/garages/${garageId}/job-cards/${jobCardId}/vehicle-transfers`),
  transitionVehicleTransfer: (garageId: string, transferId: string, request: unknown) => apiRequest<unknown>(`/api/v1/garages/${garageId}/vehicle-transfers/${transferId}/transition`, { method: 'POST', body: JSON.stringify(request) }),
}

export type GarageApplicationStatus = 'DRAFT'|'PENDING_VERIFICATION'|'UNDER_REVIEW'|'VERIFIED'|'REJECTED'
export type GarageApplication = { id: string; customerId: string; name: string; phone: string; email?: string; city?: string; state?: string; status: GarageApplicationStatus; rejectionReason?: string; createdGarageId?: string }
export async function requestCustomerRegistrationOtp(request: { name: string; phone: string; email?: string; password: string }) {
  return apiRequest<{ registrationId: string }>('/api/v1/customers/register/otp', { method: 'POST', body: JSON.stringify({ ...request, email: request.email || undefined }) })
}
export async function verifyCustomerRegistrationOtp(registrationId: string, otp: string) {
  return apiRequest<AuthSession>('/api/v1/customers/register/verify', { method: 'POST', body: JSON.stringify({ registrationId, otp }) })
}
export async function createGarageApplication(request: { name: string; phone: string; email?: string; addressLine1: string; addressLine2?: string; city: string; state: string; pincode: string; latitude?: number; longitude?: number }) {
  return apiRequest<GarageApplication>('/api/v1/customers/me/garage-applications', { method: 'POST', body: JSON.stringify(request) })
}
export async function listGarageApplications() {
  return apiRequest<GarageApplication[]>('/api/v1/customers/me/garage-applications')
}
export async function submitGarageApplicationDocuments(applicationId: string, files: Record<'garageRegistration'|'ownerIdentity'|'addressProof'|'taxDocument', File>) {
  const form = new FormData()
  form.append('garageRegistration', files.garageRegistration)
  form.append('ownerIdentity', files.ownerIdentity)
  form.append('addressProof', files.addressProof)
  form.append('taxDocument', files.taxDocument)
  const headers = new Headers()
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
  const response = await fetch(`${API_BASE_URL}/api/v1/customers/me/garage-applications/${applicationId}/submit`, { method: 'POST', headers, body: form, credentials: 'include' })
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { message?: string; error?: string } | null
    throw new ApiError(response.status === 403 ? 'You do not have permission to submit this application.' : payload?.message || payload?.error || `Request failed (${response.status})`, response.status)
  }
  clearGetRequestCache()
  return response.json() as Promise<GarageApplication>
}
