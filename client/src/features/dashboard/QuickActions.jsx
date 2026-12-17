import { Link } from 'react-router';
import { Building2, ChevronRight, FilePlus, UserPlus } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';

const ACTIONS = [
  {
    to: '/invoices/new',
    title: 'New invoice',
    text: 'Create a VAT tax invoice',
    icon: FilePlus,
    tile: 'bg-violet-soft text-on-violet-soft',
    iconTile: 'bg-violet text-white',
  },
  {
    to: '/customers',
    title: 'Customers',
    text: 'Save TRNs and billing details',
    icon: UserPlus,
    tile: 'bg-orange-soft text-on-orange-soft',
    iconTile: 'bg-orange text-slate-900',
  },
  {
    to: '/settings',
    title: 'Business settings',
    text: 'TRN, address, invoice prefix',
    icon: Building2,
    tile: 'bg-warning-soft text-on-warning-soft',
    iconTile: 'bg-warning text-slate-900',
  },
];

export default function QuickActions() {
  return (
    <Card aria-labelledby="quick-actions" className="p-4 md:p-6">
      <h2 id="quick-actions" className="text-title-md">
        Quick actions
      </h2>
      <ul className="mt-4 grid gap-4 md:grid-cols-3 split:grid-cols-1">
        {ACTIONS.map(({ to, title, text, icon: Icon, tile, iconTile }) => (
          <li key={to}>
            <Link
              to={to}
              className={`flex h-full items-center gap-4 rounded-md border p-4 transition hover:brightness-95 dark:hover:brightness-125 ${tile}`}
            >
              <span
                aria-hidden="true"
                className={`flex size-11 shrink-0 items-center justify-center rounded-md ${iconTile}`}
              >
                <Icon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-label-lg">{title}</span>
                <span className="block text-body-sm dark:text-muted">{text}</span>
              </span>
              <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
