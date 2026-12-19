import { formatAED, formatAmount, RATE_LABELS } from '@uae-vat-invoice/shared';
import { formatDate } from '../../lib/format.js';
import BusinessLogo from '../../components/layout/BusinessLogo.jsx';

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

const COLUMNS = [
  { label: '#', render: (line, index) => index + 1 },
  { label: 'Description', render: (line) => line.description, className: 'w-full min-w-40' },
  { label: 'Qty', render: (line) => line.quantity, right: true },
  { label: 'Unit price', render: (line) => formatAmount(line.unitPriceFils), right: true },
  {
    label: 'Discount',
    render: (line) => (line.discountFils ? formatAmount(line.discountFils) : '-'),
    right: true,
  },
  { label: 'VAT %', render: rateLabel, right: true },
  { label: 'VAT', render: (line) => formatAmount(line.vatFils), right: true },
  {
    label: 'Total',
    render: (line) => formatAmount(line.totalFils),
    right: true,
    className: 'font-semibold',
  },
];

const SectionLabel = ({ as: Tag = 'h3', children }) => (
  <Tag className="text-label-sm uppercase tracking-wide text-muted">{children}</Tag>
);

function Party({ title, party }) {
  if (!party) return <p className="text-body-sm text-muted">{title}: loading…</p>;

  const contact = [party.email, party.phone].filter(Boolean).join('  |  ');
  return (
    <div className="space-y-0.5 text-body-sm">
      <SectionLabel>{title}</SectionLabel>
      <p className="text-title-md">{party.legalName ?? party.name ?? '—'}</p>
      {party.tradeName && <p>Trading as {party.tradeName}</p>}
      {addressLines(party.address).map((line) => (
        <p key={line} className="text-muted">
          {line}
        </p>
      ))}
      {party.trn && <p className="font-semibold">TRN: {party.trn}</p>}
      {contact && <p className="wrap-break-word text-muted">{contact}</p>}
    </div>
  );
}

