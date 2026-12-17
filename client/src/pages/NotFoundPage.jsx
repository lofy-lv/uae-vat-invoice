import { FileQuestion } from 'lucide-react';
import PageHeader from '../components/layout/PageHeader.jsx';
import LinkButton from '../components/ui/LinkButton.jsx';
import { EmptyState } from '../components/ui/States.jsx';

export default function NotFoundPage() {
  return (
    <>
      <PageHeader title="Page not found" />
      <EmptyState
        icon={FileQuestion}
        title="There is nothing here"
        description="The page you are looking for does not exist."
        action={<LinkButton to="/">Go to dashboard</LinkButton>}
      />
    </>
  );
}
