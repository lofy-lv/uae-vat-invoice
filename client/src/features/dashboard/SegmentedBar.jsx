// Below this share a block is too narrow for its percentage, which the legend still gives.
const MIN_LABELLED_SHARE = 0.12;

const percent = (share) => `${Math.round(share * 100)}%`;

/**
 * One whole split into parts, widths proportional to `value`. Each part is
 * { key, label, value, fill, ink } where `fill` is the block's background class and `ink` the
 * text class that stays readable on it. `describe(part)` gives the words for one part.
 */
export default function SegmentedBar({ parts, label, describe }) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  const shown = parts.filter((part) => part.value > 0);
  const summary = shown
    .map((part) => `${part.label} ${describe(part)} (${percent(part.value / total)})`)
    .join(', ');

  return (
    <div role="img" aria-label={`${label}: ${summary}`} className="flex h-7 gap-0.5">
      {shown.map((part) => {
        const share = part.value / total;
        const labelled = share >= MIN_LABELLED_SHARE;
        return (
          <div
            key={part.key}
            title={`${part.label}: ${describe(part)} (${percent(share)})`}
            style={{ flexGrow: part.value }}
            className={`flex min-w-1 basis-0 items-center rounded-sm text-label-sm whitespace-nowrap ${
              labelled ? 'px-2' : ''
            } ${part.fill} ${part.ink}`}
          >
            {labelled && percent(share)}
          </div>
        );
      })}
    </div>
  );
}
