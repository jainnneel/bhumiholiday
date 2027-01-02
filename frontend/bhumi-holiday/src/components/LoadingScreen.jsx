/** Shown while a work area opens or the session is restored. Quiet, because it appears many times a day. */
export default function LoadingScreen() {
  return (
    <div role="status" className="min-h-dvh flex items-center justify-center px-6">
      <p className="text-ink-2">Loading Bhumi Holidays</p>
    </div>
  )
}
