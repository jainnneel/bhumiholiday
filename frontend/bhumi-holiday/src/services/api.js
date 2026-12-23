import axios from 'axios'

// const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8084'

const BASE_URL = import.meta.env.VITE_API_URL || 'https://api.bhumiholidays.in'


const http = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

/** Sign-in token from /auth/verify-otp. The ticket endpoints refuse requests without it. */
export const TOKEN_KEY = 'bh_token'

/** True when the backend no longer accepts this sign-in: it expired, or is older than the token. */
export const isSignInExpired = (err) => err?.response?.status === 401

// Inject X-User-Email header for authenticated endpoints
http.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem(TOKEN_KEY)
    if (token) config.headers.Authorization = `Bearer ${token}`
    const raw = localStorage.getItem('bh_session')
    if (raw) {
      const user = JSON.parse(raw)
      if (user?.email) config.headers['X-User-Email'] = user.email
    }
  } catch { /* ignore */ }
  return config
})

// ─── Auth API ────────────────────────────────────────────────────────────────
// Backend: POST /auth/send-otp   → { success, message, otp? }
//          POST /auth/verify-otp → { success, message, token }
//          POST /auth/signup     → AuthResponse { success, userId, firstName,
//                                                 lastName, email, phone,
//                                                 company, coupon }
export const authAPI = {
  sendOtp: (email) =>
    http.post('/auth/send-otp', { email }),

  verifyOtp: (email, otp) =>
    http.post('/auth/verify-otp', { email, otp }),

  signup: (profile) =>
    http.post('/auth/signup', {
      firstName: profile.firstName,
      lastName:  profile.lastName  || '',
      email:     profile.email,
      phone:     profile.phone,
      company:   profile.company   || '',
      pan:       profile.pan       || '',
      gst:       profile.gst?.trim() || null,
      address:   profile.address   || '',
    }),
}

// ─── User API ────────────────────────────────────────────────────────────────
// Backend: GET /user/profile?email=... → UserProfileResponse { ..., coupon }
//          GET /user/coupon?email=...  → CoupenEntity
export const userAPI = {
  getProfile: (email) =>
    http.get('/user/profile', { params: { email } }),

  getCoupon: (email) =>
    http.get('/user/coupon', { params: { email } }),
}

// ─── Coupon API ───────────────────────────────────────────────────────────────
// Backend: POST /coupen → CoupenEntity
//          GET  /coupen → List<CoupenEntity>
//          GET  /coupen/validate?code=... → { valid }, 401 for guests
export const couponAPI = {
  /**
   * Create a new coupon.
   * dto: { coupenCode, discountType, fixPercentage, minAmount, maxDiscount }
   */
  create: (dto) => http.post('/coupen', dto),

  getAll: () => http.get('/coupen'),

  /** Whether a typed code can be used. Short timeout: someone is waiting on the form. */
  validate: (code) =>
    http.get('/coupen/validate', { params: { code }, timeout: 10000 }),
}

// ─── Flight API ───────────────────────────────────────────────────────────────
// Backend: GET /find/{from}/{to}/{date}/{adult}/{child}/{infants}/{coupon}
//          GET /search/{keyword}
export const flightAPI = {
  /**
   * @param {string}      from
   * @param {string}      to
   * @param {string}      date     YYYY-MM-DD
   * @param {number}      adults
   * @param {number}      children
   * @param {number}      infants
   * @param {string|null} coupon
   */
  search: (from, to, date, adults, children, infants, coupon) => {
    const cp = coupon && coupon.trim() ? encodeURIComponent(coupon.trim()) : 'null'
    return http.get(
      `/find/${encodeURIComponent(from)}/${encodeURIComponent(to)}`
        + `/${date}/${adults}/${children}/${infants}/${cp}`
    )
  },

  searchAirport: (keyword) =>
    http.get(`/search/${encodeURIComponent(keyword)}`),
}

// ─── Ticket API ───────────────────────────────────────────────────────────────
// Backend: POST /api/ticket/email    → { message }
//          POST /api/ticket/download → PDF blob
//          GET  /api/ticket/user           → List<TicketSummaryDto> of the signed-in customer
//          GET  /api/ticket/{id}/pdf       → PDF blob
//          All four answer 401 without a valid sign-in token.
export const ticketAPI = {
  emailTicket: (dto) =>
    http.post('/api/ticket/email', dto),

  downloadTicket: (dto) =>
    http.post('/api/ticket/download', dto, { responseType: 'blob' }),

  getUserTickets: (email) =>
    http.get('/api/ticket/user', { params: { email } }),

  downloadById: (id) =>
    http.get(`/api/ticket/${id}/pdf`, { responseType: 'blob' }),
}

export default http
