import { formatAED } from '@uae-vat-invoice/shared';

const RADIUS = 25;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Headline figure of the month, with a ring for issued invoices against open drafts. */
export default function BilledCard({ totalBilledFils, issuedCount, draftCount }) {
  const all = issuedCount + draftCount;
  const share = all === 0 ? 0 : issuedCount / all;

  return (
    <div className="col-span-2 flex items-center justify-between gap-4 rounded-lg bg-linear-to-br from-primary to-gradient-end p-4 text-white shadow-hero lg:p-6 xl:col-span-1">
      <div className="min-w-0">
        <dt className="text-body-sm">Billed this month, incl. VAT</dt>
        <dd className="mt-2 wrap-break-word text-[1.75rem] font-bold leading-9 tracking-tight tabular-nums xl:text-headline xl:font-bold split:text-[1.75rem] split:leading-9">
          {formatAED(totalBilledFils)}
        </dd>
        <dd className="mt-3 flex items-center gap-2 text-body-sm">
          <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-white" />
          {issuedCount} issued / {draftCount} open {draftCount === 1 ? 'draft' : 'drafts'}
        </dd>
      </div>
      <dd aria-hidden="true" className="relative size-16 shrink-0">
        <svg viewBox="0 0 64 64" fill="none" strokeWidth="6" className="-rotate-90">
          <circle cx="32" cy="32" r={RADIUS} className="stroke-white/25" />
          {share > 0 && (
            <circle
              cx="32"
              cy="32"
              r={RADIUS}
              strokeLinecap="round"
              strokeDasharray={`${share * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
              className="stroke-white"
            />
          )}
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-label-sm">
          {Math.round(share * 100)}%
        </span>
      </dd>
    </div>
  );
}
