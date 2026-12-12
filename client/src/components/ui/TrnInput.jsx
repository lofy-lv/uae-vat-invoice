import { formatTrn } from '../../lib/format.js';
import Input from './Input.jsx';

const TRN_LENGTH = 15;

/**
 * Digits-only TRN field. Spaces, dashes and other characters (e.g. from a pasted
 * "100 0000 0000 0003") are dropped, and at most 15 digits are kept.
 */
export default function TrnInput({ value = '', onChange, ...props }) {
  const formatted = formatTrn(value);

  const handleChange = (event) => {
    const { value: typed, selectionStart } = event.target;
    let digits = typed.replace(/\D/g, '').slice(0, TRN_LENGTH);

    // Backspacing over one of the display dashes changes no digits; remove the digit before it
    // so the key still does something.
    if (digits === value && typed.length < formatted.length && selectionStart != null) {
      const digitsBeforeCaret = typed.slice(0, selectionStart).replace(/\D/g, '').length;
      if (digitsBeforeCaret > 0) {
        digits = digits.slice(0, digitsBeforeCaret - 1) + digits.slice(digitsBeforeCaret);
      }
    }
    onChange(digits);
  };

  return (
    <Input
      inputMode="numeric"
      autoComplete="off"
      placeholder="100-0000-0000-0003"
      value={formatted}
      onChange={handleChange}
      {...props}
    />
  );
}
