import PDFDocument from 'pdfkit';
import { formatAED, formatAmount, RATE_LABELS } from '@uae-vat-invoice/shared';

const PAGE = { width: 595.28, height: 841.89 }; // A4 in points
const MARGIN = 50;
const CONTENT_WIDTH = PAGE.width - 2 * MARGIN;
const FOOTER_SPACE = 36;
const CONTENT_BOTTOM = PAGE.height - MARGIN - FOOTER_SPACE;
const PAD = 4;

const FONT = 'Helvetica';
const BOLD = 'Helvetica-Bold';
const COLOR = {
  text: '#111827',
  muted: '#4b5563',
  rule: '#d1d5db',
  headerFill: '#f3f4f6',
  danger: '#b91c1c',
};

export const REVERSE_CHARGE_STATEMENT = 'VAT payable under the reverse charge mechanism';
export const WATERMARKS = { draft: 'DRAFT - NOT A TAX INVOICE', void: 'VOID' };

const COLUMNS = [
  { label: 'Description', width: 175, align: 'left' },
  { label: 'Qty', width: 40, align: 'right' },
  { label: 'Unit price', width: 60, align: 'right' },
  { label: 'Discount', width: 52, align: 'right' },
  { label: 'VAT %', width: 40, align: 'right' },
  { label: 'VAT', width: 56, align: 'right' },
  { label: 'Total', width: 72, align: 'right' },
];

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const formatDate = (date) => (date ? dateFormatter.format(new Date(date)) : '');

const addressLines = (address = {}) =>
  [
    address.line1,
    address.line2,
    [address.city, address.emirate].filter(Boolean).join(', '),
    'United Arab Emirates',
  ].filter(Boolean);

const rateLabel = (line) => (line.vatRateCode === 'EX' ? 'Exempt' : `${line.vatRatePercent}%`);

const lineCells = (line) => [
  line.description,
  String(line.quantity),
  formatAmount(line.unitPriceFils),
  line.discountFils ? formatAmount(line.discountFils) : '-',
  rateLabel(line),
  formatAmount(line.vatFils),
  formatAmount(line.totalFils),
];

function write(doc, text, x, y, { font = FONT, size = 9, color = COLOR.text, ...options } = {}) {
  doc.font(font).fontSize(size).fillColor(color).text(text, x, y, options);
  return doc.y;
}

/** Starts a new page when `height` more points would run into the footer. */
function ensureSpace(doc, y, height, onNewPage) {
  if (y + height <= CONTENT_BOTTOM) return y;
  doc.addPage();
  return onNewPage ? onNewPage() : MARGIN;
}

function drawHeader(doc, invoice) {
  write(doc, 'Tax Invoice', MARGIN, MARGIN, { font: BOLD, size: 24 });

  const meta = [
    ['Invoice number', invoice.invoiceNumber ?? 'Not issued (draft)'],
    ['Date of issue', formatDate(invoice.issueDate)],
    ['Date of supply', formatDate(invoice.supplyDate)],
  ];
  if (invoice.dueDate) meta.push(['Due date', formatDate(invoice.dueDate)]);

  const labelX = MARGIN + 290;
  let y = MARGIN + 2;
  for (const [label, value] of meta) {
    write(doc, label, labelX, y, { color: COLOR.muted, width: 90 });
    write(doc, value, labelX + 90, y, { font: BOLD, width: 115, align: 'right' });
    y += 14;
  }
  return Math.max(y, MARGIN + 34) + 16;
}

function drawParty(doc, title, party, x, y, width) {
  let cursor = write(doc, title.toUpperCase(), x, y, { font: BOLD, size: 8, color: COLOR.muted });
  cursor = write(doc, party.legalName ?? party.name ?? '', x, cursor + 3, {
    font: BOLD,
    size: 11,
    width,
  });
  if (party.tradeName) cursor = write(doc, `Trading as ${party.tradeName}`, x, cursor, { width });
  for (const line of addressLines(party.address)) cursor = write(doc, line, x, cursor, { width });
  if (party.trn) cursor = write(doc, `TRN: ${party.trn}`, x, cursor + 2, { font: BOLD, width });
  const contact = [party.email, party.phone].filter(Boolean).join('  |  ');
  if (contact) cursor = write(doc, contact, x, cursor + 2, { color: COLOR.muted, width });
  return cursor;
}

