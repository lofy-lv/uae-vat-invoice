import { formatAED, RATE_LABELS } from '@uae-vat-invoice/shared';

export default function VatBreakdown({ vatBreakdown }) {
  if (vatBreakdown.length === 0) return null;

  return (
    <div className="space-y-1 rounded-md bg-slate-950/60 px-3 py-2">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">VAT by rate</p>
      {vatBreakdown.map(({ rateCode, taxableFils, vatFils }) => (
        <div key={rateCode} className="flex justify-between gap-4 text-xs text-slate-400">
          <span>
            {RATE_LABELS[rateCode]} on {formatAED(taxableFils)}
          </span>
          <span className="tabular-nums text-slate-300">{formatAED(vatFils)}</span>
        </div>
      ))}
    </div>
  );
}
