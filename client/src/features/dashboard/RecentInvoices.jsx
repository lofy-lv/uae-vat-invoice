import { Link, useNavigate } from 'react-router';
import { ArrowRight, FileText, Plus } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import LinkButton from '../../components/ui/LinkButton.jsx';
import { EmptyState } from '../../components/ui/States.jsx';
import InvoiceCard from '../invoices/InvoiceCard.jsx';
import { invoiceColumns } from '../invoices/invoiceColumns.jsx';

// The dashboard table is narrower and shows the month's VAT above it.
const columns = invoiceColumns.filter((column) => column.key !== 'vat');

export default function RecentInvoices({ invoices }) {
  const navigate = useNavigate();

  if (invoices.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="No invoices yet"
        description="Create your first invoice. It stays a draft until you issue it."
        action={
          <LinkButton to="/invoices/new">
            <Plus aria-hidden="true" className="size-4" />
            Create your first invoice
          </LinkButton>
        }
      />
    );
  }

  return (
    <Card plainOnMobile aria-labelledby="recent-invoices">
      <div className="mb-2 flex items-center justify-between gap-4">
        <h2 id="recent-invoices" className="text-title-md">
          Recent invoices
        </h2>
        <Link
          to="/invoices"
          className="flex items-center gap-1 text-label-lg text-link hover:underline"
        >
          View all
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <DataTable
        caption="Recent invoices"
        columns={columns}
        rows={invoices}
        onRowClick={(invoice) => navigate(`/invoices/${invoice._id}`)}
        renderCard={(invoice) => <InvoiceCard invoice={invoice} />}
      />
    </Card>
  );
}
