import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { INVOICE_STATUSES } from '@uae-vat-invoice/shared';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import SearchInput from '../../components/ui/SearchInput.jsx';

const STATUS_OPTIONS = ['', ...INVOICE_STATUSES];
const STATUS_LABELS = { '': 'All', draft: 'Draft', issued: 'Issued', void: 'Void' };

function DateFilter({ label, ...props }) {
  return (
    <label className="flex-1 space-y-1 lg:flex lg:flex-none lg:items-center lg:gap-2 lg:space-y-0">
      <span className="block whitespace-nowrap text-label-sm text-muted">{label}</span>
      <Input type="date" className="px-3 lg:w-36" {...props} />
    </label>
  );
}

/** Search, status and date filters. Values live in the URL; `onChange` receives the changes. */
export default function InvoiceFilters({ filters, onChange, onClear, hasFilters }) {
  const [text, setText] = useState(filters.search);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  // The URL (and so the query) follows the search box 300 ms after the last keystroke.
  const onType = (value) => {
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onChange({ search: value.trim() }), 300);
  };

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 lg:rounded-lg lg:border lg:bg-surface lg:p-4 lg:shadow-card">
      <SearchInput
        aria-label="Search by invoice number or customer"
        placeholder="Search invoices or customers"
        className="w-full lg:w-70"
        value={text}
        onChange={(event) => onType(event.target.value)}
      />
      <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
        {STATUS_OPTIONS.map((status) => {
          const isActive = filters.status === status;
          return (
            <button
              key={status}
              type="button"
              aria-pressed={isActive}
              onClick={() => onChange({ status })}
              className={`min-h-8 rounded-full border px-4 text-label-sm transition-colors ${
                isActive
                  ? 'border-primary bg-primary text-white'
                  : 'bg-surface hover:bg-surface-raised lg:border-transparent lg:bg-surface-raised lg:hover:bg-border'
              }`}
            >
              {STATUS_LABELS[status]}
            </button>
          );
        })}
      </div>
      <div className="flex w-full flex-wrap items-end gap-x-4 gap-y-2 lg:w-auto lg:items-center split:ml-auto">
        <DateFilter
          label="Issued from"
          value={filters.from}
          max={filters.to || undefined}
          onChange={(event) => onChange({ from: event.target.value })}
        />
        <DateFilter
          label="Issued to"
          value={filters.to}
          min={filters.from || undefined}
          onChange={(event) => onChange({ to: event.target.value })}
        />
        {hasFilters && (
          <Button
            variant="ghost"
            className="px-2"
            onClick={() => {
              clearTimeout(timer.current);
              setText('');
              onClear();
            }}
          >
            <X aria-hidden="true" className="size-4" />
            Clear
          </Button>
        )}
      </div>
    </div>
  );
}
