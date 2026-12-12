import { Link } from 'react-router';
import { Plus } from 'lucide-react';
import PagePlaceholder from '../components/layout/PagePlaceholder.jsx';

export default function InvoiceListPage() {
  return (
    <PagePlaceholder
      title="Invoices"
      description="Search, filter and open every draft, issued and void invoice."
    >
      <Link
        to="/invoices/new"
        className="mt-6 inline-flex items-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
      >
        <Plus aria-hidden="true" className="size-4" />
        New invoice
      </Link>
    </PagePlaceholder>
  );
}
