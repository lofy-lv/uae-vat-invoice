import PDFDocument from 'pdfkit';
import { formatAED, formatAmount, logoSizeOf, RATE_LABELS } from '@uae-vat-invoice/shared';

const PAGE = { width: 595.28, height: 841.89 }; // A4 in points
const MARGIN = 50;
const CONTENT_WIDTH = PAGE.width - 2 * MARGIN;
const FOOTER_SPACE = 36;
const CONTENT_BOTTOM = PAGE.height - MARGIN - FOOTER_SPACE;
const PAD = 4;
const ROW_PAD = 7;

const FONT = 'Helvetica';
const BOLD = 'Helvetica-Bold';
const COLOR = {
  text: '#0f172a',
  muted: '#5b6980',
  rule: '#d9dde8',
  accent: '#4f46e5',
  danger: '#b91c1c',
};

// The box a logo is fitted into, in points. The header layout depends only on the box, so a
// logo of any shape fits without moving anything else.
export const LOGO_BOXES = {
  small: { width: 90, height: 36 },
  medium: { width: 120, height: 48 },
  large: { width: 160, height: 64 },
};

export const REVERSE_CHARGE_STATEMENT = 'VAT payable under the reverse charge mechanism';
export const WATERMARKS = { draft: 'DRAFT - NOT A TAX INVOICE', void: 'VOID' };

