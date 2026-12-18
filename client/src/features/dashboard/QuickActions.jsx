import { Link } from 'react-router';
import { Building2, ChevronRight, FilePlus, UserPlus } from 'lucide-react';

const ACTIONS = [
  {
    to: '/invoices/new',
    title: 'New invoice',
    text: 'Create a VAT tax invoice',
    icon: FilePlus,
    tile: 'bg-violet-soft text-on-violet-soft',
  },
  {
    to: '/customers',
    title: 'Customers',
    text: 'TRNs and billing details',
    icon: UserPlus,
    tile: 'bg-orange-soft text-on-orange-soft',
  },
  {
    to: '/settings',
    title: 'Business settings',
    text: 'TRN, address, invoice prefix',
    icon: Building2,
    tile: 'bg-warning-soft text-on-warning-soft',
  },
];

/** A slim row of shortcuts under the month's figures. */
export default function QuickActions() {
  return (
    <nav aria-label="Quick actions">
      <ul className="grid gap-2 sm:gap-4 lg:gap-6 xl:grid-cols-3">
        {ACTIONS.map(({ to, title, text, icon: Icon, tile }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex h-full items-center gap-4 rounded-lg border bg-surface px-4 py-3 shadow-card transition-colors hover:bg-surface-raised lg:px-6 lg:py-4"
            >
              <span
                aria-hidden="true"
                className={`flex size-10 shrink-0 items-center justify-center rounded-md ${tile}`}
              >
                <Icon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-label-lg">{title}</span>
                <span className="block text-body-sm text-muted">{text}</span>
              </span>
              <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
