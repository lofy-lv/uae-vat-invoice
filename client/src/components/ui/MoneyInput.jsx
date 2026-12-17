import { fromFils, parseFils } from '@uae-vat-invoice/shared';
import Input from './Input.jsx';

/**
 * AED amount field. Accepts "1,250.5" while typing and tidies it to "1250.50" on blur.
 * The value stays a decimal string; the shared schema checks it and converts it to fils.
 */
export default function MoneyInput({ value = '', onChange, onBlur, className = 'px-4', ...props }) {
  const handleBlur = (event) => {
    const fils = value === '' ? null : parseFils(value);
    if (fils !== null) onChange(fromFils(fils));
    onBlur?.(event);
  };

  return (
    <Input
      inputMode="decimal"
      autoComplete="off"
      placeholder="0.00"
      className={`text-right tabular-nums ${className}`}
      value={value}
      onChange={(event) => onChange(event.target.value.replace(/[^\d.,]/g, ''))}
      onBlur={handleBlur}
      {...props}
    />
  );
}
