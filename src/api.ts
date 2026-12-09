const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

export type AuthSession = { accessToken: string; tokenType: string; expiresInSeconds: number }
export type JwtClaims = { sub: string; userId?: string; garageIds?: string[]; roles?: string[]; permissions?: string[]; exp?: number }

let accessToken: string | null = null
let refreshPromise: Promise<boolean> | null = null

export function setAccessToken(token: string | null) { accessToken = token }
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

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!API_BASE_URL) throw new Error('VITE_API_BASE_URL is missing. Set it in .env.local and restart Vite.')
  const send = () => {
    const headers = new Headers(init.headers)
    if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
    if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
    return fetch(`${API_BASE_URL}${path}`, { ...init, headers, credentials: 'include' })
  }
  let response = await send()
  if (response.status === 401 && !path.startsWith('/api/v1/auth/')) {
    if (await refreshAccessToken()) response = await send()
    else setAccessToken(null)
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { message?: string; error?: string } | null
    const message = response.status === 403 ? 'You do not have permission to perform this action.' : payload?.message || payload?.error || `Request failed (${response.status})`
    throw new Error(message)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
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
export type Page<T> = { content: T[]; page: number; size: number; totalElements: number; totalPages: number; hasNext: boolean }
export type Customer = { id: string; name: string; phone?: string; email?: string }
export type Vehicle = { id: string; customerId: string; registrationNumber: string; make: string; model: string; variant?: string; manufacturingYear?: number; fuelType?: string; vin?: string; odometerReading: number; active: boolean; vehicleType?: string }
export type StockItem = { id: string; garageId: string; sku: string; name: string; brand?: string; category?: string; unitPrice: number; quantityOnHand: number; reorderLevel: number; active: boolean }
export type GarageUser = { id: string; userId: string; garageId: string; name: string; phone: string; email?: string; role: string; active: boolean }

export const garageApi = {
  garage: (id: string) => apiRequest<Garage>(`/api/v1/garages/${id}`),
  capabilities: (id: string) => apiRequest<Capability[]>(`/api/v1/garages/${id}/capabilities`),
  jobCards: (id: string, statuses?: JobCard['status'][] | JobCard['status'], page = 0, size = 50) => {
    const params = new URLSearchParams({ page: String(page), size: String(size) })
    if (Array.isArray(statuses)) statuses.forEach(status => params.append('statuses', status))
    else if (statuses) params.set('status', statuses)
    return apiRequest<Page<JobCard>>(`/api/v1/garages/${id}/job-cards?${params.toString()}`)
  },
  customers: (id: string, page = 0, size = 50) => apiRequest<Customer[]>(`/api/v1/garages/${id}/customers?page=${page}&size=${size}`),
  inventory: (id: string) => apiRequest<StockItem[]>(`/api/v1/garages/${id}/inventory/items`),
  lowStock: (id: string) => apiRequest<StockItem[]>(`/api/v1/garages/${id}/inventory/low-stock`),
  staff: (id: string) => apiRequest<GarageUser[]>(`/api/v1/garages/${id}/users`),
  createJobCard: (garageId: string, request: { customerId: string; vehicleId: string; odometerReading?: number; reportedIssue?: string }) => apiRequest<JobCard>(`/api/v1/garages/${garageId}/job-cards`, { method: 'POST', body: JSON.stringify(request) }),
  jobCard: (garageId: string, jobCardId: string) => apiRequest<JobCard>(`/api/v1/garages/${garageId}/job-cards/${jobCardId}`),
  updateJobCard: (garageId: string, jobCardId: string, request: { odometerReading?: number; reportedIssue?: string; diagnosis?: string; workPerformed?: string; technicianNotes?: string }) => apiRequest<JobCard>(`/api/v1/garages/${garageId}/job-cards/${jobCardId}`, { method: 'PUT', body: JSON.stringify(request) }),
  updateJobCardStatus: (garageId: string, jobCardId: string, status: JobCard['status']) => apiRequest<JobCard>(`/api/v1/garages/${garageId}/job-cards/${jobCardId}/status`, { method: 'POST', body: JSON.stringify({ status }) }),
  vehicles: (garageId: string, customerId: string) => apiRequest<Vehicle[]>(`/api/v1/garages/${garageId}/customers/${customerId}/vehicles`),
}
