import BusinessLogo from '../../components/layout/BusinessLogo.jsx';
import Card from '../../components/ui/Card.jsx';

/**
 * The supplier block of an invoice, from what is currently typed in the profile form and the
 * saved logo. It shows only what the invoice prints, so no logo means no logo here either.
 */
export default function InvoiceHeaderPreview({ values, logo, logoSize }) {
  const { line1, line2, city, emirate } = values.address ?? {};
  const address = [line1, line2, city, emirate].filter(Boolean).join(', ');

  return (
    <Card aria-labelledby="header-preview" className="p-4 md:p-6">
      <h2 id="header-preview" className="text-title-md">
        How your invoice header looks
      </h2>
      <p className="mt-0.5 text-body-sm text-muted">Updates as you type.</p>
      <div className="paper mt-4 space-y-1 wrap-break-word rounded-md border bg-surface p-4 text-body-sm text-on-surface">
        <div className="mb-3 space-y-2 border-b pb-3">
          <BusinessLogo logoId={logo?.id} size={logoSize} />
          <span className="block text-title-md">Tax Invoice</span>
        </div>
        <p className="text-title-md">{values.legalName || 'Your legal name'}</p>
        {values.tradeName && <p>Trading as {values.tradeName}</p>}
        <p className="text-muted">{address || 'Your address'}</p>
        <p className="font-semibold">TRN: {values.trn || 'not added yet'}</p>
      </div>
    </Card>
  );
}
