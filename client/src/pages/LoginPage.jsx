import { Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import LoginForm from '../features/auth/LoginForm.jsx';
import { FullPageSpinner } from '../components/ui/Spinner.jsx';

export default function LoginPage() {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const from = location.state?.from?.pathname ?? '/';

  if (isLoading) return <FullPageSpinner label="Checking your session" />;
  if (user) return <Navigate to={from} replace />;

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <span
            aria-hidden="true"
            className="mx-auto mb-4 flex size-10 items-center justify-center rounded-lg bg-emerald-600 font-bold text-white"
          >
            V
          </span>
          <h1 className="text-2xl font-semibold tracking-tight">Log in</h1>
          <p className="mt-2 text-sm text-slate-400">
            Sign in with the admin account to manage invoices.
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 shadow-lg">
          <LoginForm onSuccess={() => navigate(from, { replace: true })} />
        </div>
      </div>
    </main>
  );
}
