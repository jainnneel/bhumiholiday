const ADMIN_PAGE = /^\/admin\/(leads|coupons|settings|agents(\/\d+)?|agent-coupons|agent-bookings)(\?action=(approve|reject|block))?$/

/**
 * Where to go after signing in: back to the page that asked for it, or to the admin page a link in
 * one of our emails names. Any other ?next= is ignored, so a link cannot lead people off this site.
 */
export function afterSignIn({ state, search }, user) {
  if (state?.returnTo) return state.returnTo
  const next = new URLSearchParams(search).get('next') || ''
  if (user?.admin) return ADMIN_PAGE.test(next) ? next : '/admin/leads'
  if (user?.agentStatus) return '/agent' // shows a short message unless they are approved
  return next === '/agent' ? '/agent/apply' : '/dashboard'
}
