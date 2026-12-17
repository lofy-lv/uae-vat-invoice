import { useState } from 'react';
import { Building2, SlidersHorizontal, UserCog } from 'lucide-react';
import { useBusinessProfile } from '../hooks/useBusinessProfile.js';
import PageHeader from '../components/layout/PageHeader.jsx';
import { ErrorState, LoadingState } from '../components/ui/States.jsx';
import BusinessProfileForm from '../features/settings/BusinessProfileForm.jsx';
import ChangePasswordForm from '../features/settings/ChangePasswordForm.jsx';
import InvoiceHeaderPreview from '../features/settings/InvoiceHeaderPreview.jsx';
import InvoiceSettingsForm from '../features/settings/InvoiceSettingsForm.jsx';
import SettingsSection from '../features/settings/SettingsSection.jsx';
import SettingsTabs from '../features/settings/SettingsTabs.jsx';

export default function SettingsPage() {
  const business = useBusinessProfile();
  const [typedProfile, setTypedProfile] = useState(null);

  // Only the two profile tabs need the saved profile; the password form works without it.
  const withProfile = (render) => {
    if (business.isPending) return <LoadingState label="Loading your business profile" />;
    if (business.isError) {
      return (
        <ErrorState
          title="Could not load your business profile"
          error={business.error}
          onRetry={() => business.refetch()}
        />
      );
    }
    return render(business.data.profile);
  };

  const tabs = [
    {
      key: 'business',
      label: 'Business profile',
      icon: Building2,
      content: (
        <SettingsSection
          title="Business profile"
          description="Printed on every invoice. Legal name, address, emirate and TRN are required before you can issue."
        >
          {withProfile((profile) => (
            <BusinessProfileForm profile={profile} onValuesChange={setTypedProfile} />
          ))}
        </SettingsSection>
      ),
    },
    {
      key: 'invoices',
      label: 'Invoice settings',
      icon: SlidersHorizontal,
      content: (
        <SettingsSection
          title="Invoice settings"
          description="Numbering prefix and the text added to new invoices."
        >
          {withProfile((profile) => (
            <InvoiceSettingsForm profile={profile} />
          ))}
        </SettingsSection>
      ),
    },
    {
      key: 'account',
      label: 'Account',
      icon: UserCog,
      content: (
        <SettingsSection title="Account" description="Change the password you log in with.">
          <ChangePasswordForm />
        </SettingsSection>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid items-start gap-4 lg:gap-6 split:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <SettingsTabs tabs={tabs} />
        </div>
        {business.isSuccess && typedProfile && <InvoiceHeaderPreview values={typedProfile} />}
      </div>
    </>
  );
}
