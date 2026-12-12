import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { INVOICE_STATUSES } from '@uae-vat-invoice/shared';
import Button from '../../components/ui/Button.jsx';
import FormField from '../../components/ui/FormField.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';

const STATUS_LABELS = { draft: 'Draft', issued: 'Issued', void: 'Void' };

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
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto] lg:items-end">
      <FormField label="Search">
        {(p) => (
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500"
            />
            <Input
              type="search"
              placeholder="Invoice number or customer"
              className="pl-9"
              value={text}
              onChange={(event) => onType(event.target.value)}
              {...p}
            />
          </div>
        )}
      </FormField>
      <FormField label="Status">
        {(p) => (
          <Select
            value={filters.status}
            onChange={(e) => onChange({ status: e.target.value })}
            {...p}
          >
            <option value="">All statuses</option>
            {INVOICE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <FormField label="Issued from">
        {(p) => (
          <Input
            type="date"
            value={filters.from}
            max={filters.to || undefined}
            onChange={(e) => onChange({ from: e.target.value })}
            {...p}
          />
        )}
      </FormField>
      <FormField label="Issued to">
        {(p) => (
          <Input
            type="date"
            value={filters.to}
            min={filters.from || undefined}
            onChange={(e) => onChange({ to: e.target.value })}
            {...p}
          />
        )}
      </FormField>
      {hasFilters && (
        <Button
          variant="ghost"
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
  );
}
