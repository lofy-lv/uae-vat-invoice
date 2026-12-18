import { formatPercent as percent } from '../../lib/format.js';

/**
 * A thin bar for one whole split into parts, widths proportional to `value`. Each part is
 * { key, label, value, fill } where `fill` is the block's background class. The legend beside
 * it carries the numbers; `describe(part)` gives the words read out for one part.
 */
export default function SegmentedBar({ parts, label, describe }) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  const shown = parts.filter((part) => part.value > 0);
  const summary = shown
    .map((part) => `${part.label} ${describe(part)} (${percent(part.value / total)})`)
    .join(', ');

  return (
    <div
      role="img"
      aria-label={`${label}: ${summary || 'nothing yet'}`}
      className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-surface-raised"
    >
      {shown.map((part) => (
        <div
          key={part.key}
          title={`${part.label}: ${describe(part)} (${percent(part.value / total)})`}
          style={{ flexGrow: part.value }}
          className={`min-w-1 basis-0 ${part.fill}`}
        />
      ))}
    </div>
  );
}
