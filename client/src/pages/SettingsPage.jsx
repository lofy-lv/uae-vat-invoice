import { useBusinessProfile } from '../hooks/useBusinessProfile.js';
import { ErrorState, LoadingState } from '../components/ui/States.jsx';
import SettingsSection from '../features/settings/SettingsSection.jsx';
import BusinessProfileForm from '../features/settings/BusinessProfileForm.jsx';
import InvoiceSettingsForm from '../features/settings/InvoiceSettingsForm.jsx';
import ChangePasswordForm from '../features/settings/ChangePasswordForm.jsx';

export default function SettingsPage() {
  const business = useBusinessProfile();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-slate-400">
          Your business details are printed on every invoice you issue.
        </p>
      </div>

      {business.isPending && <LoadingState label="Loading your business profile" />}
      {business.isError && (
        <ErrorState
          title="Could not load your business profile"
          error={business.error}
          onRetry={() => business.refetch()}
        />
      )}
      {business.isSuccess && (
        <>
          <SettingsSection
            title="Business profile"
            description="Legal name, address, emirate and TRN are required before you can issue an invoice."
          >
            <BusinessProfileForm profile={business.data.profile} />
          </SettingsSection>
          <SettingsSection
            title="Invoice settings"
            description="Numbering prefix and the text added to new invoices."
          >
            <InvoiceSettingsForm profile={business.data.profile} />
          </SettingsSection>
        </>
      )}

      <SettingsSection title="Account" description="Change the password you log in with.">
        <ChangePasswordForm />
      </SettingsSection>
    </div>
  );
}
