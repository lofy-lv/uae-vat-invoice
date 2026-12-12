import { formatAED, formatAmount, RATE_LABELS } from '@uae-vat-invoice/shared';
import { formatDate } from '../../lib/format.js';

const WATERMARKS = { draft: 'DRAFT - NOT A TAX INVOICE', void: 'VOID' };
const REVERSE_CHARGE_STATEMENT = 'VAT payable under the reverse charge mechanism';

const addressLines = (address = {}) =>
  [
    address.line1,
    address.line2,
    [address.city, address.emirate].filter(Boolean).join(', '),
    'United Arab Emirates',
  ].filter(Boolean);

const rateLabel = (line) => (line.vatRateCode === 'EX' ? 'Exempt' : `${line.vatRatePercent}%`);

function Party({ title, party }) {
  if (!party) {
    return <p className="text-sm text-slate-500">{title}: loading…</p>;
  }
  const contact = [party.email, party.phone].filter(Boolean).join('  |  ');
  return (
    <div className="text-sm leading-snug">
      <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{title}</p>
      <p className="mt-1 text-base font-bold">{party.legalName ?? party.name ?? '—'}</p>
      {party.tradeName && <p>Trading as {party.tradeName}</p>}
      {addressLines(party.address).map((line) => (
        <p key={line}>{line}</p>
      ))}
      {party.trn && <p className="mt-1 font-bold">TRN: {party.trn}</p>}
      {contact && <p className="mt-1 text-slate-500">{contact}</p>}
    </div>
  );
}

/**
 * The invoice as it will print: same sections, order and wording as the PDF. Rendered on a
 * white "paper" card even in dark mode, because it represents the document the customer gets.
 */
export default function InvoicePreview({ invoice, supplier, customer }) {
  const { totals, vatBreakdown } = invoice;
  const watermark = WATERMARKS[invoice.status];
  const meta = [
    ['Invoice number', invoice.invoiceNumber ?? 'Not issued (draft)'],
    ['Date of issue', formatDate(invoice.issueDate)],
    ['Date of supply', formatDate(invoice.supplyDate)],
    ...(invoice.dueDate ? [['Due date', formatDate(invoice.dueDate)]] : []),
  ];
  const bank = [
    supplier?.bankName && `Bank: ${supplier.bankName}`,
    supplier?.iban && `IBAN: ${supplier.iban}`,
    supplier?.legalName && `Account name: ${supplier.legalName}`,
  ].filter(Boolean);

  return (
    <article
      aria-label="Invoice preview"
      className="relative overflow-hidden rounded-lg bg-white p-6 text-slate-900 shadow-xl sm:p-10"
    >
      {watermark && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <span
            className={`rotate-[-35deg] whitespace-nowrap font-black text-red-700/10 ${watermark.length > 6 ? 'text-4xl sm:text-6xl' : 'text-8xl sm:text-9xl'}`}
          >
            {watermark}
          </span>
        </div>
      )}

      <div className="relative space-y-8">
        <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <h2 className="text-3xl font-bold tracking-tight">Tax Invoice</h2>
          <dl className="grid grid-cols-[auto_auto] gap-x-6 gap-y-1 text-sm">
            {meta.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-slate-500">{label}</dt>
                <dd className="text-right font-bold">{value}</dd>
              </div>
            ))}
          </dl>
        </header>

        <div className="grid gap-6 sm:grid-cols-2">
          <Party title="From" party={supplier} />
          <Party title="Bill to" party={customer} />
        </div>

        {invoice.status === 'void' && (
          <p className="rounded border border-red-700 px-3 py-2 text-sm font-bold text-red-700">
            VOID on {formatDate(invoice.voidedAt)}. Reason: {invoice.voidReason}
          </p>
        )}

        <div>
          <p className="mb-1 text-xs text-slate-500">All amounts in AED</p>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-100 text-xs">
                <tr>
                  <th scope="col" className="px-2 py-2 text-left font-bold">
                    Description
                  </th>
                  <th scope="col" className="px-2 py-2 text-right font-bold">
                    Qty
                  </th>
                  <th scope="col" className="px-2 py-2 text-right font-bold">
                    Unit price
                  </th>
                  <th scope="col" className="px-2 py-2 text-right font-bold">
                    Discount
                  </th>
                  <th scope="col" className="px-2 py-2 text-right font-bold">
                    VAT %
                  </th>
                  <th scope="col" className="px-2 py-2 text-right font-bold">
                    VAT
                  </th>
                  <th scope="col" className="px-2 py-2 text-right font-bold">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 tabular-nums">
                {invoice.lineItems.map((line, index) => (
                  <tr key={index}>
                    <td className="min-w-48 px-2 py-2">{line.description}</td>
                    <td className="px-2 py-2 text-right">{line.quantity}</td>
                    <td className="px-2 py-2 text-right">{formatAmount(line.unitPriceFils)}</td>
                    <td className="px-2 py-2 text-right">
                      {line.discountFils ? formatAmount(line.discountFils) : '-'}
                    </td>
                    <td className="px-2 py-2 text-right">{rateLabel(line)}</td>
                    <td className="px-2 py-2 text-right">{formatAmount(line.vatFils)}</td>
                    <td className="px-2 py-2 text-right">{formatAmount(line.totalFils)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid gap-8 sm:grid-cols-2">
          <div>
            <h3 className="font-bold">VAT summary</h3>
            <table className="mt-2 w-full text-sm tabular-nums">
              <thead className="text-xs text-slate-500">
                <tr>
                  <th scope="col" className="py-1 text-left font-bold">
                    Rate
                  </th>
                  <th scope="col" className="py-1 text-right font-bold">
                    Taxable (AED)
                  </th>
                  <th scope="col" className="py-1 text-right font-bold">
                    VAT (AED)
                  </th>
                </tr>
              </thead>
              <tbody>
                {vatBreakdown.map((row) => (
                  <tr key={row.rateCode}>
                    <td className="py-0.5">{RATE_LABELS[row.rateCode]}</td>
                    <td className="py-0.5 text-right">{formatAmount(row.taxableFils)}</td>
                    <td className="py-0.5 text-right">{formatAmount(row.vatFils)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <dl className="space-y-1 text-sm tabular-nums">
            {[
              ['Subtotal', formatAED(totals.subtotalFils)],
              [
                'Discount',
                totals.discountFils ? `- ${formatAED(totals.discountFils)}` : formatAED(0),
              ],
              ['Taxable amount', formatAED(totals.taxableFils)],
              ['VAT', formatAED(totals.vatFils)],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-slate-500">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-4 border-t-2 border-slate-900 pt-2 text-base font-bold">
              <dt>Grand total</dt>
              <dd>{formatAED(totals.grandTotalFils)}</dd>
            </div>
          </dl>
        </div>

        {invoice.reverseCharge && <p className="text-sm font-bold">{REVERSE_CHARGE_STATEMENT}</p>}

        {invoice.notes && (
          <div className="text-sm">
            <h3 className="font-bold">Notes</h3>
            <p className="mt-1 whitespace-pre-line">{invoice.notes}</p>
          </div>
        )}

        {(supplier?.bankName || supplier?.iban) && (
          <div className="text-sm">
            <h3 className="font-bold">Bank details</h3>
            {bank.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
