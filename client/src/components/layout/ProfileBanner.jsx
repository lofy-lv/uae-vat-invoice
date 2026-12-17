import { Link, useLocation } from 'react-router';
import { TriangleAlert } from 'lucide-react';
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
      className="flex gap-2 border-b border-warning/40 bg-warning-soft px-4 py-2 text-body-sm text-on-warning-soft lg:px-6"
    >
      <TriangleAlert aria-hidden="true" className="mt-px size-4 shrink-0" />
      <p>
        Complete your business profile to start issuing invoices. Missing: {missing.join(', ')}.
        {pathname !== '/settings' && (
          <>
            {' '}
            <Link to="/settings" className="font-semibold underline underline-offset-2">
              Go to Settings
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
