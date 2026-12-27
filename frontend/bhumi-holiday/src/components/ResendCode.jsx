/** "Resend in 42s", then the button. After a refusal the reason stays, and the button waits with it. */
export default function ResendCode({ code, onResend }) {
  const { sending, error, secondsLeft } = code
  if (secondsLeft > 0 && !error) {
    return <span className="text-gray-600 dark:text-gray-300 text-xs tabular-nums">Resend in {secondsLeft}s</span>
  }
  return (
    <button type="button" onClick={onResend} disabled={sending || secondsLeft > 0}
      className="text-brand-600 dark:text-brand-400 font-semibold hover:underline disabled:opacity-50 disabled:no-underline disabled:cursor-not-allowed">
      {sending ? 'Sending' : 'Resend OTP'}
    </button>
  )
}
