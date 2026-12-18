import { useQuery } from '@tanstack/react-query';
import { FileText, Plus, ShieldCheck } from 'lucide-react';
import { formatAED, todayInUae } from '@uae-vat-invoice/shared';
import { invoiceKeys } from '../api/queryKeys.js';
import { fetchSummary } from '../api/stats.js';
import PageHeader from '../components/layout/PageHeader.jsx';
import LinkButton from '../components/ui/LinkButton.jsx';
import { ErrorState, LoadingState } from '../components/ui/States.jsx';
import BilledCard from '../features/dashboard/BilledCard.jsx';
import BillingTrend from '../features/dashboard/BillingTrend.jsx';
import InvoiceSearch from '../features/dashboard/InvoiceSearch.jsx';
import QuickActions from '../features/dashboard/QuickActions.jsx';
import RecentInvoices from '../features/dashboard/RecentInvoices.jsx';
import StatCard from '../features/dashboard/StatCard.jsx';
import StatusSummary from '../features/dashboard/StatusSummary.jsx';
import TopCustomers from '../features/dashboard/TopCustomers.jsx';
import VatByRate from '../features/dashboard/VatByRate.jsx';
import { formatMonth } from '../lib/format.js';

const plural = (count, word) => `${count} ${count === 1 ? word : `${word}s`}`;

const monthFormatter = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' });
const shortMonth = (month) => monthFormatter.format(new Date(`${month}-01T00:00:00Z`));

export default function DashboardPage() {
  const month = todayInUae().slice(0, 7);
  const summary = useQuery({
    queryKey: invoiceKeys.summary(month),
    queryFn: () => fetchSummary(month),
  });
  const data = summary.data;
  const standardRatedFils =
    data?.vatByCategory.find((category) => category.category === 'SR').taxableFils ?? 0;

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={formatMonth(month)}
        actions={
          <>
            <InvoiceSearch />
            <LinkButton to="/invoices/new" className="max-sm:hidden">
              <Plus aria-hidden="true" className="size-4" />
              New invoice
            </LinkButton>
          </>
        }
      />

      {summary.isPending && <LoadingState label="Loading dashboard" />}
      {summary.isError && !data && (
        <ErrorState
          title="Could not load the dashboard"
          error={summary.error}
          onRetry={() => summary.refetch()}
        />
      )}
      {data && (
        <div className="space-y-4 lg:space-y-6">
          <dl className="grid grid-cols-2 gap-2 sm:gap-4 lg:gap-6 xl:grid-cols-3">
            <BilledCard
              totalBilledFils={data.totalBilledFils}
              issuedCount={data.issuedCount}
              draftCount={data.draftCount}
            />
            <StatCard
              label="Invoices this month"
              value={data.issuedCount}
              hint={[
                data.voidCount ? `Issued, excluding ${data.voidCount} void` : 'Issued',
                `${plural(data.draftCount, 'draft')} open`,
              ].join(' · ')}
              icon={FileText}
            />
            <StatCard
              label="VAT charged"
              value={formatAED(data.vatChargedFils)}
              hint={`5% UAE VAT on ${formatAED(standardRatedFils)} standard rated`}
              icon={ShieldCheck}
              tone="success"
            />
          </dl>
          <QuickActions />
          <div className="grid gap-4 lg:gap-6 xl:grid-cols-12">
            <div className="min-w-0 xl:col-span-8">
              <BillingTrend trend={data.trend} />
            </div>
            <div className="xl:col-span-4">
              <StatusSummary counts={data.statusCounts} />
            </div>
          </div>
          <div className="grid gap-4 lg:gap-6 xl:grid-cols-12">
            <div className="min-w-0 xl:col-span-7">
              <TopCustomers customers={data.topCustomers} />
            </div>
            <div className="min-w-0 xl:col-span-5">
              <VatByRate categories={data.vatByCategory} monthLabel={shortMonth(month)} />
            </div>
          </div>
          <RecentInvoices invoices={data.recentInvoices} />
        </div>
      )}
    </>
  );
}
