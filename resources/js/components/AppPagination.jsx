import { Fragment } from 'react';

export default function AppPagination({
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  ariaLabel = 'Navigasi halaman',
  className = '',
}) {
  if (totalPages <= 1) {
    return null;
  }

  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  const visiblePages = Array.from({ length: totalPages }, (_, idx) => idx + 1).filter(
    (pageNum) =>
      totalPages <= 7 ||
      pageNum === 1 ||
      pageNum === totalPages ||
      Math.abs(pageNum - safePage) <= 1,
  );

  return (
    <nav aria-label={ariaLabel} className={className}>
      <ul className="pagination mb-0">
        <li className={`page-item ${safePage === 1 ? 'disabled' : ''}`}>
          <button
            type="button"
            className="page-link"
            disabled={safePage === 1}
            onClick={() => onPageChange?.(Math.max(1, safePage - 1))}
          >
            Previous
          </button>
        </li>

        {visiblePages.map((pageNum, idx) => {
          const prev = visiblePages[idx - 1];
          const showEllipsis = prev !== undefined && pageNum - prev > 1;
          const isActive = pageNum === safePage;

          return (
            <Fragment key={pageNum}>
              {showEllipsis && (
                <li className="page-item disabled" aria-hidden="true">
                  <span className="page-link">&hellip;</span>
                </li>
              )}
              <li
                className={`page-item ${isActive ? 'active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
              >
                <button
                  type="button"
                  className="page-link"
                  onClick={() => onPageChange?.(pageNum)}
                >
                  {pageNum}
                </button>
              </li>
            </Fragment>
          );
        })}

        <li className={`page-item ${safePage === totalPages ? 'disabled' : ''}`}>
          <button
            type="button"
            className="page-link"
            disabled={safePage === totalPages}
            onClick={() => onPageChange?.(Math.min(totalPages, safePage + 1))}
          >
            Next
          </button>
        </li>
      </ul>
    </nav>
  );
}
