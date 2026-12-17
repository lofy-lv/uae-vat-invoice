import { useId } from 'react';
import { Controller } from 'react-hook-form';
import { Trash2 } from 'lucide-react';
import { formatAmount, RATE_LABELS, VAT_RATE_CODES } from '@uae-vat-invoice/shared';
import IconButton from '../../components/ui/IconButton.jsx';
import Input from '../../components/ui/Input.jsx';
import MoneyInput from '../../components/ui/MoneyInput.jsx';
import Select from '../../components/ui/Select.jsx';

// Labels are visible while a row is stacked and screen-reader-only in the table view.
function Cell({ label, lineNumber, error, className = '', children }) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-label-sm text-muted @2xl:sr-only">
        {label}
        <span className="sr-only">, line {lineNumber}</span>
      </label>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error ? errorId : undefined,
      })}
      {error && (
        <p id={errorId} className="mt-1 text-xs font-medium text-on-danger-soft">
          {error}
        </p>
      )}
    </div>
  );
}

// Follows the width of the card, not the screen: the summary column can make the card narrow.
export const LINE_GRID =
  '@2xl:grid @2xl:grid-cols-[minmax(0,1fr)_3.75rem_5.5rem_5.25rem_8.5rem_5.5rem_2.25rem] @2xl:gap-2';

const compact = 'px-4 @2xl:px-2';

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
      className={`grid grid-cols-2 gap-3 rounded-md border p-4 @2xl:items-start @2xl:rounded-none @2xl:border-x-0 @2xl:border-t-0 @2xl:px-0 @2xl:py-2 ${LINE_GRID}`}
    >
      <Cell
        label="Description"
        lineNumber={lineNumber}
        error={errors?.description?.message}
        className="col-span-2 @2xl:col-span-1"
      >
        {(p) => (
          <Input
            placeholder="What you supplied"
            className={compact}
            {...p}
            {...register(name('description'))}
          />
        )}
      </Cell>
      <Cell label="Quantity" lineNumber={lineNumber} error={errors?.quantity?.message}>
        {(p) => (
          <Input
            inputMode="decimal"
            autoComplete="off"
            className={`text-right tabular-nums ${compact}`}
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
            render={({ field }) => <MoneyInput className={compact} {...p} {...field} />}
          />
        )}
      </Cell>
      <Cell label="Discount (AED)" lineNumber={lineNumber} error={errors?.discount?.message}>
        {(p) => (
          <Controller
            name={name('discount')}
            control={control}
            render={({ field }) => <MoneyInput className={compact} {...p} {...field} />}
          />
        )}
      </Cell>
      <Cell label="VAT rate" lineNumber={lineNumber} error={errors?.vatRateCode?.message}>
        {(p) => (
          <Select
            className="pl-4 pr-8 @2xl:pl-2 @2xl:pr-7"
            {...p}
            {...register(name('vatRateCode'))}
          >
            {VAT_RATE_CODES.map((code) => (
              <option key={code} value={code}>
                {RATE_LABELS[code]}
              </option>
            ))}
          </Select>
        )}
      </Cell>
      <div className="@2xl:pt-2.5 @2xl:text-right">
        <span className="block text-label-sm text-muted @2xl:sr-only">Line total (AED)</span>
        <span className="text-label-lg tabular-nums">
          {result ? formatAmount(result.totalFils) : '—'}
        </span>
      </div>
      <div className="-mr-2 flex justify-end @2xl:m-0">
        <IconButton
          icon={Trash2}
          label={`Remove line ${lineNumber}`}
          onClick={onRemove}
          disabled={!canRemove}
          className="@2xl:w-9"
        />
      </div>
    </div>
  );
}
