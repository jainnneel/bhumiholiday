/** Label, input and error message of one form field. The error is found by `aria-describedby`. */
export default function FormField({ id, label, error, help, children }) {
  return (
    <div>
      <label htmlFor={id} id={`${id}-label`} className="label">{label}</label>
      {children}
      {error && <p id={`${id}-error`} className="text-sm text-error mt-1.5">{error}</p>}
      {help && !error && <p id={`${id}-help`} className="help mt-1.5">{help}</p>}
    </div>
  )
}
