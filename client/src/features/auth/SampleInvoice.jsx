import { formatAED } from '@uae-vat-invoice/shared';
import StatusBadge from '../../components/ui/StatusBadge.jsx';

const Row = ({ label, value }) => (
  <div className="flex justify-between gap-4 text-body-sm">
    <span className="text-muted">{label}</span>
    <span className="tabular-nums">{value}</span>
  </div>
);

/** Made-up invoice that decorates the login page on large screens. */
export default function SampleInvoice() {
  return (
    <div
      aria-hidden="true"
      className="hidden max-w-md rounded-lg border bg-surface p-6 text-on-surface shadow-drawer lg:block"
    >
      <div className="flex items-start justify-between border-b pb-3">
        <div>
          <p className="text-label-sm uppercase tracking-wide text-muted">Tax invoice</p>
          <p className="mt-1 text-title-md">INV-2026-0012</p>
        </div>
        <StatusBadge status="issued" />
      </div>
      <div className="border-b py-4">
        <p className="text-label-sm text-muted">Bill to</p>
        <p>Desert Bloom Trading LLC</p>
      </div>
      <div className="space-y-1 py-3">
        <Row label="Subtotal" value={formatAED(1400000)} />
        <Row label="VAT (5%)" value={formatAED(70000)} />
      </div>
      <div className="flex items-baseline justify-between border-t pt-3">
        <span className="text-label-lg">Grand total</span>
        <span className="text-title-md tabular-nums text-link">{formatAED(1470000)}</span>
      </div>
    </div>
  );
}