function drawVoidNotice(doc, invoice, y) {
  const text = `VOID on ${formatDate(invoice.voidedAt)}. Reason: ${invoice.voidReason}`;
  doc.font(BOLD).fontSize(9);
  const height = doc.heightOfString(text, { width: CONTENT_WIDTH - 2 * 8 }) + 2 * 6;
  doc.rect(MARGIN, y, CONTENT_WIDTH, height).lineWidth(1).strokeColor(COLOR.danger).stroke();
  write(doc, text, MARGIN + 8, y + 6, {
    font: BOLD,
    color: COLOR.danger,
    width: CONTENT_WIDTH - 16,
  });
  return y + height + 14;
}

function drawTableHeader(doc, y) {
  const height = 18;
  doc.rect(MARGIN, y, CONTENT_WIDTH, height).fill(COLOR.headerFill);
  let x = MARGIN;
  for (const column of COLUMNS) {
    write(doc, column.label, x + PAD, y + 5, {
      font: BOLD,
      size: 8,
      width: column.width - 2 * PAD,
      align: column.align,
    });
    x += column.width;
  }
  return y + height;
}

function drawLineItems(doc, invoice, startY) {
  const continuedHeader = () => {
    write(doc, `${invoice.invoiceNumber ?? 'Draft invoice'} (continued)`, MARGIN, MARGIN, {
      color: COLOR.muted,
    });
    return drawTableHeader(doc, MARGIN + 18);
  };

  write(doc, 'All amounts in AED', MARGIN, startY, { size: 8, color: COLOR.muted });
  let y = drawTableHeader(doc, startY + 12);

  for (const line of invoice.lineItems) {
    const cells = lineCells(line);
    doc.font(FONT).fontSize(9);
    const textHeight = Math.max(
      ...cells.map((cell, i) => doc.heightOfString(cell, { width: COLUMNS[i].width - 2 * PAD })),
    );
    const rowHeight = textHeight + 2 * PAD + 2;

    // A row never splits across pages; the table header is repeated on each new page.
    y = ensureSpace(doc, y, rowHeight, continuedHeader);

    let x = MARGIN;
    cells.forEach((cell, i) => {
      write(doc, cell, x + PAD, y + PAD + 1, {
        width: COLUMNS[i].width - 2 * PAD,
        align: COLUMNS[i].align,
      });
      x += COLUMNS[i].width;
    });
    y += rowHeight;
    doc
      .moveTo(MARGIN, y)
      .lineTo(MARGIN + CONTENT_WIDTH, y)
      .lineWidth(0.5)
      .strokeColor(COLOR.rule)
      .stroke();
  }
  return y + 14;
}

function drawSummary(doc, invoice, startY) {
  const { totals, vatBreakdown } = invoice;
  const totalRows = [
    ['Subtotal', formatAED(totals.subtotalFils)],
    ['Discount', totals.discountFils ? `- ${formatAED(totals.discountFils)}` : formatAED(0)],
    ['Taxable amount', formatAED(totals.taxableFils)],
    ['VAT', formatAED(totals.vatFils)],
  ];
  const height = Math.max(totalRows.length * 15 + 30, vatBreakdown.length * 14 + 34);
  let y = ensureSpace(doc, startY, height);

  // VAT summary by rate, on the left.
  const leftWidth = 250;
  write(doc, 'VAT summary', MARGIN, y, { font: BOLD, size: 10 });
  let left = y + 16;
  write(doc, 'Rate', MARGIN, left, { font: BOLD, size: 8, color: COLOR.muted, width: 90 });
  write(doc, 'Taxable (AED)', MARGIN + 90, left, {
    font: BOLD,
    size: 8,
    color: COLOR.muted,
    width: 85,
    align: 'right',
  });
  write(doc, 'VAT (AED)', MARGIN + 175, left, {
    font: BOLD,
    size: 8,
    color: COLOR.muted,
    width: 75,
    align: 'right',
  });
  left += 13;
  for (const row of vatBreakdown) {
    write(doc, RATE_LABELS[row.rateCode], MARGIN, left, { width: 90 });
    write(doc, formatAmount(row.taxableFils), MARGIN + 90, left, { width: 85, align: 'right' });
    write(doc, formatAmount(row.vatFils), MARGIN + 175, left, { width: 75, align: 'right' });
    left += 14;
  }

  // Totals, on the right.
  const labelX = MARGIN + leftWidth + 40;
  const valueWidth = CONTENT_WIDTH - leftWidth - 40 - 100;
  let right = y;
  for (const [label, value] of totalRows) {
    write(doc, label, labelX, right, { color: COLOR.muted, width: 100 });
    write(doc, value, labelX + 100, right, { width: valueWidth, align: 'right' });
    right += 15;
  }
  doc
    .moveTo(labelX, right)
    .lineTo(MARGIN + CONTENT_WIDTH, right)
    .lineWidth(1)
    .strokeColor(COLOR.text)
    .stroke();
  right += 6;
  write(doc, 'Grand total', labelX, right, { font: BOLD, size: 11, width: 100 });
  write(doc, formatAED(totals.grandTotalFils), labelX + 100, right, {
    font: BOLD,
    size: 11,
    width: valueWidth,
    align: 'right',
  });
  right += 18;

  return Math.max(left, right) + 16;
}

