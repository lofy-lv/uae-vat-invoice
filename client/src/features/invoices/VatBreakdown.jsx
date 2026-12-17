import { formatAED, RATE_LABELS } from '@uae-vat-invoice/shared';

export default function VatBreakdown({ vatBreakdown }) {
  if (vatBreakdown.length === 0) return null;

  return (
    <div className="space-y-1 rounded-md bg-surface-raised px-3 py-2">
      <p className="text-label-sm">VAT by rate</p>
      {vatBreakdown.map(({ rateCode, taxableFils, vatFils }) => (
        <div key={rateCode} className="flex justify-between gap-4 text-xs text-muted">
          <span>
            {RATE_LABELS[rateCode]} on {formatAED(taxableFils)}
          </span>
          <span className="tabular-nums text-on-surface">{formatAED(vatFils)}</span>
        </div>
      ))}
    </div>
  );
}
