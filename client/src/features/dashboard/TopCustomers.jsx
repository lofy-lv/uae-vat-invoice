import { Link } from 'react-router';
import { formatAED } from '@uae-vat-invoice/shared';
import Avatar from '../../components/ui/Avatar.jsx';
import Card from '../../components/ui/Card.jsx';

const dayMonth = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

/** Customers billed the most over the last six months; each opens the Customers page. */
export default function TopCustomers({ customers }) {
  const highest = customers[0]?.billedFils ?? 0;

  return (
    <Card aria-labelledby="top-customers" className="flex h-full flex-col gap-4 p-4 lg:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="top-customers" className="text-title-md">
            Top customers
          </h2>
          <p className="mt-1 text-body-sm text-muted">Last 6 months, by amount billed</p>
        </div>
        <Link to="/customers" className="shrink-0 text-label-lg text-link hover:underline">
          View all
        </Link>
      </div>
      {customers.length === 0 ? (
        <p className="text-body-md text-muted">No invoices issued in the last 6 months.</p>
      ) : (
        <ol className="space-y-1">
          {customers.map((customer) => (
            <li key={customer.customerId}>
              <Link
                to={`/customers?${new URLSearchParams({ search: customer.name })}`}
                className="-mx-2 block rounded-md px-2 py-2 hover:bg-surface-raised"
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-3">
                    <Avatar name={customer.name} />
                    <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                      <span className="text-body-md">{customer.name}</span>
                      <span className="text-body-sm text-muted">
                        {customer.invoiceCount}{' '}
                        {customer.invoiceCount === 1 ? 'invoice' : 'invoices'} ·{' '}
                        {dayMonth.format(new Date(customer.lastIssueDate))}
                      </span>
                    </span>
                  </span>
                  <span className="text-label-lg whitespace-nowrap tabular-nums">
                    {formatAED(customer.billedFils)}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="mt-2 block h-1.5 overflow-hidden rounded-full bg-surface-raised"
                >
                  <span
                    className="block h-full rounded-full bg-chart-1"
                    style={{ width: `${(customer.billedFils / highest) * 100}%` }}
                  />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
