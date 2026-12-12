import { Link } from 'react-router';
import PagePlaceholder from '../components/layout/PagePlaceholder.jsx';

export default function NotFoundPage() {
  return (
    <PagePlaceholder
      title="Page not found"
      description="The page you are looking for does not exist."
    >
      <Link
        to="/"
        className="mt-6 inline-block rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500"
      >
        Go to dashboard
      </Link>
    </PagePlaceholder>
  );
}
