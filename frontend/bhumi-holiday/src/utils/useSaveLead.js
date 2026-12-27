import { useCallback, useRef, useState } from 'react'
import { leadAPI } from '../services/api'
import { replyTime } from './officeHours'
import { newRequestId } from './enquiry'
import { useSiteSettings } from '../store/SiteSettingsContext'

const IDLE = { status: 'idle' }

/**
 * Saves an enquiry before WhatsApp opens. Used by every form that asks us something.
 *
 *   state.status  'idle' | 'saving' | 'saved' | 'failed'
 *   state.number  enquiry number, once saved
 *   state.by      the reply time we promised ("by 9:30 am tomorrow"), or null
 *   state.reason  what the visitor can correct, when the server said so
 */
export default function useSaveLead() {
  const settings = useSiteSettings()
  const [state, setState] = useState(IDLE)
  const requestId = useRef(null)
  const saving = useRef(false)

  /** @param {object} lead fields of LeadRequest, without requestId, replyPromise and replyBy */
  const save = useCallback(async (lead) => {
    if (saving.current) return
    saving.current = true
    // Kept until the enquiry is saved: a second try after a lost answer must not save it twice.
    requestId.current ??= newRequestId()
    setState({ status: 'saving' })
    const { by, at } = settings.loaded ? replyTime(Date.now(), settings) : { by: null, at: null }
    try {
      const { data } = await leadAPI.create({
        ...lead, requestId: requestId.current, replyPromise: by, replyBy: at && new Date(at).toISOString(),
      })
      if (!data?.enquiryNumber) throw new Error('No enquiry number in the answer')
      requestId.current = null
      setState({ status: 'saved', number: data.enquiryNumber, by })
    } catch (err) {
      const refused = err?.response?.status
      const reason = (refused === 400 || refused === 429) && !err.response.data?.timestamp ? err.response.data?.error : null
      setState({ status: 'failed', by, reason: reason || null })
    } finally {
      saving.current = false
    }
  }, [settings])

  const reset = useCallback(() => { requestId.current = null; setState(IDLE) }, [])
  /** Back to the form with everything still filled in. */
  const edit = useCallback(() => setState(IDLE), [])

  return { state, save, reset, edit }
}
