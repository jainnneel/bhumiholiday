import toast from 'react-hot-toast'
import { isSignInExpired } from '../../services/api'

/** Why an admin action failed, in words the server gave when it gave any. */
export function adminErrorText(err, fallback) {
  if (isSignInExpired(err)) return 'Your sign-in has run out. Reload the page to sign in again.'
  if (err?.isAxiosError && !err.response) return 'The server did not answer, so nothing was saved. Check your connection and try again.'
  const data = err?.response?.data
  return (!data?.timestamp && data?.error) || fallback
}

export const showAdminError = (err, fallback) => toast.error(adminErrorText(err, fallback))
