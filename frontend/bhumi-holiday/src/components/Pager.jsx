/** Newer and Older, under a list that the server sends in pages. Nothing when there is only one. */
export default function Pager({ page, totalPages, onPage }) {
  if (!(totalPages > 1)) return null
  return (
    <nav aria-label="Pages" className="flex items-center gap-4 mt-6">
      <button type="button" disabled={page === 0} onClick={() => onPage(page - 1)} className="btn btn-secondary btn-sm">Newer</button>
      <span className="text-sm text-ink-2">Page {page + 1} of {totalPages}</span>
      <button type="button" disabled={page + 1 >= totalPages} onClick={() => onPage(page + 1)} className="btn btn-secondary btn-sm">Older</button>
    </nav>
  )
}
