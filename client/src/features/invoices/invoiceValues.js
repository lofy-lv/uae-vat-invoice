import {
  calculateInvoice,
  calculateLine,
  fromFils,
  isValidQuantity,
  parseFils,
  todayInUae,
} from '@uae-vat-invoice/shared';

export const emptyLine = () => ({
  description: '',
  quantity: '1',
  unitPrice: '',
  discount: '',
  vatRateCode: 'SR',
});

export const newInvoiceValues = (profile) => ({
  customerId: '',
  issueDate: todayInUae(),
  supplyDate: todayInUae(),
  dueDate: '',
  lineItems: [emptyLine()],
  reverseCharge: false,
  notes: profile?.defaultNotes ?? '',
});

const dateOnly = (value) => (value ? String(value).slice(0, 10) : '');

/** Saved draft (fils, ISO dates) -> form values (decimal strings, YYYY-MM-DD). */
export const invoiceToValues = (invoice) => ({
  customerId: String(invoice.customerId),
  issueDate: dateOnly(invoice.issueDate),
  supplyDate: dateOnly(invoice.supplyDate),
  dueDate: dateOnly(invoice.dueDate),
  lineItems: invoice.lineItems.map((line) => ({
    description: line.description,
    quantity: String(line.quantity),
    unitPrice: fromFils(line.unitPriceFils),
    discount: line.discountFils ? fromFils(line.discountFils) : '',
    vatRateCode: line.vatRateCode,
  })),
  reverseCharge: invoice.reverseCharge ?? false,
  notes: invoice.notes ?? '',
});

const ZERO_TOTALS = {
  subtotalFils: 0,
  discountFils: 0,
  taxableFils: 0,
  vatFils: 0,
  grandTotalFils: 0,
};

const toEngineLine = (line) => {
  const unitPriceFils = parseFils(line?.unitPrice);
  const discountFils = !line?.discount ? 0 : parseFils(line.discount);
  if (!isValidQuantity(line?.quantity) || unitPriceFils === null || discountFils === null) {
    return null;
  }
  return {
    quantity: line.quantity,
    unitPriceFils,
    discountFils,
    vatRateCode: line.vatRateCode || 'SR',
  };
};

/**
 * Live totals for the form, from the same engine the server uses. A line that is not valid yet
 * (e.g. price still empty) is left out and counted in `skipped`, so typing never crashes the maths.
 */
export function calculateLiveTotals(lines = [], reverseCharge = false) {
  const engineLines = lines.map(toEngineLine);
  const perLine = engineLines.map((line) => {
    if (!line) return null;
    try {
      return calculateLine(line, { reverseCharge });
    } catch {
      return null;
    }
  });

  const valid = engineLines.filter((line, i) => line && perLine[i]);
  const result = valid.length > 0 ? calculateInvoice({ lineItems: valid, reverseCharge }) : null;

  return {
    perLine,
    totals: result?.totals ?? ZERO_TOTALS,
    vatBreakdown: result?.vatBreakdown ?? [],
    skipped: lines.length - valid.length,
  };
}
