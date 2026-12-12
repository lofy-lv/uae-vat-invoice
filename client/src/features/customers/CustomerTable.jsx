import { Archive, ArchiveRestore, Pencil } from 'lucide-react';
import { formatTrn } from '../../lib/format.js';
import Button from '../../components/ui/Button.jsx';

const th = 'px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-400';
const td = 'px-4 py-3 align-top';

export default function CustomerTable({ customers, onEdit, onToggleArchive, busyId }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800">
      <table className="min-w-full divide-y divide-slate-800 text-sm">
        <thead className="bg-slate-900/60">
          <tr>
            <th scope="col" className={th}>
              Name
            </th>
            <th scope="col" className={th}>
              TRN
            </th>
            <th scope="col" className={th}>
              Emirate
            </th>
            <th scope="col" className={th}>
              VAT registered
            </th>
            <th scope="col" className={`${th} text-right`}>
              Invoices
            </th>
            <th scope="col" className={`${th} text-right`}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {customers.map((customer) => (
            <tr key={customer._id} className={customer.isArchived ? 'text-slate-500' : undefined}>
              <td className={td}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-slate-100">{customer.name}</span>
                  {customer.isArchived && (
                    <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                      Archived
                    </span>
                  )}
                </div>
                {customer.email && <p className="text-xs text-slate-400">{customer.email}</p>}
              </td>
              <td className={`${td} whitespace-nowrap font-mono text-xs`}>
                {customer.trn ? formatTrn(customer.trn) : '—'}
              </td>
              <td className={`${td} whitespace-nowrap`}>{customer.address?.emirate ?? '—'}</td>
              <td className={td}>{customer.isVatRegistered ? 'Yes' : 'No'}</td>
              <td className={`${td} text-right tabular-nums`}>{customer.invoiceCount}</td>
              <td className={`${td} text-right`}>
                <div className="flex justify-end gap-1">
                  <Button
                    variant="ghost"
                    className="px-2.5 py-1.5"
                    onClick={() => onEdit(customer)}
                    aria-label={`Edit ${customer.name}`}
                  >
                    <Pencil aria-hidden="true" className="size-4" />
                    <span className="hidden lg:inline">Edit</span>
                  </Button>
                  <Button
                    variant="ghost"
                    className="px-2.5 py-1.5"
                    isLoading={busyId === customer._id}
                    onClick={() => onToggleArchive(customer, !customer.isArchived)}
                    aria-label={`${customer.isArchived ? 'Restore' : 'Archive'} ${customer.name}`}
                  >
                    {busyId !== customer._id &&
                      (customer.isArchived ? (
                        <ArchiveRestore aria-hidden="true" className="size-4" />
                      ) : (
                        <Archive aria-hidden="true" className="size-4" />
                      ))}
                    <span className="hidden lg:inline">
                      {customer.isArchived ? 'Restore' : 'Archive'}
                    </span>
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
