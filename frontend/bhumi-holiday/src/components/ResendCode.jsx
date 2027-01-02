/** "Resend in 42s", then the button. After a refusal the reason stays, and the button waits with it. */
export default function ResendCode({ code, onResend }) {
  const { sending, error, secondsLeft } = code
  if (secondsLeft > 0 && !error) return <span className="help">Resend in {secondsLeft}s</span>
  return (
    <button type="button" onClick={onResend} disabled={sending || secondsLeft > 0}
      className="link tap disabled:opacity-60 disabled:no-underline disabled:cursor-not-allowed">
      {sending ? 'Sending' : 'Send a new code'}
    </button>
  )
}
