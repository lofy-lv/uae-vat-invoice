const alignClass = { left: 'text-left', right: 'text-right' };

/**
 * A plain responsive table. Each column: { key, header, render(row), align, className }.
 * `onRowClick` makes the whole row clickable; keep a real link in one cell for keyboard users.
 */
export default function DataTable({
  columns,
  rows,
  rowKey = (row) => row._id,
  onRowClick,
  caption,
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800">
      <table className="min-w-full divide-y divide-slate-800 text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-slate-900/60">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`whitespace-nowrap px-4 py-3 text-xs font-medium uppercase tracking-wide text-slate-400 ${alignClass[column.align ?? 'left']}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={onRowClick ? 'cursor-pointer hover:bg-slate-900/60' : undefined}
            >
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={`px-4 py-3 ${alignClass[column.align ?? 'left']} ${column.className ?? ''}`}
                >
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
