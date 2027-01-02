import Dialog from './Dialog'

/**
 * Asks once more before something that is hard to take back.
 *
 * @param {string} title       the question, with the name of the thing: "Delete ENQ-10001 for good?"
 * @param {React.ReactNode} [children]  what it means
 * @param {string} yes         what the button does: "Yes, delete"
 * @param {string} [no]
 * @param {boolean} [busy]     true while it is being done
 */
export default function ConfirmDialog({ title, children, yes, no = 'Keep it', busy = false, onYes, onClose }) {
  return (
    <Dialog title={title} onClose={onClose} busy={busy}>
      {children}
      <div className="flex flex-wrap gap-3 mt-5">
        <button type="button" onClick={onYes} disabled={busy} className="btn btn-danger">{yes}</button>
        <button type="button" onClick={onClose} disabled={busy} className="btn btn-secondary">{no}</button>
      </div>
    </Dialog>
  )
}
