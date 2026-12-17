import { Invoice } from '../models/index.js';
import { findListItems } from './invoiceService.js';

const RECENT_LIMIT = 5;

/** Issue dates are stored at UTC midnight, so the month's bounds are UTC midnights too. */
function monthRange(month) {
  const start = new Date(`${month}-01T00:00:00Z`);
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);
  return { $gte: start, $lt: end };
}

/**
 * Totals of the invoices issued in `month` ("YYYY-MM", by issue date). Drafts and void invoices
 * are not counted. The draft count and the latest invoices cover all months.
 */
export async function getMonthlySummary(month) {
  const [[totals], draftCount, recentInvoices] = await Promise.all([
    Invoice.aggregate([
      { $match: { status: 'issued', issueDate: monthRange(month) } },
      {
        $group: {
          _id: null,
          issuedCount: { $sum: 1 },
          totalBilledFils: { $sum: '$totals.grandTotalFils' },
          vatChargedFils: { $sum: '$totals.vatFils' },
        },
      },
    ]),
    Invoice.countDocuments({ status: 'draft' }),
    findListItems({}, { limit: RECENT_LIMIT }),
  ]);

  return {
    month,
    issuedCount: totals?.issuedCount ?? 0,
    totalBilledFils: totals?.totalBilledFils ?? 0,
    vatChargedFils: totals?.vatChargedFils ?? 0,
    draftCount,
    recentInvoices,
  };
}