function drawFootnotes(doc, invoice, supplier, startY) {
  let y = startY;
  const block = (title, text, { bold = false } = {}) => {
    doc.font(bold ? BOLD : FONT).fontSize(9);
    const height = doc.heightOfString(text, { width: CONTENT_WIDTH }) + (title ? 14 : 0) + 10;
    y = ensureSpace(doc, y, height);
    if (title) y = write(doc, title, MARGIN, y, { font: BOLD, size: 10 }) + 2;
    y = write(doc, text, MARGIN, y, { font: bold ? BOLD : FONT, width: CONTENT_WIDTH }) + 10;
  };

  if (invoice.reverseCharge) block(null, REVERSE_CHARGE_STATEMENT, { bold: true });
  if (invoice.notes) block('Notes', invoice.notes);

  const bank = [
    supplier.bankName && `Bank: ${supplier.bankName}`,
    supplier.iban && `IBAN: ${supplier.iban}`,
    supplier.legalName && `Account name: ${supplier.legalName}`,
  ].filter(Boolean);
  if (supplier.bankName || supplier.iban) block('Bank details', bank.join('\n'));
}

function drawWatermark(doc, label) {
  const size = label.length > 6 ? 40 : 110;
  const width = 700;
  doc.save();
  doc.rotate(-35, { origin: [PAGE.width / 2, PAGE.height / 2] });
  doc.fillOpacity(0.12).fillColor(COLOR.danger).font(BOLD).fontSize(size);
  doc.text(label, PAGE.width / 2 - width / 2, PAGE.height / 2 - size / 2, {
    width,
    align: 'center',
    lineBreak: false,
  });
  doc.restore();
}

function decoratePages(doc, invoice) {
  const { start, count } = doc.bufferedPageRange();
  const watermark = WATERMARKS[invoice.status];
  for (let i = start; i < start + count; i += 1) {
    doc.switchToPage(i);
    // Writing below the bottom margin would make PDFKit start a new page; lift it while drawing.
    const bottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    write(
      doc,
      `${invoice.invoiceNumber ?? 'Draft'}  |  Page ${i - start + 1} of ${count}`,
      MARGIN,
      PAGE.height - MARGIN + 10,
      { size: 8, color: COLOR.muted, width: CONTENT_WIDTH, align: 'center', lineBreak: false },
    );
    if (watermark) drawWatermark(doc, watermark);
    doc.page.margins.bottom = bottom;
  }
}

/**
 * Builds the tax invoice PDF and returns the PDFKit document, a readable stream that has
 * already been ended: pipe it to the response. `compress: false` keeps the text readable,
 * which the tests use to check the Article 59 fields.
 */
export function createInvoicePdf(
  invoice,
  { supplier = {}, customer = {} },
  { compress = true } = {},
) {
  const doc = new PDFDocument({
    size: 'A4',
    margin: MARGIN,
    bufferPages: true,
    compress,
    info: {
      Title: `Tax Invoice ${invoice.invoiceNumber ?? '(draft)'}`,
      Author: supplier.legalName ?? '',
    },
  });

  let y = drawHeader(doc, invoice);
  const leftBottom = drawParty(doc, 'From', supplier, MARGIN, y, 235);
  const rightBottom = drawParty(doc, 'Bill to', customer, MARGIN + 260, y, 235);
  y = Math.max(leftBottom, rightBottom) + 20;

  if (invoice.status === 'void') y = drawVoidNotice(doc, invoice, y);
  y = drawLineItems(doc, invoice, y);
  y = drawSummary(doc, invoice, y);
  drawFootnotes(doc, invoice, supplier, y);

  decoratePages(doc, invoice);
  doc.end();
  return doc;
}

export const pdfFileName = (invoice) =>
  invoice.invoiceNumber ? `${invoice.invoiceNumber}.pdf` : `draft-${invoice._id}.pdf`;
