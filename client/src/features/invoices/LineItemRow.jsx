import { useId } from 'react';
import { Controller } from 'react-hook-form';
import { Trash2 } from 'lucide-react';
import { formatAED, RATE_LABELS, VAT_RATE_CODES } from '@uae-vat-invoice/shared';
import Input from '../../components/ui/Input.jsx';
import MoneyInput from '../../components/ui/MoneyInput.jsx';
import Select from '../../components/ui/Select.jsx';

// Labels are visible when rows stack on small screens and screen-reader-only in the table view.
function Cell({ label, lineNumber, error, className = '', children }) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-xs text-slate-400 md:sr-only">
        {label}
        <span className="sr-only">, line {lineNumber}</span>
      </label>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error ? errorId : undefined,
      })}
      {error && (
        <p id={errorId} className="mt-1 text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

export const LINE_GRID =
  'md:grid md:grid-cols-[minmax(0,1fr)_5.5rem_8rem_7rem_9rem_8rem_2.5rem] md:gap-3';

export default function LineItemRow({
  index,
  control,
  register,
  errors,
  result,
  onRemove,
  canRemove,
}) {
  const lineNumber = index + 1;
  const name = (field) => `lineItems.${index}.${field}`;

  return (
    <div
      className={`grid grid-cols-2 gap-3 rounded-lg border border-slate-800 p-3 md:items-start md:rounded-none md:border-0 md:p-0 ${LINE_GRID}`}
    >
      <Cell
        label="Description"
        lineNumber={lineNumber}
        error={errors?.description?.message}
        className="col-span-2 md:col-span-1"
      >
        {(p) => <Input placeholder="What you supplied" {...p} {...register(name('description'))} />}
      </Cell>
      <Cell label="Quantity" lineNumber={lineNumber} error={errors?.quantity?.message}>
        {(p) => (
          <Input
            inputMode="decimal"
            autoComplete="off"
            className="text-right tabular-nums"
            {...p}
            {...register(name('quantity'))}
          />
        )}
      </Cell>
      <Cell label="Unit price (AED)" lineNumber={lineNumber} error={errors?.unitPrice?.message}>
        {(p) => (
          <Controller
            name={name('unitPrice')}
            control={control}
            render={({ field }) => <MoneyInput {...p} {...field} />}
          />
        )}
      </Cell>
      <Cell label="Discount (AED)" lineNumber={lineNumber} error={errors?.discount?.message}>
        {(p) => (
          <Controller
            name={name('discount')}
            control={control}
            render={({ field }) => <MoneyInput {...p} {...field} />}
          />
        )}
      </Cell>
      <Cell label="VAT rate" lineNumber={lineNumber} error={errors?.vatRateCode?.message}>
        {(p) => (
          <Select {...p} {...register(name('vatRateCode'))}>
            {VAT_RATE_CODES.map((code) => (
              <option key={code} value={code}>
                {RATE_LABELS[code]}
              </option>
            ))}
          </Select>
        )}
      </Cell>
      <div className="flex items-end justify-between md:block md:pt-2 md:text-right">
        <span className="text-xs text-slate-400 md:sr-only">Line total</span>
        <span className="tabular-nums text-slate-100">
          {result ? formatAED(result.totalFils) : '—'}
        </span>
      </div>
      <div className="col-span-2 flex justify-end md:col-span-1 md:block">
        <button
          type="button"
          onClick={onRemove}
          disabled={!canRemove}
          aria-label={`Remove line ${lineNumber}`}
          className="rounded-md p-2 text-slate-400 hover:bg-slate-800 hover:text-red-300 focus-visible:outline-2 focus-visible:outline-emerald-400 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400"
        >
          <Trash2 aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  );
}
