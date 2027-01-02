/** The Save button of a settings form, and whether there is something to save. */
export default function SaveRow({ label, saving, disabled, unsaved }) {
  return (
    <div className="flex flex-wrap items-center gap-4 mt-6">
      <button type="submit" disabled={disabled} className="btn btn-primary">{saving ? 'Saving' : label}</button>
      <p role="status" className="font-semibold text-wait">{unsaved && !saving ? 'Not saved yet' : ''}</p>
    </div>
  )
}
