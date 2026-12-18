import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react';

const STYLES = {
  up: { icon: ArrowUpRight, tone: 'bg-success-soft text-on-success-soft', word: 'Up' },
  down: { icon: ArrowDownRight, tone: 'bg-danger-soft text-on-danger-soft', word: 'Down' },
  same: { icon: ArrowRight, tone: 'bg-neutral-soft text-on-neutral-soft', word: 'No change' },
};

const formatShare = (value) => (value < 10 ? value.toFixed(1) : Math.round(value).toString());

/**
 * Change against an earlier period, e.g. "↗ 8.0%". Renders nothing when the earlier period
 * had nothing to compare with, because a percentage of zero means nothing.
 */
export default function ChangeBadge({ current, previous, period, onDark = false }) {
  if (!previous) return null;
  const change = ((current - previous) / previous) * 100;
  const direction = change > 0 ? 'up' : change < 0 ? 'down' : 'same';
  const { icon: Icon, tone, word } = STYLES[direction];
  const amount = direction === 'same' ? '' : ` ${formatShare(Math.abs(change))}%`;

  return (
    <span
      title={`Compared with ${period}`}
      className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 align-middle text-label-sm whitespace-nowrap ${
        onDark ? 'bg-white/20 text-white' : tone
      }`}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      <span aria-hidden="true">{amount.trim() || '0%'}</span>
      <span className="sr-only">
        {word}
        {amount} on {period}
      </span>
    </span>
  );
}
