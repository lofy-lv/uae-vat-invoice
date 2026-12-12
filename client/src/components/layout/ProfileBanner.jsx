import { Link, useLocation } from 'react-router';
import { AlertTriangle } from 'lucide-react';
import { useBusinessProfile } from '../../hooks/useBusinessProfile.js';
import { PROFILE_FIELD_LABELS } from '../../lib/format.js';

export default function ProfileBanner() {
  const { data } = useBusinessProfile();
  const { pathname } = useLocation();

  // Stay quiet while loading or on error; the banner is a nudge, not a blocker.
  if (!data || data.isComplete) return null;

  const missing = data.missingFields.map((field) => PROFILE_FIELD_LABELS[field] ?? field);

  return (
    <div
      role="status"
      className="mb-6 flex flex-col gap-3 rounded-xl border border-amber-700/60 bg-amber-950/40 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex gap-3">
        <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-amber-400" />
        <div>
          <p className="font-medium text-amber-200">Complete your business profile</p>
          <p className="text-amber-100/80">
            You need to add your {missing.join(', ')} before you can issue invoices.
          </p>
        </div>
      </div>
      {pathname !== '/settings' && (
        <Link
          to="/settings"
          className="shrink-0 rounded-md bg-amber-500 px-3 py-1.5 text-center font-medium text-slate-950 hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
        >
          Go to Settings
        </Link>
      )}
    </div>
  );
}
