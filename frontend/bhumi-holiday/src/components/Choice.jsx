/**
 * One of two or three answers, as framed options.
 *
 * @param {string} legend
 * @param {string} name                      shared by the radio buttons
 * @param {[any, string][]} options          [value, text]
 * @param {(value: any) => string} [idOf]    id of an option, for moving the focus to it
 */
export default function Choice({ legend, name, options, value, onChange, error, errorId, idOf }) {
  return (
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className="label">{legend}</legend>
      <div className="flex gap-3">
        {options.map(([option, text]) => (
          <label key={text}
            className={`flex-1 flex items-center justify-center gap-2.5 min-h-[50px] px-4 rounded border text-base font-semibold cursor-pointer transition-colors
              has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--color-focus)]
              ${value === option ? 'bg-paper-3 border-ink' : `hover:bg-paper-2 ${error ? 'border-error' : 'border-field'}`}`}>
            <input type="radio" name={name} id={idOf?.(option)} checked={value === option} onChange={() => onChange(option)}
              className="w-4 h-4 focus-visible:outline-none" style={{ accentColor: 'var(--color-action)' }} />
            {text}
          </label>
        ))}
      </div>
      {error && <p id={errorId} className="text-sm text-error mt-1.5">{error}</p>}
    </fieldset>
  )
}
