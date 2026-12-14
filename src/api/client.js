import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/odoo-api',
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('school-portal:session-expired'))
    }

    return Promise.reject(error)
  },
)

export function resolveApiUrl(path) {
  if (!path || typeof path !== 'string') return ''
  if (/^https?:\/\//i.test(path)) return path
  const base = (api.defaults.baseURL || '').replace(/\/+$/, '')
  if (!base || path.startsWith(`${base}/`) || path === base) return path
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}

export default api
