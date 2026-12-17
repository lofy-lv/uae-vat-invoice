const alignClass = { left: 'text-left', right: 'text-right' };

/**
 * A plain responsive table. Each column: { key, header, render(row), align, className }.
 * `onRowClick` makes the whole row clickable; keep a real link in one cell for keyboard users.
 * `renderCard(row)` replaces the table with stacked cards below `md`.
 */
export default function DataTable({
  columns,
  rows,
  rowKey = (row) => row._id,
  onRowClick,
  renderCard,
  caption,
}) {
  return (
    <>
      <div className={`overflow-x-auto ${renderCard ? 'hidden md:block' : ''}`}>
        <table className="min-w-full text-body">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr className="border-b">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={`whitespace-nowrap px-2 py-3 text-label-sm text-muted first:pl-0 last:pr-0 ${alignClass[column.align ?? 'left']}`}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={
                  onRowClick
                    ? 'cursor-pointer transition-colors hover:bg-surface-raised/60'
                    : undefined
                }
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`px-2 py-4 first:pl-0 last:pr-0 ${alignClass[column.align ?? 'left']} ${column.className ?? ''}`}
                  >
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {renderCard && (
        <ul aria-label={caption} className="space-y-2 md:hidden">
          {rows.map((row) => (
            <li key={rowKey(row)}>{renderCard(row)}</li>
          ))}
        </ul>
      )}
    </>
  );
}
