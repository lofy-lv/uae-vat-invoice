import { Link } from 'react-router';
import { formatAED } from '@uae-vat-invoice/shared';
import Avatar from '../../components/ui/Avatar.jsx';
import Card from '../../components/ui/Card.jsx';
import { formatDate } from '../../lib/format.js';

/** Customers billed the most over the last six months; each opens the Customers page. */
export default function TopCustomers({ customers }) {
  const highest = customers[0]?.billedFils ?? 0;

  return (
    <Card aria-labelledby="top-customers" className="flex flex-col p-4 lg:p-6">
      <h2 id="top-customers" className="text-title-md">
        Top customers
      </h2>
      <p className="text-body-sm text-muted">Last 6 months, by amount billed</p>
      {customers.length === 0 ? (
        <p className="mt-4 text-body-md text-muted">No invoices issued in the last 6 months.</p>
      ) : (
        <ol className="mt-3 space-y-1">
          {customers.map((customer) => (
            <li key={customer.customerId}>
              <Link
                to={`/customers?${new URLSearchParams({ search: customer.name })}`}
                className="-mx-2 flex items-center gap-3 rounded-md px-2 py-2 hover:bg-surface-raised"
              >
                <Avatar name={customer.name} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-label-lg">{customer.name}</span>
                    <span className="shrink-0 text-label-lg tabular-nums">
                      {formatAED(customer.billedFils)}
                    </span>
                  </span>
                  <span className="block text-body-sm text-muted">
                    {customer.invoiceCount} {customer.invoiceCount === 1 ? 'invoice' : 'invoices'} ·
                    last {formatDate(customer.lastIssueDate)}
                  </span>
                  <span
                    aria-hidden="true"
                    className="mt-1.5 block h-1.5 rounded-full bg-surface-raised"
                  >
                    <span
                      className="block h-full rounded-full bg-chart-1"
                      style={{ width: `${(customer.billedFils / highest) * 100}%` }}
                    />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
