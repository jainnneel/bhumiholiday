/** Label, input and error message of one form field. The error is found by `aria-describedby`. */
export default function FormField({ id, label, error, help, children }) {
  return (
    <div>
      <label htmlFor={id} id={`${id}-label`} className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
        {label}
      </label>
      {children}
      {error && <p id={`${id}-error`} className="text-sm text-red-600 dark:text-red-400 mt-1">{error}</p>}
      {help && !error && <p id={`${id}-help`} className="text-xs text-gray-500 dark:text-gray-400 mt-1">{help}</p>}
    </div>
  )
}
