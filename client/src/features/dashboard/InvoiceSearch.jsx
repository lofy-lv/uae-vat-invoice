import { useId, useState } from 'react';
import { useNavigate } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { formatAED } from '@uae-vat-invoice/shared';
import { formatTrn } from '../../lib/format.js';
import { fetchCustomers } from '../../api/customers.js';
import { fetchInvoices } from '../../api/invoices.js';
import { customerKeys, invoiceKeys } from '../../api/queryKeys.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import Avatar from '../../components/ui/Avatar.jsx';
import SearchInput from '../../components/ui/SearchInput.jsx';
import Spinner from '../../components/ui/Spinner.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';

const INVOICE_LIMIT = 5;
const CUSTOMER_LIMIT = 3;

const invoiceListUrl = (search) =>
  search ? `/invoices?${new URLSearchParams({ search })}` : '/invoices';

function Group({ label, children }) {
  return (
    <li role="presentation">
      <p aria-hidden="true" className="px-4 pb-1 pt-2 text-label-sm uppercase text-muted">
        {label}
      </p>
      <ul role="group" aria-label={label}>
        {children}
      </ul>
    </li>
  );
}

/**
 * Dashboard search. Typing suggests matching customers (opens them on the Customers page, found by
 * name, TRN, email or phone) and invoices (opens the invoice). Enter without a highlighted
 * suggestion opens the invoice list filtered by the text.
 */
export default function InvoiceSearch() {
  const navigate = useNavigate();
  const listboxId = useId();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  // -1: nothing highlighted, so Enter searches the full list.
  const [activeIndex, setActiveIndex] = useState(-1);

  const search = useDebounce(text.trim(), 250);
  const enabled = open && search.length > 0;
  const invoiceParams = { search, page: 1, limit: INVOICE_LIMIT };
  const invoices = useQuery({
    queryKey: invoiceKeys.list(invoiceParams),
    queryFn: () => fetchInvoices(invoiceParams),
    enabled,
    placeholderData: keepPreviousData,
  });
  const customerParams = { search, archived: false, page: 1, limit: CUSTOMER_LIMIT };
  const customers = useQuery({
    queryKey: customerKeys.list(customerParams),
    queryFn: () => fetchCustomers(customerParams),
    enabled,
    placeholderData: keepPreviousData,
  });

  const options = [
    ...(customers.data?.items ?? []).map((customer) => ({
      id: `customer-${customer._id}`,
      to: `/customers?${new URLSearchParams({ search: customer.name })}`,
      customer,
    })),
    ...(invoices.data?.items ?? []).map((invoice) => ({
      id: `invoice-${invoice._id}`,
      to: `/invoices/${invoice._id}`,
      invoice,
    })),
    { id: 'all', to: invoiceListUrl(text.trim()) },
  ];
  const invoiceOptions = options.filter((option) => option.invoice);
  const customerOptions = options.filter((option) => option.customer);
  const isOpen = open && text.trim().length > 0;
  const isLoading = invoices.isPending || customers.isPending || search !== text.trim();
  const isError = invoices.isError && customers.isError;
  const active = isOpen ? options[activeIndex] : undefined;

  const go = (to) => {
    setOpen(false);
    setText('');
    navigate(to);
  };

  const onSubmit = (event) => {
    event.preventDefault();
    go(active?.to ?? invoiceListUrl(text.trim()));
  };

  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((index) => (index + step + options.length) % options.length);
    } else if (event.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  const optionProps = (option, className = 'py-2') => {
    const index = options.indexOf(option);
    return {
      id: `${listboxId}-${option.id}`,
      role: 'option',
      'aria-selected': index === activeIndex,
      // mousedown, not click: it fires before the input's blur closes the list.
      onMouseDown: (event) => {
        event.preventDefault();
        go(option.to);
      },
      onMouseEnter: () => setActiveIndex(index),
      className: `flex cursor-pointer items-center gap-2 px-4 ${className} ${index === activeIndex ? 'bg-surface-raised' : 'bg-surface'}`,
    };
  };

  return (
    <form role="search" onSubmit={onSubmit} className="relative w-full sm:w-64 split:w-70">
      <SearchInput
        role="combobox"
        aria-label="Search invoices and customers"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={active ? `${listboxId}-${active.id}` : undefined}
        autoComplete="off"
        placeholder="Search invoices or customers"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setActiveIndex(-1);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />

      {isOpen && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Search suggestions"
          aria-busy={isLoading}
          className="absolute right-0 z-30 mt-1 max-h-[min(28rem,calc(100dvh-17rem))] w-full overflow-y-auto rounded-md border bg-surface pt-1 shadow-modal sm:w-96"
        >
          {isLoading && invoiceOptions.length + customerOptions.length === 0 && (
            <li role="presentation" className="flex items-center gap-2 px-4 py-2 text-muted">
              <Spinner label="Searching" className="size-4" /> Searching…
            </li>
          )}
          {isError && (
            <li role="presentation" className="px-4 py-2 text-on-danger-soft">
              Could not load suggestions.
            </li>
          )}
          {!isLoading && !isError && invoiceOptions.length + customerOptions.length === 0 && (
            <li role="presentation" className="px-4 py-2 text-muted">
              No invoices or customers match.
            </li>
          )}

          {customerOptions.length > 0 && (
            <Group label="Customers">
              {customerOptions.map((option) => (
                <li key={option.id} {...optionProps(option)}>
                  <Avatar name={option.customer.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-label-lg">{option.customer.name}</span>
                    <span className="block truncate text-body-sm text-muted">
                      {[
                        option.customer.trn && `TRN ${formatTrn(option.customer.trn)}`,
                        option.customer.email,
                        option.customer.phone,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Customer'}
                    </span>
                  </span>
                </li>
              ))}
            </Group>
          )}
          {invoiceOptions.length > 0 && (
            <Group label="Invoices">
              {invoiceOptions.map((option) => {
                const { invoice } = option;
                const struck = invoice.status === 'void' ? 'text-muted line-through' : '';
                return (
                  <li key={option.id} {...optionProps(option)}>
                    <Avatar name={invoice.customerName} />
                    <span className="min-w-0 flex-1">
                      <span className={`block text-label-lg ${struck}`}>
                        {invoice.invoiceNumber ?? 'Draft'}
                      </span>
                      <span className="block truncate text-body-sm text-muted">
                        {invoice.customerName ?? '—'}
                      </span>
                    </span>
                    <span className="shrink-0 space-y-0.5 text-right">
                      <span className={`block text-body-sm tabular-nums ${struck}`}>
                        {formatAED(invoice.grandTotalFils)}
                      </span>
                      <StatusBadge status={invoice.status} />
                    </span>
                  </li>
                );
              })}
            </Group>
          )}

          <li
            {...optionProps(
              options.at(-1),
              'sticky bottom-0 mt-1 border-t py-3 text-label-lg text-link',
            )}
          >
            <span className="min-w-0 flex-1 truncate">All invoices matching “{text.trim()}”</span>
            <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
          </li>
        </ul>
      )}
    </form>
  );
}
