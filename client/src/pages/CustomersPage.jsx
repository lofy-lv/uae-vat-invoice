import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { fetchCustomers, setCustomerArchived } from '../api/customers.js';
import { getErrorMessage } from '../api/client.js';
import { customerKeys } from '../api/queryKeys.js';
import { useDebounce } from '../hooks/useDebounce.js';
import PageHeader from '../components/layout/PageHeader.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import SearchInput from '../components/ui/SearchInput.jsx';
import SidePanel from '../components/ui/SidePanel.jsx';
import { EmptyState, ErrorState } from '../components/ui/States.jsx';
import Switch from '../components/ui/Switch.jsx';
import TableSkeleton from '../components/ui/TableSkeleton.jsx';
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
  const addButton = (
    <Button onClick={() => setPanel({ customer: null })}>
      <Plus aria-hidden="true" className="size-4" />
      Add customer
    </Button>
  );

  return (
    <>
      <PageHeader
        title="Customers"
        count={data && `${data.total} ${data.total === 1 ? 'customer' : 'customers'}`}
        actions={addButton}
      />

      <div className="space-y-4 lg:space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 lg:rounded-lg lg:border lg:bg-surface lg:p-4 lg:shadow-card">
          <SearchInput
            aria-label="Search customers by name or TRN"
            placeholder="Search customers or TRN"
            className="w-full sm:w-80"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
          <Switch
            label="Show archived"
            className="w-full px-1 sm:w-auto"
            checked={showArchived}
            onChange={(event) => {
              setShowArchived(event.target.checked);
              setPage(1);
            }}
          />
        </div>

        {customers.isPending && <TableSkeleton label="Loading customers" />}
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
            action={!hasFilter && addButton}
          />
        )}
        {data && data.items.length > 0 && (
          <Card
            plainOnMobile
            className={`transition-opacity ${customers.isPlaceholderData ? 'opacity-60' : ''}`}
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
          </Card>
        )}
      </div>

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
    </>
  );
}
