import { useState, useEffect } from 'react';
import { classNames } from '../../utils/helpers.js';

export default function Table({ columns = [], data = [], onRowClick, emptyMessage = 'Tidak ada data', pageSize }) {
  var [currentPage, setCurrentPage] = useState(1);

  useEffect(function () { setCurrentPage(1); }, [data]);

  var totalItems  = data.length;
  var totalPages  = pageSize ? Math.ceil(totalItems / pageSize) : 1;
  var displayData = pageSize
    ? data.slice((currentPage - 1) * pageSize, currentPage * pageSize)
    : data;
  var startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  var endItem   = Math.min(currentPage * pageSize, totalItems);

  var hasPagination = pageSize && totalItems > pageSize;

  function goTo(page) {
    if (page >= 1 && page <= totalPages) setCurrentPage(page);
  }

  function pageNumbers() {
    var pages = [];
    var maxVisible = 5;
    var start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    var end   = Math.min(totalPages, start + maxVisible - 1);
    if (end - start < maxVisible - 1) start = Math.max(1, end - maxVisible + 1);

    if (start > 1) { pages.push(1); if (start > 2) pages.push('...'); }
    for (var i = start; i <= end; i++) pages.push(i);
    if (end < totalPages) { if (end < totalPages - 1) pages.push('...'); pages.push(totalPages); }
    return pages;
  }

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-outline-variant bg-surface">
              {columns.map(function (col, i) {
                return (
                  <th
                    key={i}
                    className="text-left px-4 py-3 text-label-sm text-on-surface-variant font-label-sm whitespace-nowrap"
                    style={col.width ? { width: col.width } : {}}
                  >
                    {col.header}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {displayData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center text-body-md text-on-surface-variant">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              displayData.map(function (row, i) {
                return (
                  <tr
                    key={row.id || i}
                    onClick={function () { onRowClick?.(row); }}
                    className={classNames(
                      'border-b border-outline-variant/50 transition-colors',
                      onRowClick && 'cursor-pointer hover:bg-surface',
                    )}
                  >
                    {columns.map(function (col, j) {
                      return (
                        <td key={j} className="px-4 py-3 text-body-md" style={col.width ? { width: col.width } : {}}>
                          {col.render ? col.render(row, i) : row[col.key]}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {hasPagination && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-outline-variant bg-surface">
          <span className="text-label-sm text-on-surface-variant">
            Menampilkan {startItem}-{endItem} dari {totalItems} data
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={function () { goTo(currentPage - 1); }}
              disabled={currentPage === 1}
              className="px-3 py-1.5 rounded-lg text-label-sm text-on-surface-variant hover:bg-surface-container-low disabled:opacity-30 disabled:cursor-not-allowed"
            >
              ← Sebelumnya
            </button>
            {pageNumbers().map(function (p, idx) {
              return (
                <button
                  key={idx}
                  onClick={function () { if (typeof p === 'number') goTo(p); }}
                  disabled={typeof p !== 'number'}
                  className={classNames(
                    'px-3 py-1.5 rounded-lg text-label-sm min-w-[36px] text-center',
                    p === currentPage
                      ? 'bg-primary text-on-primary font-bold'
                      : typeof p === 'number'
                        ? 'text-on-surface-variant hover:bg-surface-container-low'
                        : 'text-on-surface-variant cursor-default'
                  )}
                >
                  {p}
                </button>
              );
            })}
            <button
              onClick={function () { goTo(currentPage + 1); }}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 rounded-lg text-label-sm text-on-surface-variant hover:bg-surface-container-low disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Selanjutnya →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
