import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../../hooks/useAuth.js';
import Button from '../ui/Button.jsx';
import { FullPageSpinner } from '../ui/Spinner.jsx';

export default function ProtectedRoute() {
  const { user, isLoading, isError, refetch } = useAuth();
  const location = useLocation();

  if (isLoading) return <FullPageSpinner label="Checking your session" />;

  if (isError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <p role="alert" className="text-slate-300">
          We could not reach the server to check your session.
        </p>
        <Button variant="secondary" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  return <Outlet />;
}
