import { useFieldArray } from 'react-hook-form';
import { Plus } from 'lucide-react';
import { MAX_LINE_ITEMS } from '@uae-vat-invoice/shared';
import Button from '../../components/ui/Button.jsx';
import LineItemRow, { LINE_GRID } from './LineItemRow.jsx';
import { emptyLine } from './invoiceValues.js';

const HEADINGS = [
  { text: 'Description' },
  { text: 'Qty', align: 'text-right' },
  { text: 'Unit price', align: 'text-right' },
  { text: 'Discount', align: 'text-right' },
  { text: 'VAT rate' },
  { text: 'Line total', align: 'text-right' },
];

export default function LineItemsTable({ control, register, errors, perLine }) {
  const { fields, append, remove } = useFieldArray({ control, name: 'lineItems' });
  const listError = errors?.root?.message ?? errors?.message;

  return (
    <div className="@container">
      <div
        aria-hidden="true"
        className={`hidden border-b pb-2 text-label-sm text-muted ${LINE_GRID}`}
      >
        {HEADINGS.map(({ text, align }) => (
          <span key={text} className={align}>
            {text}
          </span>
        ))}
      </div>

      <div className="space-y-3 @2xl:space-y-0">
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
        <p role="alert" className="mt-3 text-body-sm text-on-danger-soft">
          {listError}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="link"
          onClick={() => append(emptyLine())}
          disabled={fields.length >= MAX_LINE_ITEMS}
        >
          <Plus aria-hidden="true" className="size-4" />
          Add line
        </Button>
        <span className="text-xs text-muted">
          {fields.length} of {MAX_LINE_ITEMS} lines
        </span>
      </div>
    </div>
  );
}
