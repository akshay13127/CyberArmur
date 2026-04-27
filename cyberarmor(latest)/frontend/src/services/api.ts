import axios from 'axios'
import { useAuthStore } from '../store/authStore'

const BASE = '/api/v1'

export const api = axios.create({ baseURL: BASE, timeout: 15000 })

// Attach JWT to every request
api.interceptors.request.use((cfg) => {
  const token = useAuthStore.getState().token
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

// Auto-refresh on 401
api.interceptors.response.use(
  (r) => r,
  async (err) => {
    const original = err.config
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true
      const refresh = useAuthStore.getState().refreshToken
      if (refresh) {
        try {
          const { data } = await axios.post(`${BASE}/auth/token/refresh/`, { refresh })
          useAuthStore.getState().setAuth(data.access, refresh, useAuthStore.getState().user!)
          original.headers.Authorization = `Bearer ${data.access}`
          return api(original)
        } catch {
          useAuthStore.getState().logout()
        }
      } else {
        useAuthStore.getState().logout()
      }
    }
    return Promise.reject(err)
  }
)

/**
 * Safely extract an array from any API response shape:
 *  - plain array: [...]
 *  - DRF paginated: { results: [...], count: N }
 *  - nested: { data: [...] }
 *  - any other object: []
 */
export function toArray<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[]
  if (data && typeof data === 'object') {
    const d = data as Record<string, unknown>
    if (Array.isArray(d.results)) return d.results as T[]
    if (Array.isArray(d.data))    return d.data as T[]
    if (Array.isArray(d.logs))    return d.logs as T[]
  }
  return []
}

// ── Auth ─────────────────────────────────────────────────────────
export const authApi = {
  login:          (email: string, password: string) =>
    api.post('/auth/login/', { email, password }),
  register:       (data: Record<string, string>) =>
    api.post('/auth/register/', data),
  logout:         (refresh: string) =>
    api.post('/auth/logout/', { refresh }),
  profile:        () => api.get('/auth/profile/'),
  updateProfile:  (data: Record<string, unknown>) =>
    api.patch('/auth/profile/', data),
  changePassword: (data: Record<string, string>) =>
    api.put('/auth/change-password/', data),
}

// ── Dashboard ────────────────────────────────────────────────────
export const dashboardApi = {
  summary: () => api.get('/dashboard/summary/'),
  traffic: (hours = 24, nodeId?: number) =>
    api.get('/dashboard/traffic/', { params: { hours, node_id: nodeId } }),
  geo:     () => api.get('/dashboard/geo/'),
  nodes:   () => api.get('/dashboard/nodes/'),
}

// ── Threats ──────────────────────────────────────────────────────
export const threatsApi = {
  list:       (params?: Record<string, unknown>) =>
    api.get('/threats/', { params }),
  detail:     (id: number) => api.get(`/threats/${id}/`),
  update:     (id: number, data: Record<string, unknown>) =>
    api.patch(`/threats/${id}/`, data),
  summary:    () => api.get('/threats/summary/'),
  timeline:   () => api.get('/threats/timeline/'),
  rules:      () => api.get('/threats/rules/'),
  createRule: (data: Record<string, unknown>) =>
    api.post('/threats/rules/', data),
}

// ── Nodes ────────────────────────────────────────────────────────
export const nodesApi = {
  list:   () => api.get('/nodes/'),
  create: (data: Record<string, unknown>) =>
    api.post('/nodes/create/', data),
  detail: (id: number) => api.get(`/nodes/${id}/`),
  update: (id: number, data: Record<string, unknown>) =>
    api.patch(`/nodes/${id}/`, data),
  delete: (id: number) => api.delete(`/nodes/${id}/`),
}

// ── Alerts ───────────────────────────────────────────────────────
export const alertsApi = {
  logs:       (params?: Record<string, unknown>) =>
    api.get('/alerts/', { params }),
  rules:      () => api.get('/alerts/rules/'),
  createRule: (data: Record<string, unknown>) =>
    api.post('/alerts/rules/', data),
  updateRule: (id: number, data: Record<string, unknown>) =>
    api.patch(`/alerts/rules/${id}/`, data),
  deleteRule: (id: number) =>
    api.delete(`/alerts/rules/${id}/`),
}

// ── Logs ─────────────────────────────────────────────────────────
export const logsApi = {
  query: (params?: Record<string, unknown>) =>
    api.get('/logs/query/', { params }),
}
