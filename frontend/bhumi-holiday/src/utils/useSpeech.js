import { useCallback, useEffect, useRef, useState } from 'react'

const MESSAGES = {
  'not-allowed':            'Your browser did not let us listen. Allow the microphone, or type here.',
  'service-not-allowed':    'Speaking is switched off in your browser. Please type here.',
  'audio-capture':          'We could not find a microphone. Please type here.',
  'no-speech':              'We did not hear anything. Press Speak and try again.',
  'language-not-supported': 'Your browser cannot write this language. Choose another one, or type here.',
}
const FAILED = 'Speaking did not work just now. Please type here.'

const engine = () => window.SpeechRecognition || window.webkitSpeechRecognition

/**
 * The words of all results as one text. Some Android phones repeat the sentence so far in each new
 * result ("five", "five guests"), so a result that only continues the one before takes its place.
 */
function spokenText(results) {
  const parts = []
  for (const result of results) {
    const text = result[0].transcript.trim()
    if (!text) continue
    if (parts.length && text.toLowerCase().startsWith(parts.at(-1).toLowerCase())) parts.pop()
    parts.push(text)
  }
  return parts.join(' ')
}

/**
 * Turns speech into text with the browser's own service. Nothing goes through our server.
 *
 * Computers listen until Stop. Phones listen to one sentence for each tap, because listening for longer
 * repeats words on Android and can lose them on iPhones.
 *
 * @param {(text: string) => void} onText  everything said since `start`, again with every new word
 * @returns {{supported: boolean, listening: boolean, message: string, start: (language: string) => void, stop: () => void, cancel: () => void}}
 *   `supported` is false in the static HTML and in browsers that cannot do it
 */
export default function useSpeech(onText) {
  const [supported, setSupported] = useState(false)
  const [listening, setListening] = useState(false)
  const [message, setMessage] = useState('') // why nothing was written
  const running = useRef(null)
  const write = useRef(onText)
  useEffect(() => { write.current = onText })

  /** Ends at once and ignores words still on their way: someone is typing, or the form is gone. */
  const cancel = useCallback(() => {
    const recognition = running.current
    if (!recognition) return
    running.current = null
    recognition.abort()
    setListening(false)
  }, [])

  useEffect(() => {
    setSupported(!!engine())
    const onHide = () => { if (document.hidden) cancel() } // never listen in a tab nobody sees
    document.addEventListener('visibilitychange', onHide)
    return () => { document.removeEventListener('visibilitychange', onHide); cancel() }
  }, [cancel])

  const start = (language) => {
    cancel()
    setMessage('')
    const recognition = new (engine())()
    recognition.lang = language
    recognition.interimResults = true
    recognition.continuous = !window.matchMedia('(pointer: coarse)').matches
    const isCurrent = () => running.current === recognition
    let heard = false
    recognition.onresult = ({ results }) => {
      if (!isCurrent()) return
      const text = spokenText(results)
      if (text) { heard = true; write.current(text) }
    }
    recognition.onerror = ({ error }) => {
      // Silence after the last word is not a failure.
      if (isCurrent() && error !== 'aborted' && !(error === 'no-speech' && heard)) setMessage(MESSAGES[error] || FAILED)
    }
    recognition.onend = () => { if (isCurrent()) { running.current = null; setListening(false) } }
    running.current = recognition
    setListening(true)
    try {
      recognition.start()
    } catch {
      running.current = null
      setListening(false)
      setMessage(FAILED)
    }
  }

  /** Writes the last words first, and ends then. */
  const stop = () => running.current?.stop()

  return { supported, listening, message, start, stop, cancel }
}
