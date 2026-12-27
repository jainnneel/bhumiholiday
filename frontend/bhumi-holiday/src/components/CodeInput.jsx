/** The six digits we send by email. One field, so that phones can fill in the code and screen readers name it. */
export default function CodeInput({ id, value, onChange, invalid = false }) {
  return (
    <input id={id} type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
      aria-invalid={invalid} aria-describedby={invalid ? `${id}-error` : undefined}
      className={`input-premium text-center !text-2xl font-bold tracking-[0.5em] pl-[0.5em] ${invalid ? '!border-red-400' : ''}`} />
  )
}
