import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Banknote, FilePen, FileText, Percent, Plus } from 'lucide-react';
import { formatAmount, todayInUae } from '@uae-vat-invoice/shared';
import { invoiceKeys } from '../api/queryKeys.js';
import { fetchSummary } from '../api/stats.js';
import Button from '../components/ui/Button.jsx';
import { ErrorState, LoadingState } from '../components/ui/States.jsx';
import RecentInvoices from '../features/dashboard/RecentInvoices.jsx';
import StatCard from '../features/dashboard/StatCard.jsx';
import { formatMonth } from '../lib/format.js';

export default function DashboardPage() {
  const navigate = useNavigate();
  const month = todayInUae().slice(0, 7);
  const summary = useQuery({
    queryKey: invoiceKeys.summary(month),
    queryFn: () => fetchSummary(month),
  });
  const data = summary.data;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-slate-400">Your invoicing in {formatMonth(month)}.</p>
        </div>
        <Button onClick={() => navigate('/invoices/new')}>
          <Plus aria-hidden="true" className="size-4" />
          New invoice
        </Button>
      </div>

      {summary.isPending && <LoadingState label="Loading dashboard" />}
      {summary.isError && !data && (
        <ErrorState
          title="Could not load the dashboard"
          error={summary.error}
          onRetry={() => summary.refetch()}
        />
      )}
      {data && (
        <>
          <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Invoices this month"
              value={data.issuedCount}
              hint="Issued, not counting void"
              icon={FileText}
            />
            <StatCard
              label="Total billed (AED)"
              value={formatAmount(data.totalBilledFils)}
              hint="This month, including VAT"
              icon={Banknote}
            />
            <StatCard
              label="VAT charged (AED)"
              value={formatAmount(data.vatChargedFils)}
              hint="This month"
              icon={Percent}
            />
            <StatCard
              label="Drafts"
              value={data.draftCount}
              hint="All drafts not issued yet"
              icon={FilePen}
            />
          </dl>
          <RecentInvoices invoices={data.recentInvoices} />
        </>
      )}
    </div>
  );
}
