const STYLES = {
  draft: 'bg-slate-800 text-slate-300 ring-slate-700',
  issued: 'bg-emerald-950 text-emerald-300 ring-emerald-800',
  void: 'bg-red-950 text-red-300 ring-red-800',
};

const LABELS = { draft: 'Draft', issued: 'Issued', void: 'Void' };

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STYLES[status] ?? STYLES.draft}`}
    >
      {LABELS[status] ?? status}
    </span>
  );
}
