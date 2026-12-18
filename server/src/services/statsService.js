import { Invoice } from '../models/index.js';
import { findListItems } from './invoiceService.js';

const RECENT_LIMIT = 5;
const TREND_MONTHS = 6;
const TOP_CUSTOMERS = 5;
const VAT_CATEGORIES = ['SR', 'ZR', 'EX', 'RC'];

const monthStart = (month) => new Date(`${month}-01T00:00:00Z`);

function addMonths(month, count) {
  const date = monthStart(month);
  date.setUTCMonth(date.getUTCMonth() + count);
  return date.toISOString().slice(0, 7);
}

/** Issue dates are stored at UTC midnight, so the month's bounds are UTC midnights too. */
const monthRange = (first, last = first) => ({
  $gte: monthStart(first),
  $lt: monthStart(addMonths(last, 1)),
});

/**
 * Dashboard figures for `month` ("YYYY-MM", by issue date). Money totals, the trend, the VAT
 * split and top customers count issued invoices only; drafts and void invoices are left out.
 * The trend and top customers cover the six months ending with `month`. `voidCount` is the
 * month's void invoices; the draft count, status counts and latest invoices cover all months.
 */
export async function getMonthlySummary(month) {
  const firstMonth = addMonths(month, 1 - TREND_MONTHS);
  const months = Array.from({ length: TREND_MONTHS }, (_, i) => addMonths(firstMonth, i));

  const [[issued], statuses, voidCount, recentInvoices] = await Promise.all([
    Invoice.aggregate([
      { $match: { status: 'issued', issueDate: monthRange(firstMonth, month) } },
      {
        $facet: {
          byMonth: [
            {
              $group: {
                _id: { $dateToString: { date: '$issueDate', format: '%Y-%m' } },
                issuedCount: { $sum: 1 },
                taxableFils: { $sum: '$totals.taxableFils' },
                vatFils: { $sum: '$totals.vatFils' },
                totalBilledFils: { $sum: '$totals.grandTotalFils' },
              },
            },
          ],
          topCustomers: [
            { $sort: { issueDate: -1, _id: -1 } },
            {
              $group: {
                _id: '$customerId',
                name: { $first: '$customer.name' },
                billedFils: { $sum: '$totals.grandTotalFils' },
                invoiceCount: { $sum: 1 },
                lastIssueDate: { $first: '$issueDate' },
              },
            },
            { $sort: { billedFils: -1, lastIssueDate: -1 } },
            { $limit: TOP_CUSTOMERS },
          ],
          vatByCategory: [
            { $match: { issueDate: monthRange(month) } },
            { $unwind: '$vatBreakdown' },
            {
              $group: {
                _id: { $cond: ['$reverseCharge', 'RC', '$vatBreakdown.rateCode'] },
                taxableFils: { $sum: '$vatBreakdown.taxableFils' },
                vatFils: { $sum: '$vatBreakdown.vatFils' },
              },
            },
          ],
        },
      },
    ]),
    Invoice.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Invoice.countDocuments({ status: 'void', issueDate: monthRange(month) }),
    findListItems({}, { limit: RECENT_LIMIT }),
  ]);

  const byMonth = new Map(issued.byMonth.map(({ _id, ...totals }) => [_id, totals]));
  const trend = months.map((m) => ({
    month: m,
    issuedCount: 0,
    taxableFils: 0,
    vatFils: 0,
    totalBilledFils: 0,
    ...byMonth.get(m),
  }));
  const current = trend.at(-1);
  const previous = trend.at(-2);

  const statusCounts = { draft: 0, issued: 0, void: 0 };
  for (const { _id, count } of statuses) statusCounts[_id] = count;

  const byCategory = new Map(issued.vatByCategory.map(({ _id, ...totals }) => [_id, totals]));

  return {
    month,
    issuedCount: current.issuedCount,
    totalBilledFils: current.totalBilledFils,
    vatChargedFils: current.vatFils,
    draftCount: statusCounts.draft,
    voidCount,
    previous: {
      month: previous.month,
      issuedCount: previous.issuedCount,
      totalBilledFils: previous.totalBilledFils,
      vatChargedFils: previous.vatFils,
    },
    trend,
    statusCounts,
    vatByCategory: VAT_CATEGORIES.map((category) => ({
      category,
      taxableFils: byCategory.get(category)?.taxableFils ?? 0,
      vatFils: byCategory.get(category)?.vatFils ?? 0,
    })),
    topCustomers: issued.topCustomers.map(({ _id, ...customer }) => ({
      customerId: String(_id),
      ...customer,
    })),
    recentInvoices,
  };
}
