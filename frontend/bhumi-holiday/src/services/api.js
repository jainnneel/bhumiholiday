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
//                                                 company }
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
// Backend: GET /user/profile → UserProfileResponse { ..., coupon, admin } of the signed-in person
export const userAPI = {
  getProfile: () => http.get('/user/profile'),
}

// ─── Coupon API ───────────────────────────────────────────────────────────────
// Backend: GET /coupen/validate?code=... → { valid }, 401 for guests
export const couponAPI = {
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

// ─── Enquiries and site settings ──────────────────────────────────────────────
// Backend: POST /leads         → { enquiryNumber }, open to everyone
//          GET  /site-settings → { replyMinutes, holidays: ["2027-01-14"], trainsEnabled }
export const leadAPI = {
  // Short timeout: someone is waiting, and WhatsApp still works when this fails.
  create: (lead) => http.post('/leads', lead, { timeout: 15000 }),
}

export const siteSettingsAPI = {
  get: () => http.get('/site-settings', { timeout: 10000 }),
}

// ─── Travel agents ────────────────────────────────────────────────────────────
// Backend: apply and me need a sign-in; the rest 403 for anyone but an approved agent.
//          409 { error, code } when a fare or its discount is gone (code: SEARCH_AGAIN).
export const agentAPI = {
  apply:  (form) => http.post('/agent/apply', form),
  me:     () => http.get('/agent/me'),

  /** @param {{from, to, date, adults, children}} search */
  search: (search) => http.post('/agent/flights/search', search),
  coupons: () => http.get('/agent/coupons'),
  /** @param {object} params { page, size } */
  enquiries: (params) => http.get('/agent/enquiries', { params }),
  /** @param {object} request { requestId, fareRef, passengerNames } or { requestId, service, trip, details, travellers } */
  book: (request) => http.post('/agent/enquiries', request),
  /** Only while the request still waits for our answer. */
  cancel: (id) => http.post(`/agent/enquiries/${id}/cancel`),
  ticket: (id) => http.get(`/agent/enquiries/${id}/ticket`, { responseType: 'blob' }),
}

// ─── Admin API ────────────────────────────────────────────────────────────────
// Backend: 401 without a sign-in, 403 for anyone who is not on the server's admin list.
export const adminAPI = {
  me: () => http.get('/admin/me'),

  /** @param {object} filters { status, hasQuote, search, page } */
  leads:       (filters)    => http.get('/admin/leads', { params: filters }),
  updateLead:  (id, change) => http.put(`/admin/leads/${id}`, change),
  deleteLead:  (id)         => http.delete(`/admin/leads/${id}`),
  /** { name, email, phone, company, pan, gst, address } of the customer account with the lead's email, or 404 */
  leadBilling: (id)         => http.get(`/admin/leads/${id}/billing`),
  exportLeads: (filters)    => http.get('/admin/leads/export', { params: filters, responseType: 'blob' }),

  saveSettings: (settings) => http.put('/admin/settings', settings),

  coupons:      ()         => http.get('/coupen'),
  createCoupon: (dto)      => http.post('/coupen', dto),
  updateCoupon: (id, dto)  => http.put(`/coupen/${id}`, dto),
  deleteCoupon: (id)       => http.delete(`/coupen/${id}`),

  agents:      ()             => http.get('/admin/agents'),
  agent:       (id)           => http.get(`/admin/agents/${id}`),
  /** @param {'APPROVE'|'REJECT'|'BLOCK'|'UNBLOCK'} decision */
  decideAgent: (id, decision) => http.put(`/admin/agents/${id}`, { decision }),

  agentGroups:    ()          => http.get('/admin/agent-groups'),
  saveAgentGroup: (group)     => (group.id
    ? http.put(`/admin/agent-groups/${group.id}`, group)
    : http.post('/admin/agent-groups', group)),

  agentCoupons:         ()           => http.get('/admin/agent-coupons'),
  createAgentCoupon:    (coupon)     => http.post('/admin/agent-coupons', coupon),
  setAgentCouponActive: (id, active) => http.put(`/admin/agent-coupons/${id}`, { active }),

  /** @param {object} filters { status, number, page } */
  agentBookings:      (filters)      => http.get('/admin/agent-enquiries', { params: filters }),
  /** @param {'confirm'|'issue'|'cancel'} step */
  changeAgentBooking: (id, step, body = {}) => http.put(`/admin/agent-enquiries/${id}/${step}`, body),
  /** @param {File} pdf */
  saveAgentTicket:    (id, pdf)      => http.post(`/admin/agent-enquiries/${id}/ticket`, pdf, { headers: { 'Content-Type': 'application/pdf' } }),
  agentTicket:        (id)           => http.get(`/admin/agent-enquiries/${id}/ticket`, { responseType: 'blob' }),
  agentTotals:        ()             => http.get('/admin/agent-totals'),

  agencySettings:     ()             => http.get('/admin/agency-settings'),
  saveAgencySettings: (settings)     => http.put('/admin/agency-settings', settings),
}

export default http
