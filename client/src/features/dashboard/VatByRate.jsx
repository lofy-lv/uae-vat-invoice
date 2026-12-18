import { formatAED } from '@uae-vat-invoice/shared';
import Card from '../../components/ui/Card.jsx';
import { formatPercent as percent } from '../../lib/format.js';
import SegmentedBar from './SegmentedBar.jsx';

const CATEGORIES = {
  SR: { label: 'Standard rated (5%)', fill: 'bg-chart-1' },
  ZR: { label: 'Zero-rated (0%)', fill: 'bg-chart-2', note: 'No VAT, e.g. exports' },
  EX: { label: 'Exempt', fill: 'bg-chart-3', note: 'Outside VAT' },
  RC: { label: 'Reverse charge', fill: 'bg-chart-4', note: 'Customer accounts for VAT' },
};

/** The month's taxable amount (before VAT) split by VAT treatment, as on the VAT return. */
export default function VatByRate({ categories, monthLabel }) {
  const parts = categories.map((category) => ({
    ...category,
    ...CATEGORIES[category.category],
    key: category.category,
    value: category.taxableFils,
  }));
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  const standard = parts.find((part) => part.key === 'SR');
  const outputVatFils = parts.reduce((sum, part) => sum + part.vatFils, 0);

  return (
    <Card aria-labelledby="vat-by-rate" className="flex h-full flex-col gap-6 p-4 lg:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="vat-by-rate" className="text-title-md">
            VAT by rate
          </h2>
          <p className="mt-1 text-body-sm text-muted">This month, amounts before VAT</p>
        </div>
        {total > 0 && (
          <p className="text-body-sm whitespace-nowrap text-muted">
            {percent(standard.value / total)} standard
          </p>
        )}
      </div>
      {total === 0 ? (
        <p className="text-body-md text-muted">No invoices issued this month yet.</p>
      ) : (
        <>
          <p className="text-headline font-bold tabular-nums">{formatAED(total)}</p>
          <SegmentedBar
            parts={parts}
            label="Amount before VAT by rate"
            describe={(part) => formatAED(part.value)}
          />
          <ul className="space-y-4">
            {parts
              .filter((part) => part.value > 0)
              .map((part) => (
                <li key={part.key} className="flex items-center gap-2 text-body-md">
                  <span
                    aria-hidden="true"
                    className={`size-2.5 shrink-0 rounded-full ${part.fill}`}
                  />
                  <span className="min-w-0 flex-1">
                    {part.label}
                    <span className="block text-body-sm text-muted tabular-nums">
                      {part.note ?? `VAT ${formatAED(part.vatFils)}`}
                    </span>
                  </span>
                  <span className="text-label-lg whitespace-nowrap tabular-nums">
                    {formatAED(part.value)}
                  </span>
                </li>
              ))}
          </ul>
        </>
      )}
      <div className="mt-auto flex items-center justify-between gap-4 border-t pt-4">
        <span className="text-body-sm text-muted">Total output VAT ({monthLabel})</span>
        <span className="text-label-lg whitespace-nowrap tabular-nums">
          {formatAED(outputVatFils)}
        </span>
      </div>
    </Card>
  );
}
