import { Ban, CircleCheck, FilePlus } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import { createdAtFromId, formatDateTime } from '../../lib/format.js';

/** What happened to the invoice, newest first. */
export default function InvoiceActivity({ invoice }) {
  const events = [
    invoice.voidedAt && {
      title: 'Voided',
      at: invoice.voidedAt,
      detail: invoice.voidReason,
      icon: Ban,
      tone: 'bg-danger-soft text-on-danger-soft',
    },
    invoice.issuedAt && {
      title: 'Issued',
      at: invoice.issuedAt,
      icon: CircleCheck,
      tone: 'bg-success-soft text-on-success-soft',
    },
    {
      title: 'Created',
      at: createdAtFromId(invoice._id),
      icon: FilePlus,
      tone: 'bg-primary-soft text-link',
    },
  ].filter(Boolean);

  return (
    <Card aria-labelledby="invoice-activity" className="p-4 md:p-6">
      <h2 id="invoice-activity" className="text-title-md">
        Activity
      </h2>
      <ol className="mt-3 space-y-4">
        {events.map(({ title, at, detail, icon: Icon, tone }) => (
          <li key={title} className="flex gap-2">
            <span
              aria-hidden="true"
              className={`flex size-8 shrink-0 items-center justify-center rounded-full ${tone}`}
            >
              <Icon className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-label-lg">{title}</p>
              <p className="wrap-break-word text-body-sm text-muted">
                {formatDateTime(at)}
                {detail && ` · ${detail}`}
              </p>
            </div>
          </li>
        ))}
      </ol>
      {invoice.status === 'draft' && (
        <p className="mt-4 border-t pt-4 text-body-sm text-muted">
          Not issued yet. No invoice number until you issue it.
        </p>
      )}
    </Card>
  );
}
