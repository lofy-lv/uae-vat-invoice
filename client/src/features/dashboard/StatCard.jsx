/** One label and number. Render inside a <dl>. */
export default function StatCard({ label, value, hint, icon: Icon }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">
      <dt className="flex items-center justify-between gap-3 text-sm text-slate-400">
        {label}
        <Icon aria-hidden="true" className="size-4 shrink-0 text-slate-500" />
      </dt>
      <dd className="mt-2 break-words text-2xl font-semibold tabular-nums text-slate-100">
        {value}
      </dd>
      <dd className="mt-1 text-xs text-slate-400">{hint}</dd>
    </div>
  );
}
