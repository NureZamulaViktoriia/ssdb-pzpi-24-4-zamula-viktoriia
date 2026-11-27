import React from 'react';
import { UI } from '../ui/strings.js';
import { formatCell, formatNumber } from '../ui/format.js';

export default function DataTable({
  columns,
  rows,
  sortBy,
  sortDir,
  onSort,
  sortableColumns,
  page,
  size,
  total,
  onPageChange,
  onSizeChange,
}) {
  const safeRows = rows || [];
  const resolvedColumns = columns && columns.length > 0
    ? columns
    : safeRows.length > 0
      ? Object.keys(safeRows[0])
      : [];

  const totalPages = size && typeof total === 'number' ? Math.max(1, Math.ceil(total / size)) : 1;

  const isSortable = (col) => {
    if (!onSort) return false;
    if (!sortableColumns) return true;
    return sortableColumns.includes(col);
  };

  return (
    <div>
      <div className="table-wrap">
        {safeRows.length === 0 ? (
          <div className="empty-state">{UI.app.empty}</div>
        ) : (
          <table>
            <thead>
              <tr>
                {resolvedColumns.map((col) => {
                  const sortable = isSortable(col);
                  const active = sortBy === col;
                  const arrow = active ? (sortDir === 'asc' ? ' ▲' : ' ▼') : '';
                  return (
                    <th
                      key={col}
                      className={sortable ? 'sortable' : ''}
                      onClick={() => sortable && onSort(col)}
                    >
                      {(UI.data.columns[col] || col) + arrow}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {safeRows.map((row, idx) => (
                <tr key={idx}>
                  {resolvedColumns.map((col) => (
                    <td key={col}>{formatCell(col, row[col])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {onPageChange && typeof total === 'number' && (
        <div className="pagination">
          <div>
            {UI.data.totalRows}: <strong>{formatNumber(total)}</strong>
          </div>
          <div className="btn-row">
            {onSizeChange && (
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>{UI.data.pageSize}:</span>
                <select value={size} onChange={(e) => onSizeChange(Number(e.target.value))}>
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </label>
            )}
            <button
              type="button"
              className="btn btn-sm"
              disabled={page <= 0}
              onClick={() => onPageChange(page - 1)}
            >
              {UI.data.prevPage}
            </button>
            <span>
              {UI.data.pageOf} {formatNumber(page + 1)} {UI.data.of} {formatNumber(totalPages)}
            </span>
            <button
              type="button"
              className="btn btn-sm"
              disabled={page + 1 >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              {UI.data.nextPage}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
