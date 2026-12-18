import { Navigate, useLocation, useNavigate } from 'react-router';
import { Check } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import Logo from '../components/layout/Logo.jsx';
import Card from '../components/ui/Card.jsx';
import { FullPageSpinner } from '../components/ui/Spinner.jsx';
import LoginForm from '../features/auth/LoginForm.jsx';
import loginIllustration from '../assets/login-illustration.svg';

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
      <div className="flex flex-col items-center gap-4 bg-linear-to-br from-primary to-gradient-end px-6 pt-6 pb-12 text-center text-white lg:w-[45%] lg:items-stretch lg:justify-between lg:gap-6 lg:p-12 lg:text-left">
        <div className="order-1 flex items-center gap-2">
          <Logo className="border border-white/25 bg-black/10" />
          <span className="text-title-md lg:text-title-lg">VAT Invoice</span>
        </div>
        <div className="order-3 lg:order-2">
          <p className="max-w-80 text-headline text-balance lg:max-w-sm lg:text-display">
            Compliant UAE tax invoices in two minutes
          </p>
          <ul className="mt-6 hidden space-y-4 lg:block">
            {POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2 font-medium">
                <span className="flex size-6 items-center justify-center rounded-full bg-white/20">
                  <Check aria-hidden="true" className="size-3.5" />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>
        <img
          src={loginIllustration}
          alt=""
          width={640}
          height={360}
          className="order-2 h-auto w-full max-w-75 object-contain lg:order-3 lg:max-h-[45vh] lg:max-w-xl lg:object-left"
        />
      </div>

      <main className="-mt-6 flex flex-1 flex-col items-center gap-6 px-4 pb-8 lg:mt-0 lg:justify-center lg:py-4">
        <Card className="w-full max-w-[27.5rem] p-6 lg:p-8">
          <h1 tabIndex={-1} className="text-headline outline-none">
            Sign in
          </h1>
          <p className="mb-6 text-body-sm text-muted">
            Use the admin account to manage your invoices.
          </p>
          <LoginForm onSuccess={() => navigate(from, { replace: true })} />
        </Card>
        <ul className="w-full max-w-[27.5rem] space-y-2 px-2 lg:hidden">
          {POINTS.map((point) => (
            <li key={point} className="flex items-center gap-2 text-body-sm text-on-neutral-soft">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-success-soft text-on-success-soft">
                <Check aria-hidden="true" className="size-3.5" />
              </span>
              {point}
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
