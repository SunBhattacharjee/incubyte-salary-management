import { formatNumber } from '../lib/format'
import type { PageMeta } from '../types'

interface PaginationProps {
  meta: PageMeta
  onPageChange: (page: number) => void
}

export function Pagination({ meta, onPageChange }: PaginationProps) {
  const { page, per_page, total_count, total_pages } = meta
  const first = total_count === 0 ? 0 : (page - 1) * per_page + 1
  const last = Math.min(page * per_page, total_count)

  return (
    <nav className="pagination" aria-label="Pagination">
      <span className="pagination__summary">
        {formatNumber(first)}–{formatNumber(last)} of {formatNumber(total_count)}
      </span>
      <div className="pagination__controls">
        <button type="button" className="button button--ghost" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Previous
        </button>
        <span>
          Page {formatNumber(page)} of {formatNumber(Math.max(total_pages, 1))}
        </span>
        <button
          type="button"
          className="button button--ghost"
          disabled={page >= total_pages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </nav>
  )
}
