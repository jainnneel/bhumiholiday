import toast from 'react-hot-toast'
import { isSignInExpired } from '../../services/api'

/** Says why an admin action failed, in words the server gave when it gave any. */
export function showAdminError(err, fallback) {
  const data = err?.response?.data
  toast.error(isSignInExpired(err)
    ? 'Your sign-in has run out. Reload the page to sign in again.'
    : (!data?.timestamp && data?.error) || fallback)
}
