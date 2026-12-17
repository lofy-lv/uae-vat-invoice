import { Navigate, useLocation, useNavigate } from 'react-router';
import { Check } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import Logo from '../components/layout/Logo.jsx';
import Card from '../components/ui/Card.jsx';
import { FullPageSpinner } from '../components/ui/Spinner.jsx';
import LoginForm from '../features/auth/LoginForm.jsx';
import SampleInvoice from '../features/auth/SampleInvoice.jsx';

const POINTS = ['5% VAT calculated exactly', 'Gap-free invoice numbers', 'PDF ready to send'];

export default function LoginPage() {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const from = location.state?.from?.pathname ?? '/';

  if (isLoading) return <FullPageSpinner label="Checking your session" />;
  if (user) return <Navigate to={from} replace />;

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <div className="flex flex-col justify-between gap-6 bg-linear-to-br from-primary to-gradient-end px-4 py-6 text-white lg:w-[45%] lg:p-12">
        <div className="flex items-center gap-2">
          <Logo className="border border-white/25 bg-black/10" />
          <span className="text-title-lg">VAT Invoice</span>
        </div>
        <div>
          <p className="max-w-sm text-headline lg:text-display">
            Compliant UAE tax invoices in two minutes
          </p>
          <ul className="mt-3 space-y-1 lg:mt-6 lg:space-y-4">
            {POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2 font-medium">
                <span className="flex size-5 items-center justify-center rounded-full bg-white/20 lg:size-6">
                  <Check aria-hidden="true" className="size-3.5" />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>
        <SampleInvoice />
      </div>

      <main className="flex flex-1 items-start justify-center px-4 py-4 lg:items-center">
        <Card className="w-full max-w-[27.5rem] p-6 lg:p-8">
          <h1 tabIndex={-1} className="text-headline outline-none">
            Sign in
          </h1>
          <p className="mb-6 text-body-sm text-muted">
            Use the admin account to manage your invoices.
          </p>
          <LoginForm onSuccess={() => navigate(from, { replace: true })} />
        </Card>
      </main>
    </div>
  );
}
