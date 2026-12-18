import { formatAED } from '@uae-vat-invoice/shared';
import Card from '../../components/ui/Card.jsx';
import SegmentedBar from './SegmentedBar.jsx';

const CATEGORIES = {
  SR: { label: 'Standard rated, 5%', fill: 'bg-chart-1', ink: 'text-white dark:text-slate-900' },
  ZR: { label: 'Zero-rated', fill: 'bg-chart-2', ink: 'text-slate-900' },
  EX: { label: 'Exempt', fill: 'bg-chart-3', ink: 'text-slate-900' },
  RC: { label: 'Reverse charge', fill: 'bg-chart-4', ink: 'text-slate-900' },
};

const vatNote = (part) => {
  if (part.category === 'RC') return 'Customer accounts for the VAT';
  if (part.category === 'SR') return `VAT ${formatAED(part.vatFils)}`;
  return 'No VAT';
};

/** The month's taxable amount (before VAT) split by VAT treatment, as on the VAT return. */
export default function VatByRate({ categories }) {
  const parts = categories.map((category) => ({
    ...category,
    ...CATEGORIES[category.category],
    key: category.category,
    value: category.taxableFils,
  }));
  const total = parts.reduce((sum, part) => sum + part.value, 0);

  return (
    <Card aria-labelledby="vat-by-rate" className="flex flex-col p-4 lg:p-6">
      <h2 id="vat-by-rate" className="text-title-md">
        VAT by rate
      </h2>
      <p className="text-body-sm text-muted">This month, amounts before VAT</p>
      {total === 0 ? (
        <p className="mt-4 text-body-md text-muted">No invoices issued this month yet.</p>
      ) : (
        <>
          <p className="mt-4 text-headline font-bold">{formatAED(total)}</p>
          <div className="mt-4">
            <SegmentedBar
              parts={parts}
              label="Amount before VAT by rate"
              describe={(part) => formatAED(part.value)}
            />
          </div>
          <ul className="mt-4 space-y-3">
            {parts
              .filter((part) => part.value > 0)
              .map((part) => (
                <li key={part.key} className="flex items-start gap-3 text-body-md">
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 size-2.5 shrink-0 rounded-full ${part.fill}`}
                  />
                  <span className="min-w-0 flex-1">
                    {part.label}
                    <span className="block text-body-sm text-muted">{vatNote(part)}</span>
                  </span>
                  <span className="font-semibold tabular-nums">{formatAED(part.value)}</span>
                </li>
              ))}
          </ul>
        </>
      )}
    </Card>
  );
}
