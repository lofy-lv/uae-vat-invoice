import { formatAED } from '@uae-vat-invoice/shared';
import VatBreakdown from './VatBreakdown.jsx';

function Row({ label, value, negative = false }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <dt className="text-slate-400">{label}</dt>
      <dd className="tabular-nums text-slate-200">
        {negative && value > 0 ? '− ' : ''}
        {formatAED(value)}
      </dd>
    </div>
  );
}

export default function TotalsPanel({ totals, vatBreakdown, reverseCharge, skipped = 0 }) {
  return (
    <section
      aria-label="Invoice totals"
      className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/40 p-5"
    >
      <dl className="space-y-2">
        <Row label="Subtotal" value={totals.subtotalFils} />
        <Row label="Discount" value={totals.discountFils} negative />
        <Row label="Taxable amount" value={totals.taxableFils} />
        <Row label="VAT" value={totals.vatFils} />
      </dl>

      <VatBreakdown vatBreakdown={vatBreakdown} />

      {reverseCharge && (
        <p className="text-xs text-amber-300">
          Reverse charge: VAT is 0 on this invoice and payable by the customer.
        </p>
      )}

      <div className="flex items-baseline justify-between gap-4 border-t border-slate-800 pt-3">
        <span className="font-medium text-slate-100">Grand total</span>
        <span aria-live="polite" className="text-xl font-semibold tabular-nums text-emerald-300">
          {formatAED(totals.grandTotalFils)}
        </span>
      </div>

      {skipped > 0 && (
        <p className="text-xs text-slate-500">
          {skipped === 1 ? '1 line is' : `${skipped} lines are`} left out until the quantity and
          price are valid.
        </p>
      )}
    </section>
  );
}
