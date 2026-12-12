import { useParams } from 'react-router';
import PagePlaceholder from '../components/layout/PagePlaceholder.jsx';

export default function InvoiceEditPage() {
  const { id } = useParams();
  return <PagePlaceholder title="Edit draft" description={`Edit draft invoice ${id}.`} />;
}