function LineItems({ lines }) {
  return (
    <div>
      <p className="mb-1 text-xs text-muted">All amounts in AED</p>
      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full text-body-sm">
          <thead className="border-y border-on-surface text-label-sm">
            <tr>
              {COLUMNS.map(({ label, right }) => (
                <th
                  key={label}
                  scope="col"
                  className={`whitespace-nowrap px-1.5 py-2 ${right ? 'text-right' : 'text-left'}`}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y border-b tabular-nums">
            {lines.map((line, index) => (
              <tr key={index}>
                {COLUMNS.map(({ label, render, right, className = '' }) => (
                  <td
                    key={label}
                    className={`px-1.5 py-2 align-top ${right ? 'whitespace-nowrap text-right' : ''} ${className}`}
                  >
                    {render(line, index)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="divide-y border-y md:hidden">
        {lines.map((line, index) => (
          <li key={index} className="flex justify-between gap-4 py-3">
            <div className="min-w-0 text-body-sm">
              <p className="wrap-break-word">{line.description}</p>
              <p className="text-xs text-muted">
                {line.quantity} × {formatAmount(line.unitPriceFils)}
                {line.discountFils > 0 && ` · Discount ${formatAmount(line.discountFils)}`}
                {` · ${rateLabel(line)} · VAT ${formatAmount(line.vatFils)}`}
              </p>
            </div>
            <p className="shrink-0 text-label-lg tabular-nums">{formatAmount(line.totalFils)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function VatSummary({ rows }) {
  return (
    <div>
      <SectionLabel>VAT summary</SectionLabel>
      <table className="mt-2 w-full border text-body-sm tabular-nums">
        <thead className="text-label-sm">
          <tr>
            <th scope="col" className="p-2 text-left">
              Rate
            </th>
            <th scope="col" className="p-2 text-right">
              Taxable (AED)
            </th>
            <th scope="col" className="p-2 text-right">
              VAT (AED)
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.rateCode} className="border-t">
              <td className="p-2">{RATE_LABELS[row.rateCode]}</td>
              <td className="p-2 text-right">{formatAmount(row.taxableFils)}</td>
              <td className="p-2 text-right">{formatAmount(row.vatFils)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Totals({ totals, isVoid }) {
  const rows = [
    ['Subtotal', formatAED(totals.subtotalFils)],
    ['Discount', totals.discountFils ? `- ${formatAED(totals.discountFils)}` : formatAED(0)],
    ['Taxable amount', formatAED(totals.taxableFils)],
    ['VAT', formatAED(totals.vatFils)],
  ];
  return (
    <dl className="space-y-1 rounded-md border p-4 text-body-sm tabular-nums">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-muted">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 border-t border-on-surface pt-2">
        <dt className="text-title-md">Grand total</dt>
        <dd className={`text-title-lg ${isVoid ? 'text-muted line-through' : 'text-link'}`}>
          {formatAED(totals.grandTotalFils)}
        </dd>
      </div>
    </dl>
  );
}

/**
 * The invoice as it will print: same sections, order and wording as the PDF. Rendered on a
 * white "paper" card even in dark mode, because it represents the document the customer gets.
 */
export default function InvoicePreview({ invoice, supplier, customer }) {
  const watermark = WATERMARKS[invoice.status];
  const isVoid = invoice.status === 'void';
  const meta = [
    ['Invoice number', invoice.invoiceNumber ?? 'Not issued (draft)'],
    ['Date of issue', formatDate(invoice.issueDate)],
    ['Date of supply', formatDate(invoice.supplyDate)],
    ...(invoice.dueDate ? [['Due date', formatDate(invoice.dueDate)]] : []),
  ];
  const hasBank = Boolean(supplier?.bankName || supplier?.iban);
  const bank = [
    supplier?.bankName && `Bank: ${supplier.bankName}`,
    supplier?.iban && `IBAN: ${supplier.iban}`,
    supplier?.legalName && `Account name: ${supplier.legalName}`,
  ].filter(Boolean);

  return (
    <article
      aria-label="Invoice preview"
      className="paper relative overflow-hidden rounded-lg border bg-surface p-4 text-on-surface shadow-paper md:p-8"
    >
      {watermark && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <span
            className={`-rotate-35 whitespace-nowrap font-bold text-danger/15 ${watermark.length > 6 ? 'text-2xl sm:text-5xl' : 'text-8xl tracking-widest sm:text-9xl'}`}
          >
            {watermark}
          </span>
        </div>
      )}

      <div className="relative space-y-6">
        <header className="flex flex-col gap-4 border-b-2 border-primary pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-3">
            <BusinessLogo logoId={supplier?.logoId} size={supplier?.logoSize} />
            <h2 className={supplier?.logoId ? 'text-headline' : 'text-display'}>Tax Invoice</h2>
            <Party title="From" party={supplier} />
          </div>
          <dl className="grid shrink-0 grid-cols-[auto_auto] gap-x-6 gap-y-1.5 rounded-md border p-4 text-body-sm">
            {meta.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted">{label}</dt>
                <dd className="text-right font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </header>

        <Party title="Bill to" party={customer} />

        {isVoid && (
          <p className="rounded-md border border-danger px-3 py-2 text-body-sm font-semibold text-on-danger-soft">
            VOID on {formatDate(invoice.voidedAt)}. Reason: {invoice.voidReason}
          </p>
        )}

        <LineItems lines={invoice.lineItems} />

        <div className="grid items-start gap-6 md:grid-cols-2">
          <VatSummary rows={invoice.vatBreakdown} />
          <Totals totals={invoice.totals} isVoid={isVoid} />
        </div>

        {invoice.reverseCharge && (
          <p className="text-body-sm font-semibold">{REVERSE_CHARGE_STATEMENT}</p>
        )}

        {(invoice.notes || hasBank) && (
          <div className="grid gap-6 border-t pt-4 text-body-sm md:grid-cols-2">
            {invoice.notes && (
              <div className="min-w-0">
                <SectionLabel>Notes</SectionLabel>
                <p className="mt-1 whitespace-pre-line wrap-break-word">{invoice.notes}</p>
              </div>
            )}
            {hasBank && (
              <div className="min-w-0">
                <SectionLabel>Bank details</SectionLabel>
                <div className="mt-1 space-y-0.5 wrap-break-word">
                  {bank.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
