import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { fetchCustomers, setCustomerArchived } from '../api/customers.js';
import { getErrorMessage } from '../api/client.js';
import { customerKeys } from '../api/queryKeys.js';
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
  const [urlParams, setUrlParams] = useSearchParams();
  // The search lives in the URL, so the dashboard can link to a customer and back keeps it.
  const search = urlParams.get('search')?.trim() ?? '';
  const [text, setText] = useState(search);
  const [shownSearch, setShownSearch] = useState(search);
  const timer = useRef(null);
  const [showArchived, setShowArchived] = useState(false);
  const [page, setPage] = useState(1);
  // null: panel closed; { customer: null }: adding; { customer }: editing.
  const [panel, setPanel] = useState(null);

  // A link to this page with another search (or none) replaces what was typed.
  if (search !== shownSearch) {
    setShownSearch(search);
    setText(search);
    setPage(1);
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  const onType = (value) => {
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const next = value.trim();
      setShownSearch(next);
      setPage(1);
      setUrlParams(next ? { search: next } : {}, { replace: true });
    }, 300);
  };

  const params = { search, archived: showArchived, page };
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
  const hasFilter = Boolean(search);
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
            aria-label="Search customers by name, TRN, email or phone"
            placeholder="Search name, TRN, email or phone"
            className="w-full sm:w-80"
            value={text}
            onChange={(event) => onType(event.target.value)}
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
                ? 'Try part of the name, TRN, email or phone number.'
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
