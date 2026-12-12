import { useParams } from 'react-router';
import PagePlaceholder from '../components/layout/PagePlaceholder.jsx';

export default function InvoiceDetailPage() {
  const { id } = useParams();
  return (
    <PagePlaceholder
      title="Invoice"
      description={`Preview, download, duplicate or void invoice ${id}.`}
    />
  );
}
