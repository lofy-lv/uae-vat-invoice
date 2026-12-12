import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Users } from 'lucide-react';
import { toast } from 'sonner';
import { fetchCustomers, setCustomerArchived } from '../api/customers.js';
import { getErrorMessage } from '../api/client.js';
import { customerKeys } from '../api/queryKeys.js';
import { useDebounce } from '../hooks/useDebounce.js';
import Button from '../components/ui/Button.jsx';
import Checkbox from '../components/ui/Checkbox.jsx';
import Input from '../components/ui/Input.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import SidePanel from '../components/ui/SidePanel.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States.jsx';
import CustomerForm from '../features/customers/CustomerForm.jsx';
import CustomerTable from '../features/customers/CustomerTable.jsx';

export default function CustomersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [page, setPage] = useState(1);
  // null: panel closed; { customer: null }: adding; { customer }: editing.
  const [panel, setPanel] = useState(null);

  const debouncedSearch = useDebounce(search.trim(), 300);
  const params = { search: debouncedSearch, archived: showArchived, page };
  const customers = useQuery({
    queryKey: customerKeys.list(params),
    queryFn: () => fetchCustomers(params),
    placeholderData: keepPreviousData,
  });

  const archive = useMutation({ mutationFn: setCustomerArchived });
  const toggleArchive = (customer, isArchived) =>
    archive.mutate(
      { id: customer._id, isArchived },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: customerKeys.all });
          if (isArchived) {
            toast.success(`${customer.name} archived`, {
              action: { label: 'Undo', onClick: () => toggleArchive(customer, false) },
            });
          } else {
            toast.success(`${customer.name} restored`);
          }
        },
        onError: (error) => toast.error(getErrorMessage(error)),
      },
    );

  const closePanel = () => setPanel(null);
  const onSaved = (saved, isEdit) => {
    closePanel();
    toast.success(isEdit ? `${saved.name} updated` : `${saved.name} added`);
  };

  const data = customers.data;
  const hasFilter = Boolean(debouncedSearch);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Customers</h1>
          <p className="mt-1 text-slate-400">
            Save customers once and pick them when you create an invoice.
          </p>
        </div>
        <Button onClick={() => setPanel({ customer: null })}>
          <Plus aria-hidden="true" className="size-4" />
          Add customer
        </Button>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500"
          />
          <Input
            type="search"
            aria-label="Search customers by name or TRN"
            placeholder="Search by name or TRN"
            className="pl-9"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>
        <Checkbox
          label="Show archived"
          checked={showArchived}
          onChange={(event) => {
            setShowArchived(event.target.checked);
            setPage(1);
          }}
        />
      </div>

      {customers.isPending && <LoadingState label="Loading customers" />}
      {customers.isError && (
        <ErrorState
          title="Could not load customers"
          error={customers.error}
          onRetry={() => customers.refetch()}
        />
      )}
      {data && data.items.length === 0 && (
        <EmptyState
          icon={Users}
          title={hasFilter ? 'No customers match your search' : 'No customers yet'}
          description={
            hasFilter
              ? 'Try part of the name, or the full 15-digit TRN.'
              : 'Add the businesses you invoice, so you never retype their details.'
          }
          action={
            !hasFilter && (
              <Button onClick={() => setPanel({ customer: null })}>
                <Plus aria-hidden="true" className="size-4" />
                Add customer
              </Button>
            )
          }
        />
      )}
      {data && data.items.length > 0 && (
        <div
          className={`space-y-4 transition-opacity ${customers.isPlaceholderData ? 'opacity-60' : ''}`}
        >
          <CustomerTable
            customers={data.items}
            onEdit={(customer) => setPanel({ customer })}
            onToggleArchive={toggleArchive}
            busyId={archive.isPending ? archive.variables?.id : null}
          />
          <Pagination
            page={data.page}
            limit={data.limit}
            total={data.total}
            onPageChange={setPage}
            label="customers"
          />
        </div>
      )}

      <SidePanel
        open={panel !== null}
        onClose={closePanel}
        title={panel?.customer ? 'Edit customer' : 'Add customer'}
      >
        {panel && (
          <CustomerForm
            key={panel.customer?._id ?? 'new'}
            customer={panel.customer}
            onSaved={onSaved}
            onCancel={closePanel}
          />
        )}
      </SidePanel>
    </div>
  );
}
