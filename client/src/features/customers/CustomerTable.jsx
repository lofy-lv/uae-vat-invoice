import { Archive, ArchiveRestore, Pencil } from 'lucide-react';
import Avatar from '../../components/ui/Avatar.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { formatTrn } from '../../lib/format.js';

const VatBadge = ({ customer }) =>
  customer.isVatRegistered ? (
    <Badge tone="success">VAT registered</Badge>
  ) : (
    <Badge>Not registered</Badge>
  );

function RowActions({ customer, onEdit, onToggleArchive, isBusy }) {
  const ArchiveIcon = customer.isArchived ? ArchiveRestore : Archive;
  const archiveLabel = customer.isArchived ? 'Restore' : 'Archive';
  return (
    <div className="flex justify-end gap-1">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onEdit(customer)}
        aria-label={`Edit ${customer.name}`}
      >
        <Pencil aria-hidden="true" className="size-4" />
        <span className="md:max-xl:hidden">Edit</span>
      </Button>
      <Button
        variant="ghost"
        size="sm"
        isLoading={isBusy}
        onClick={() => onToggleArchive(customer, !customer.isArchived)}
        aria-label={`${archiveLabel} ${customer.name}`}
      >
        {!isBusy && <ArchiveIcon aria-hidden="true" className="size-4" />}
        <span className="md:max-xl:hidden">{archiveLabel}</span>
      </Button>
    </div>
  );
}

function CustomerCard({ customer, actions }) {
  const details = [customer.trn ? formatTrn(customer.trn) : 'No TRN', customer.address?.emirate];
  return (
    <div className="rounded-lg border bg-surface p-4 shadow-card">
      <div className="flex items-center gap-2">
        <Avatar name={customer.name} size="md" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-label-lg">{customer.name}</p>
          <p className="text-xs text-muted">{details.filter(Boolean).join(' · ')}</p>
          {customer.email && <p className="truncate text-xs text-muted">{customer.email}</p>}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <VatBadge customer={customer} />
          {customer.isArchived && <Badge>Archived</Badge>}
        </div>
      </div>
      <div className="-mb-2 mt-2 flex items-center justify-between border-t pt-2">
        <p className="text-xs text-muted">
          {customer.invoiceCount} {customer.invoiceCount === 1 ? 'invoice' : 'invoices'}
        </p>
        {actions}
      </div>
    </div>
  );
}

export default function CustomerTable({ customers, onEdit, onToggleArchive, busyId }) {
  const actionsFor = (customer) => (
    <RowActions
      customer={customer}
      onEdit={onEdit}
      onToggleArchive={onToggleArchive}
      isBusy={busyId === customer._id}
    />
  );

  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (customer) => (
        <div className="flex items-center gap-2">
          <Avatar name={customer.name} />
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-label-lg">
              {customer.name}
              {customer.isArchived && <Badge>Archived</Badge>}
            </p>
            {customer.email && <p className="text-xs text-muted">{customer.email}</p>}
          </div>
        </div>
      ),
    },
    {
      key: 'trn',
      header: 'TRN',
      className: 'whitespace-nowrap text-body-sm tabular-nums text-muted',
      render: (customer) => (customer.trn ? formatTrn(customer.trn) : '—'),
    },
    {
      key: 'emirate',
      header: 'Emirate',
      className: 'whitespace-nowrap',
      render: (customer) => customer.address?.emirate ?? '—',
    },
    { key: 'vat', header: 'VAT status', render: (customer) => <VatBadge customer={customer} /> },
    {
      key: 'invoices',
      header: 'Invoices',
      align: 'right',
      className: 'tabular-nums',
      render: (customer) => customer.invoiceCount,
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      render: actionsFor,
    },
  ];

  return (
    <DataTable
      caption="Customers"
      columns={columns}
      rows={customers}
      renderCard={(customer) => <CustomerCard customer={customer} actions={actionsFor(customer)} />}
    />
  );
}
