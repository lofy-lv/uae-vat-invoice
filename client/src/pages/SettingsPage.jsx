import { useState } from 'react';
import { useBusinessProfile } from '../hooks/useBusinessProfile.js';
import PageHeader from '../components/layout/PageHeader.jsx';
import { ErrorState, LoadingState } from '../components/ui/States.jsx';
import BusinessProfileForm from '../features/settings/BusinessProfileForm.jsx';
import ChangePasswordForm from '../features/settings/ChangePasswordForm.jsx';
import InvoiceHeaderPreview from '../features/settings/InvoiceHeaderPreview.jsx';
import InvoiceSettingsForm from '../features/settings/InvoiceSettingsForm.jsx';
import LogoField from '../features/settings/LogoField.jsx';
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
      content: (
        <SettingsSection
          title="Business profile"
          description="Printed on every invoice. Legal name, address, emirate and TRN are required before you can issue."
        >
          {withProfile((profile) => (
            <>
              <LogoField logo={business.data.logo} />
              <BusinessProfileForm profile={profile} onValuesChange={setTypedProfile} />
            </>
          ))}
        </SettingsSection>
      ),
    },
    {
      key: 'invoices',
      label: 'Invoice settings',
      content: (
        <SettingsSection
          title="Invoice settings"
          description="Numbering prefix, logo size and the text added to new invoices."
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
      <SettingsTabs
        tabs={tabs}
        aside={
          business.isSuccess &&
          typedProfile && (
            <InvoiceHeaderPreview
              values={typedProfile}
              logo={business.data.logo}
              logoSize={business.data.profile.logoSize}
            />
          )
        }
      />
    </>
  );
}
