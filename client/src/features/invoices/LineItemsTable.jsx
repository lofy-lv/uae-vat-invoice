import { useFieldArray } from 'react-hook-form';
import { Plus } from 'lucide-react';
import { MAX_LINE_ITEMS } from '@uae-vat-invoice/shared';
import Button from '../../components/ui/Button.jsx';
import LineItemRow, { LINE_GRID } from './LineItemRow.jsx';
import { emptyLine } from './invoiceValues.js';

const HEADINGS = ['Description', 'Qty', 'Unit price', 'Discount', 'VAT rate', 'Line total', ''];

export default function LineItemsTable({ control, register, errors, perLine }) {
  const { fields, append, remove } = useFieldArray({ control, name: 'lineItems' });
  const listError = errors?.root?.message ?? errors?.message;

  return (
    <div className="space-y-3">
      <div
        aria-hidden="true"
        className={`hidden border-b border-slate-800 pb-2 text-xs font-medium uppercase tracking-wide text-slate-500 ${LINE_GRID}`}
      >
        {HEADINGS.map((heading, i) => (
          <span key={heading || i} className={i >= 1 && i <= 5 ? 'text-right' : undefined}>
            {heading}
          </span>
        ))}
      </div>

      <div className="space-y-3">
        {fields.map((field, index) => (
          <LineItemRow
            key={field.id}
            index={index}
            control={control}
            register={register}
            errors={errors?.[index]}
            result={perLine[index]}
            canRemove={fields.length > 1}
            onRemove={() => remove(index)}
          />
        ))}
      </div>

      {listError && (
        <p role="alert" className="text-sm text-red-400">
          {listError}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          onClick={() => append(emptyLine())}
          disabled={fields.length >= MAX_LINE_ITEMS}
        >
          <Plus aria-hidden="true" className="size-4" />
          Add line
        </Button>
        <span className="text-xs text-slate-500">
          {fields.length} of {MAX_LINE_ITEMS} lines
        </span>
      </div>
    </div>
  );
}
