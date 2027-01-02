import { useEffect, useRef, useState } from 'react'
import useSpeech from '../utils/useSpeech'

const LANGUAGES = [
  ['en-IN', 'English'],
  ['hi-IN', 'हिन्दी (Hindi)'],
  ['gu-IN', 'ગુજરાતી (Gujarati)'],
]

/** The language of the browser when we offer it, otherwise English. */
const browserLanguage = () => LANGUAGES.find(([code]) => navigator.language?.startsWith(code.slice(0, 2)))?.[0] || 'en-IN'

/**
 * A text area that can also be filled by speaking. The words appear in it while someone speaks, after
 * what was there before, and can be corrected like any other text.
 *
 * Browsers that cannot turn speech into text show a normal text area.
 *
 * @param {string} id
 * @param {(text: string) => void} onChange
 * @param {number} maxLength
 */
export default function SpokenText({ id, value, onChange, maxLength, ...rest }) {
  const [language, setLanguage] = useState('en-IN')
  const before = useRef('') // the text as it was when the speaking began
  const { supported, listening, message, start, stop, cancel } = useSpeech((spoken) => {
    const gap = before.current && !/\s$/.test(before.current) ? ' ' : ''
    onChange(`${before.current}${gap}${spoken}`.slice(0, maxLength))
  })
  useEffect(() => { setLanguage(browserLanguage()) }, [])

  const full = value.length >= maxLength
  useEffect(() => { if (full) cancel() }, [full, cancel])

  const speak = () => { before.current = value; start(language) }

  return (
    <>
      <textarea {...rest} id={id} value={value} maxLength={maxLength} className={`field ${listening ? '!border-action' : ''}`}
        onChange={(e) => { cancel(); onChange(e.target.value) }} />

      {supported && (
        <div className="mt-2">
          <div className="flex flex-wrap items-center gap-2">
            {/* One button for both, so that the focus stays on it. */}
            <button type="button" onClick={listening ? stop : speak} disabled={full && !listening} aria-describedby={`${id}-speech`}
              className={`btn btn-sm min-w-[6rem] ${listening ? 'btn-primary' : 'btn-secondary'}`}>
              {listening ? 'Stop' : 'Speak'}
            </button>
            <select value={language} onChange={(e) => setLanguage(e.target.value)} disabled={listening} aria-label="Language you speak"
              className="field field-sm !w-auto">
              {LANGUAGES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
            </select>
            <p role="status" className="text-sm font-semibold">{listening ? 'Listening. Speak now' : message}</p>
          </div>
          <p id={`${id}-speech`} className="help mt-1.5">
            Speaking uses your browser&apos;s own service, such as Google&apos;s or Apple&apos;s. The recording does not come to us.
          </p>
        </div>
      )}
    </>
  )
}
