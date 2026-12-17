import { Link, useNavigate } from 'react-router';
import { FileText } from 'lucide-react';
import DataTable from '../../components/ui/DataTable.jsx';
import { EmptyState } from '../../components/ui/States.jsx';
import { invoiceColumns } from '../invoices/invoiceColumns.jsx';

export default function RecentInvoices({ invoices }) {
  const navigate = useNavigate();

  return (
    <section aria-labelledby="recent-invoices" className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 id="recent-invoices" className="text-lg font-semibold">
          Latest invoices
        </h2>
        {invoices.length > 0 && (
          <Link
            to="/invoices"
            className="text-sm font-medium text-emerald-400 hover:text-emerald-300 focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            View all
          </Link>
        )}
      </div>
      {invoices.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No invoices yet"
          description="Create your first invoice. It stays a draft until you issue it."
        />
      ) : (
        <DataTable
          caption="Latest invoices"
          columns={invoiceColumns}
          rows={invoices}
          onRowClick={(invoice) => navigate(`/invoices/${invoice._id}`)}
        />
      )}
    </section>
  );
}
