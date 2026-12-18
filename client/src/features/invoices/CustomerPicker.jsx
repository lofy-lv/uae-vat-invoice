import { useId, useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { fetchCustomer, fetchCustomers } from '../../api/customers.js';
import { customerKeys } from '../../api/queryKeys.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { formatTrn } from '../../lib/format.js';
import Avatar from '../../components/ui/Avatar.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import SearchInput from '../../components/ui/SearchInput.jsx';
import SidePanel from '../../components/ui/SidePanel.jsx';
import Spinner from '../../components/ui/Spinner.jsx';
import CustomerForm from '../customers/CustomerForm.jsx';

const ADD_NEW = '__add_new__';

function SelectedCustomer({ customer, onChange }) {
  const address = [customer.address?.line1, customer.address?.city, customer.address?.emirate]
    .filter(Boolean)
    .join(', ');
  return (
    <div className="flex items-start gap-2 rounded-md border bg-surface-raised p-3 sm:gap-4 sm:p-4">
      <Avatar name={customer.name} size="lg" />
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="flex flex-wrap items-center gap-2 text-title-md">
          {customer.name}
          {customer.isVatRegistered ? (
            <Badge tone="success">VAT registered</Badge>
          ) : (
            <Badge>Not VAT registered</Badge>
          )}
          {customer.isArchived && <Badge>Archived</Badge>}
        </p>
        {address && <p className="text-body-sm text-muted">{address}</p>}
        {customer.isVatRegistered && (
          <p className="whitespace-nowrap text-body-sm">TRN {formatTrn(customer.trn)}</p>
        )}
      </div>
      <Button variant="link" className="shrink-0" onClick={onChange}>
        Change
      </Button>
    </div>
  );
}

/**
 * Searchable customer combobox for the invoice form. Shows active customers only; the last
 * option opens a side panel to add a new customer without leaving the invoice.
 */
export default function CustomerPicker({
  value,
  onChange,
  onBlur,
  id,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
}) {
  const queryClient = useQueryClient();
  const listboxId = useId();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isAdding, setIsAdding] = useState(false);
  const [focusSearch, setFocusSearch] = useState(false);

  const search = useDebounce(text.trim(), 250);
  const selected = useQuery({
    queryKey: customerKeys.detail(value),
    queryFn: () => fetchCustomer(value),
    enabled: Boolean(value),
  });
  const results = useQuery({
    queryKey: customerKeys.list({ search, archived: false, page: 1 }),
    queryFn: () => fetchCustomers({ search, archived: false, page: 1 }),
    enabled: open,
    placeholderData: keepPreviousData,
  });

  const items = results.data?.items ?? [];
  const options = [...items.map((c) => c._id), ADD_NEW];

  const choose = (customer) => {
    queryClient.setQueryData(customerKeys.detail(customer._id), customer);
    onChange(customer._id);
    setText('');
    setOpen(false);
  };

  const pick = (option) => {
    if (option === ADD_NEW) {
      setOpen(false);
      setIsAdding(true);
    } else {
      choose(items.find((c) => c._id === option));
    }
  };

  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) setOpen(true);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((i) => (i + step + options.length) % options.length);
    } else if (event.key === 'Enter') {
      // Enter picks the highlighted option instead of submitting the invoice form.
      event.preventDefault();
      if (open) pick(options[Math.min(activeIndex, options.length - 1)]);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  const panel = (
    <SidePanel open={isAdding} onClose={() => setIsAdding(false)} title="Add customer">
      {isAdding && (
        <CustomerForm
          defaultName={text.trim()}
          onCancel={() => setIsAdding(false)}
          onSaved={(saved) => {
            setIsAdding(false);
            choose(saved);
            toast.success(`${saved.name} added`);
          }}
        />
      )}
    </SidePanel>
  );

  if (value && selected.data) {
    return (
      <>
        <SelectedCustomer
          customer={selected.data}
          onChange={() => {
            onChange('');
            setFocusSearch(true);
          }}
        />
        {panel}
      </>
    );
  }

  if (value && selected.isPending) {
    return (
      <div className="flex items-center gap-2 rounded-md border p-4 text-muted">
        <Spinner label="Loading customer" className="size-4" /> Loading customer…
      </div>
    );
  }

  const activeOption = open ? options[Math.min(activeIndex, options.length - 1)] : undefined;

  return (
    <div className="relative">
      <SearchInput
        type="text"
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={activeOption ? `${listboxId}-${activeOption}` : undefined}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        autoComplete="off"
        autoFocus={focusSearch}
        placeholder="Search by name, TRN, email or phone"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setActiveIndex(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          onBlur?.();
        }}
        onKeyDown={onKeyDown}
      />
      {value && selected.isError && (
        <p className="mt-1 text-body-sm text-on-warning-soft">
          The saved customer could not be loaded. Choose a customer again.
        </p>
      )}

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Customers"
          className="absolute z-30 mt-1 max-h-72 w-full overflow-y-auto rounded-md border bg-surface py-1 shadow-modal"
        >
          {results.isPending && (
            <li className="flex items-center gap-2 px-4 py-2 text-muted">
              <Spinner label="Searching" className="size-4" /> Searching…
            </li>
          )}
          {results.isError && (
            <li className="px-4 py-2 text-on-danger-soft">Could not load customers.</li>
          )}
          {results.isSuccess && items.length === 0 && (
            <li className="px-4 py-2 text-muted">
              {search ? 'No customers match.' : 'No customers yet.'}
            </li>
          )}
          {items.map((customer, index) => (
            <li
              key={customer._id}
              id={`${listboxId}-${customer._id}`}
              role="option"
              aria-selected={index === activeIndex}
              // mousedown, not click: it fires before the input's blur closes the list.
              onMouseDown={(event) => {
                event.preventDefault();
                choose(customer);
              }}
              onMouseEnter={() => setActiveIndex(index)}
              className={`flex cursor-pointer items-center gap-2 px-4 py-2 ${index === activeIndex ? 'bg-surface-raised' : ''}`}
            >
              <Avatar name={customer.name} />
              <span className="text-label-lg">{customer.name}</span>
              <span className="text-body-sm text-muted">
                {customer.trn ? formatTrn(customer.trn) : customer.address?.city}
              </span>
            </li>
          ))}
          <li
            id={`${listboxId}-${ADD_NEW}`}
            role="option"
            aria-selected={activeOption === ADD_NEW}
            onMouseDown={(event) => {
              event.preventDefault();
              pick(ADD_NEW);
            }}
            onMouseEnter={() => setActiveIndex(options.length - 1)}
            className={`flex cursor-pointer items-center gap-2 border-t px-4 py-2.5 text-label-lg text-link ${activeOption === ADD_NEW ? 'bg-surface-raised' : ''}`}
          >
            <Plus aria-hidden="true" className="size-4" />
            {text.trim() ? `Add “${text.trim()}” as a new customer` : 'Add new customer'}
          </li>
        </ul>
      )}
      {panel}
    </div>
  );
}
