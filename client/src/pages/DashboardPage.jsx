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
import ChangeBadge from '../features/dashboard/ChangeBadge.jsx';
import InvoiceSearch from '../features/dashboard/InvoiceSearch.jsx';
import QuickActions from '../features/dashboard/QuickActions.jsx';
import RecentInvoices from '../features/dashboard/RecentInvoices.jsx';
import StatCard from '../features/dashboard/StatCard.jsx';
import StatusSummary from '../features/dashboard/StatusSummary.jsx';
import TopCustomers from '../features/dashboard/TopCustomers.jsx';
import VatByRate from '../features/dashboard/VatByRate.jsx';
import { formatMonth } from '../lib/format.js';

export default function DashboardPage() {
  const month = todayInUae().slice(0, 7);
  const summary = useQuery({
    queryKey: invoiceKeys.summary(month),
    queryFn: () => fetchSummary(month),
  });
  const data = summary.data;
  const lastMonth = data && formatMonth(data.previous.month);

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
              change={
                <ChangeBadge
                  current={data.totalBilledFils}
                  previous={data.previous.totalBilledFils}
                  period={lastMonth}
                  onDark
                />
              }
            />
            <StatCard
              label="Invoices this month"
              value={data.issuedCount}
              change={
                <ChangeBadge
                  current={data.issuedCount}
                  previous={data.previous.issuedCount}
                  period={lastMonth}
                />
              }
              hint="Issued, not counting void"
              icon={FileText}
            />
            <StatCard
              label="VAT charged"
              value={formatAED(data.vatChargedFils)}
              change={
                <ChangeBadge
                  current={data.vatChargedFils}
                  previous={data.previous.vatChargedFils}
                  period={lastMonth}
                />
              }
              hint="This month"
              icon={ShieldCheck}
              tone="success"
            />
          </dl>
          <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
            <div className="min-w-0 lg:col-span-2">
              <BillingTrend trend={data.trend} />
            </div>
            <StatusSummary counts={data.statusCounts} />
          </div>
          <div className="grid items-start gap-4 md:grid-cols-2 lg:gap-6 split:grid-cols-3">
            <TopCustomers customers={data.topCustomers} />
            <VatByRate categories={data.vatByCategory} />
            <div className="md:col-span-2 split:col-span-1">
              <QuickActions />
            </div>
          </div>
          <RecentInvoices invoices={data.recentInvoices} />
        </div>
      )}
    </>
  );
}
