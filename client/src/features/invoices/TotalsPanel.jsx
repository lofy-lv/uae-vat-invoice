import { formatAED } from '@uae-vat-invoice/shared';
import Card from '../../components/ui/Card.jsx';
import VatBreakdown from './VatBreakdown.jsx';

function Row({ label, value, negative = false }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium tabular-nums">
        {negative && value > 0 ? '− ' : ''}
        {formatAED(value)}
      </dd>
    </div>
  );
}

/** Live totals, with the form's buttons passed in as children. */
export default function TotalsPanel({
  totals,
  vatBreakdown,
  reverseCharge,
  skipped = 0,
  children,
}) {
  return (
    <Card
      aria-labelledby="invoice-summary"
      className="space-y-4 p-4 md:p-6 split:sticky split:top-6"
    >
      <h2 id="invoice-summary" className="text-title-md">
        Summary
      </h2>
      <dl className="space-y-2">
        <Row label="Subtotal" value={totals.subtotalFils} />
        <Row label="Discount" value={totals.discountFils} negative />
        <Row label="Taxable amount" value={totals.taxableFils} />
        <Row label="VAT" value={totals.vatFils} />
      </dl>

      <VatBreakdown vatBreakdown={vatBreakdown} />

      {reverseCharge && (
        <p className="text-body-sm text-on-warning-soft">
          Reverse charge: VAT is 0 on this invoice and payable by the customer.
        </p>
      )}

      <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-t pt-4">
        <span className="text-title-md">Grand total</span>
        <span aria-live="polite" className="text-headline tabular-nums text-link">
          {formatAED(totals.grandTotalFils)}
        </span>
      </div>

      {skipped > 0 && (
        <p className="text-xs text-muted">
          {skipped === 1 ? '1 line is' : `${skipped} lines are`} left out until the quantity and
          price are valid.
        </p>
      )}

      {children}
    </Card>
  );
}
