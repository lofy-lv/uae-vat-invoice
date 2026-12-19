import { formatAED } from '@uae-vat-invoice/shared';
import Card from '../../components/ui/Card.jsx';
import { formatMonth } from '../../lib/format.js';

const TICK_COUNT = 2;

const shortMonth = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' });
const monthLabel = (month) => shortMonth.format(new Date(`${month}-01T00:00:00Z`));

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const full = new Intl.NumberFormat('en');

/** A round step (1, 2, 2.5, 4 or 5 × 10ⁿ AED) so the axis reads 0 / 40K / 80K, never 0 / 39,350. */
function axisTicks(maxFils) {
  const maxAed = maxFils / 100;
  if (maxAed === 0) return [0];
  const rough = maxAed / TICK_COUNT;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 4, 5, 10].map((m) => m * magnitude).find((s) => s >= rough);
  const top = Math.ceil(maxAed / step) * step;
  return Array.from({ length: top / step + 1 }, (_, i) => i * step);
}

const invoiceWord = (count) => (count === 1 ? 'invoice' : 'invoices');

// A tooltip shows on hover and on keyboard focus; pointing at one month drops the focus from
// another so their two tooltips never overlap.
const hideFocusedTooltip = (event) => {
  const focused = document.activeElement;
  if (focused !== event.currentTarget && event.currentTarget.parentElement.contains(focused)) {
    focused.blur();
  }
};

/** Amount billed per month (issued invoices, incl. VAT) for the months in `trend`. */
export default function BillingTrend({ trend }) {
  const ticks = axisTicks(Math.max(...trend.map((m) => m.totalBilledFils)));
  const topFils = ticks.at(-1) * 100;
  const format = ticks.at(-1) >= 10_000 ? compact : full;
  const height = (fils) => (topFils === 0 ? 0 : (fils / topFils) * 100);
  const hasData = topFils > 0;
  const current = trend.at(-1);

  return (
    <Card aria-labelledby="billing-trend" className="flex h-full flex-col p-4 lg:p-6">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div>
          <h2 id="billing-trend" className="text-title-md">
            Billed per month
          </h2>
          <p className="mt-1 text-body-sm text-muted">
            Last 6 months, issued invoices incl. VAT (AED)
          </p>
        </div>
        <p className="text-body-sm whitespace-nowrap text-muted tabular-nums">
          {monthLabel(current.month)} {current.month.slice(0, 4)}:{' '}
          {formatAED(current.totalBilledFils)}
        </p>
      </div>

      {!hasData ? (
        <p className="mt-4 text-body-md text-muted">No invoices issued in the last 6 months.</p>
      ) : (
        <div className="mt-6 flex flex-col">
          <div className="flex h-44 gap-2">
            <div aria-hidden="true" className="relative w-10 shrink-0">
              {ticks.map((tick) => (
                <span
                  key={tick}
                  style={{ bottom: `${height(tick * 100)}%` }}
                  className="absolute right-0 translate-y-1/2 text-label-sm font-medium text-muted tabular-nums"
                >
                  {format.format(tick)}
                </span>
              ))}
            </div>
            <div className="relative flex-1">
              {ticks.map((tick) => (
                <span
                  key={tick}
                  aria-hidden="true"
                  style={{ bottom: `${height(tick * 100)}%` }}
                  className="absolute inset-x-0 border-t border-chart-grid"
                />
              ))}
              <div role="group" aria-label="Billed per month" className="absolute inset-0 flex">
                {trend.map((month, index) => {
                  const isLast = index === trend.length - 1;
                  const align =
                    index === 0 ? 'left-0' : isLast ? 'right-0' : 'left-1/2 -translate-x-1/2';
                  return (
                    <div
                      key={month.month}
                      tabIndex={0}
                      role="img"
                      onMouseEnter={hideFocusedTooltip}
                      aria-label={`${formatMonth(month.month)}: ${formatAED(month.totalBilledFils)} billed, ${month.issuedCount} ${invoiceWord(month.issuedCount)}`}
                      className="group relative flex flex-1 flex-col items-center justify-end rounded-sm px-2 outline-none focus-visible:ring-2 focus-visible:ring-primary sm:px-4"
                    >
                      {month.totalBilledFils === 0 && (
                        <div className="h-1 w-full max-w-10 rounded-full bg-chart-grid" />
                      )}
                      <div
                        style={{ height: `${height(month.totalBilledFils)}%` }}
                        className={`relative w-full max-w-11 rounded-t-md transition-opacity group-hover:opacity-80 ${
                          isLast ? 'bg-linear-to-t from-primary to-gradient-end' : 'bg-chart-1/45'
                        }`}
                      >
                        {isLast && month.totalBilledFils > 0 && (
                          <span
                            aria-hidden="true"
                            className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 text-label-sm whitespace-nowrap tabular-nums"
                          >
                            {format.format(month.totalBilledFils / 100)}
                          </span>
                        )}
                      </div>
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute bottom-full z-10 mb-2 hidden w-max rounded-md border bg-surface px-3 py-2 text-body-sm shadow-card group-hover:block group-focus-visible:block ${align}`}
                      >
                        <p className="text-label-sm">{formatMonth(month.month)}</p>
                        <p className="mt-1 font-semibold tabular-nums">
                          {formatAED(month.totalBilledFils)}
                        </p>
                        <p className="text-muted tabular-nums">
                          {formatAED(month.taxableFils)} + VAT {formatAED(month.vatFils)}
                        </p>
                        <p className="text-muted">
                          {month.issuedCount} {invoiceWord(month.issuedCount)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <div aria-hidden="true" className="mt-2 flex gap-2">
            <span className="w-10 shrink-0" />
            <span className="flex flex-1">
              {trend.map((month, index) => (
                <span
                  key={month.month}
                  className={`flex-1 text-center text-label-sm ${
                    index === trend.length - 1 ? 'text-on-surface' : 'font-medium text-muted'
                  }`}
                >
                  {monthLabel(month.month)}
                </span>
              ))}
            </span>
          </div>
        </div>
      )}
    </Card>
  );
}