const COLUMNS = [
  { label: '#', width: 22, align: 'left' },
  { label: 'Description', width: 153, align: 'left' },
  { label: 'Qty', width: 40, align: 'right' },
  { label: 'Unit price', width: 60, align: 'right' },
  { label: 'Discount', width: 52, align: 'right' },
  { label: 'VAT %', width: 40, align: 'right' },
  { label: 'VAT', width: 56, align: 'right' },
  { label: 'Total', width: 72, align: 'right', font: BOLD },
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

const lineCells = (line, index) => [
  String(index + 1),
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

function drawRule(
  doc,
  y,
  { x = MARGIN, width = CONTENT_WIDTH, weight = 0.5, color = COLOR.rule } = {},
) {
  doc
    .moveTo(x, y)
    .lineTo(x + width, y)
    .lineWidth(weight)
    .strokeColor(color)
    .stroke();
}

function drawBox(doc, x, y, width, height) {
  doc.roundedRect(x, y, width, height, 5).lineWidth(0.75).strokeColor(COLOR.rule).stroke();
}

/** Starts a new page when `height` more points would run into the footer. */
function ensureSpace(doc, y, height, onNewPage) {
  if (y + height <= CONTENT_BOTTOM) return y;
  doc.addPage();
  return onNewPage ? onNewPage() : MARGIN;
}

/**
 * Whether PDFKit can embed the image. Opening reads only the header; the pixels are decoded
 * when the document is written, so this writes a throwaway one-page document to find out.
 */
export function canEmbedImage(buffer) {
  try {
    const doc = new PDFDocument({ size: [10, 10], margin: 0 });
    doc.on('data', () => {});
    doc.image(buffer, 0, 0, { width: 10 });
    doc.end();
    return true;
  } catch {
    return false;
  }
}

/**
 * Opens the logo for drawing, or returns null so the header is drawn without one. A logo that
 * cannot be drawn must never stop an invoice from printing.
 */
function openLogo(doc, logo, onLogoError) {
  if (!logo) return null;
  try {
    if (!canEmbedImage(logo)) throw new Error('PDFKit cannot embed this image');
    return doc.openImage(logo);
  } catch (err) {
    onLogoError?.(err);
    return null;
  }
}

/** Draws the logo at the top left, scaled to fit its box but never enlarged; returns the box. */
function drawLogo(doc, image, size) {
  const box = LOGO_BOXES[logoSizeOf(size)];
  const scale = Math.min(box.width / image.width, box.height / image.height, 1);
  const height = image.height * scale;
  doc.image(image, MARGIN, MARGIN + (box.height - height) / 2, {
    width: image.width * scale,
    height,
  });
  return box;
}

function drawHeader(doc, invoice, supplier, logoImage) {
  let titleY = MARGIN;
  let titleSize = 26;
  if (logoImage) {
    titleY += drawLogo(doc, logoImage, supplier.logoSize).height + 10;
    titleSize = 22;
  }
  write(doc, 'Tax Invoice', MARGIN, titleY, { font: BOLD, size: titleSize });
  const supplierBottom = drawParty(
    doc,
    'From',
    supplier,
    MARGIN,
    titleY + (logoImage ? 32 : 40),
    260,
  );

  const meta = [
    ['Invoice number', invoice.invoiceNumber ?? 'Not issued (draft)'],
    ['Date of issue', formatDate(invoice.issueDate)],
    ['Date of supply', formatDate(invoice.supplyDate)],
  ];
  if (invoice.dueDate) meta.push(['Due date', formatDate(invoice.dueDate)]);

  const pad = 12;
  const width = 210;
  const x = MARGIN + CONTENT_WIDTH - width;
  const height = meta.length * 16 + 2 * pad - 6;
  drawBox(doc, x, MARGIN, width, height);
  let y = MARGIN + pad;
  for (const [label, value] of meta) {
    write(doc, label, x + pad, y, { color: COLOR.muted, width: 75 });
    write(doc, value, x + pad + 75, y, {
      font: BOLD,
      width: width - 2 * pad - 75,
      align: 'right',
    });
    y += 16;
  }

  const bottom = Math.max(supplierBottom, MARGIN + height) + 14;
  drawRule(doc, bottom, { weight: 1.5, color: COLOR.accent });
  return bottom + 16;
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
  const height = 22;
  drawRule(doc, y, { weight: 0.75, color: COLOR.text });
  let x = MARGIN;
  for (const column of COLUMNS) {
    write(doc, column.label, x + PAD, y + 7, {
      font: BOLD,
      size: 8,
      width: column.width - 2 * PAD,
      align: column.align,
    });
    x += column.width;
  }
  drawRule(doc, y + height, { weight: 0.75, color: COLOR.text });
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

  invoice.lineItems.forEach((line, index) => {
    const cells = lineCells(line, index);
    const textHeight = Math.max(
      ...cells.map((cell, i) =>
        doc
          .font(COLUMNS[i].font ?? FONT)
          .fontSize(9)
          .heightOfString(cell, { width: COLUMNS[i].width - 2 * PAD }),
      ),
    );
    const rowHeight = textHeight + 2 * ROW_PAD;

    // A row never splits across pages; the table header is repeated on each new page.
    y = ensureSpace(doc, y, rowHeight, continuedHeader);

    let x = MARGIN;
    cells.forEach((cell, i) => {
      write(doc, cell, x + PAD, y + ROW_PAD + 1.5, {
        font: COLUMNS[i].font,
        width: COLUMNS[i].width - 2 * PAD,
        align: COLUMNS[i].align,
      });
      x += COLUMNS[i].width;
    });
    y += rowHeight;
    drawRule(doc, y);
  });
  return y + 18;
}

const VAT_SUMMARY_WIDTH = 245;
const TOTALS_HEIGHT = 108;

function drawVatSummary(doc, vatBreakdown, x, y) {
  const columns = [
    { width: 85, align: 'left' },
    { width: 85, align: 'right' },
    { width: 75, align: 'right' },
  ];
  const rowHeight = 18;
  const rows = [
    ['Rate', 'Taxable (AED)', 'VAT (AED)'],
    ...vatBreakdown.map((row) => [
      RATE_LABELS[row.rateCode],
      formatAmount(row.taxableFils),
      formatAmount(row.vatFils),
    ]),
  ];

  write(doc, 'VAT summary', x, y, { font: BOLD, size: 10 });
  const top = y + 16;
  drawBox(doc, x, top, VAT_SUMMARY_WIDTH, rows.length * rowHeight);
  rows.forEach((cells, rowIndex) => {
    const rowTop = top + rowIndex * rowHeight;
    if (rowIndex > 0) drawRule(doc, rowTop, { x, width: VAT_SUMMARY_WIDTH });
    let cellX = x;
    cells.forEach((cell, i) => {
      write(doc, cell, cellX + 8, rowTop + 5, {
        font: rowIndex === 0 ? BOLD : FONT,
        size: rowIndex === 0 ? 8 : 9,
        width: columns[i].width - 16,
        align: columns[i].align,
      });
      cellX += columns[i].width;
    });
  });
  return top + rows.length * rowHeight;
}

function drawTotals(doc, totals, x, y, width) {
  const pad = 12;
  const inner = width - 2 * pad;
  const rows = [
    ['Subtotal', formatAED(totals.subtotalFils)],
    ['Discount', totals.discountFils ? `- ${formatAED(totals.discountFils)}` : formatAED(0)],
    ['Taxable amount', formatAED(totals.taxableFils)],
    ['VAT', formatAED(totals.vatFils)],
  ];

  drawBox(doc, x, y, width, TOTALS_HEIGHT);
  let cursor = y + pad;
  for (const [label, value] of rows) {
    write(doc, label, x + pad, cursor, { color: COLOR.muted, width: 80 });
    write(doc, value, x + pad + 80, cursor, { width: inner - 80, align: 'right' });
    cursor += 15;
  }
  drawRule(doc, cursor + 1, { x: x + pad, width: inner, weight: 0.75, color: COLOR.text });
  cursor += 9;
  write(doc, 'Grand total', x + pad, cursor + 1, { font: BOLD, size: 11, width: 75 });
  write(doc, formatAED(totals.grandTotalFils), x + pad + 75, cursor, {
    font: BOLD,
    size: 12,
    width: inner - 75,
    align: 'right',
  });
  return y + TOTALS_HEIGHT;
}

function drawSummary(doc, invoice, startY) {
  const { totals, vatBreakdown } = invoice;
  const height = Math.max(TOTALS_HEIGHT, (vatBreakdown.length + 1) * 18 + 16);
  const y = ensureSpace(doc, startY, height);

  const left = drawVatSummary(doc, vatBreakdown, MARGIN, y);
  const totalsX = MARGIN + VAT_SUMMARY_WIDTH + 20;
  const right = drawTotals(doc, totals, totalsX, y, MARGIN + CONTENT_WIDTH - totalsX);
  return Math.max(left, right) + 16;
}

function drawFootnotes(doc, invoice, supplier, startY) {
  let y = startY;
  if (invoice.reverseCharge) {
    y = ensureSpace(doc, y, 24);
    y = write(doc, REVERSE_CHARGE_STATEMENT, MARGIN, y, { font: BOLD, width: CONTENT_WIDTH }) + 12;
  }

  const bank = [
    supplier.bankName && `Bank: ${supplier.bankName}`,
    supplier.iban && `IBAN: ${supplier.iban}`,
    supplier.legalName && `Account name: ${supplier.legalName}`,
  ].filter(Boolean);
  const blocks = [];
  if (invoice.notes) blocks.push(['Notes', invoice.notes]);
  if (supplier.bankName || supplier.iban) blocks.push(['Bank details', bank.join('\n')]);
  if (blocks.length === 0) return;

  const heightOf = (text, width) => {
    doc.font(FONT).fontSize(9);
    return doc.heightOfString(text, { width }) + 14;
  };
  const drawBlock = ([title, text], x, top, width) => {
    const textY = write(doc, title, x, top, { font: BOLD, size: 10 }) + 2;
    return write(doc, text, x, textY, { width });
  };

  const gap = 20;
  const columnWidth = (CONTENT_WIDTH - gap) / 2;
  const rowHeight = Math.max(...blocks.map(([, text]) => heightOf(text, columnWidth)));
  if (rowHeight + 12 <= CONTENT_BOTTOM - MARGIN) {
    y = ensureSpace(doc, y, rowHeight + 12);
    drawRule(doc, y);
    blocks.forEach((block, i) => {
      drawBlock(block, MARGIN + i * (columnWidth + gap), y + 12, columnWidth);
    });
    return;
  }

  // Notes longer than a page cannot sit in a column: let PDFKit flow them at full width.
  for (const block of blocks) {
    y = ensureSpace(doc, y, heightOf(block[1], CONTENT_WIDTH));
    y = drawBlock(block, MARGIN, y, CONTENT_WIDTH) + 10;
  }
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
  const footerText = `This is a computer-generated ${invoice.status === 'draft' ? 'draft' : 'tax invoice'}.`;
  for (let i = start; i < start + count; i += 1) {
    doc.switchToPage(i);
    // Writing below the bottom margin would make PDFKit start a new page; lift it while drawing.
    const bottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    const footer = { size: 8, color: COLOR.muted, width: CONTENT_WIDTH, lineBreak: false };
    const footerY = PAGE.height - MARGIN + 4;
    drawRule(doc, footerY - 10);
    write(doc, footerText, MARGIN, footerY, footer);
    write(
      doc,
      `${invoice.invoiceNumber ?? 'Draft'}  |  Page ${i - start + 1} of ${count}`,
      MARGIN,
      footerY,
      { ...footer, align: 'right' },
    );
    if (watermark) drawWatermark(doc, watermark);
    doc.page.margins.bottom = bottom;
  }
}

/**
 * Builds the tax invoice PDF and returns the PDFKit document, a readable stream that has
 * already been ended: pipe it to the response. `compress: false` keeps the text readable,
 * which the tests use to check the Article 59 fields. `logo` is the supplier's logo image as
 * a Buffer; `onLogoError` hears about a logo that could not be drawn.
 */
export function createInvoicePdf(
  invoice,
  { supplier = {}, customer = {} },
  { compress = true, logo = null, onLogoError } = {},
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

  let y = drawHeader(doc, invoice, supplier, openLogo(doc, logo, onLogoError));
  y = drawParty(doc, 'Bill to', customer, MARGIN, y, CONTENT_WIDTH) + 18;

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
