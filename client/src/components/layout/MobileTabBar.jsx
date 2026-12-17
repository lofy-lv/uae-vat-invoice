import { Link, NavLink } from 'react-router';
import { Plus } from 'lucide-react';
import { navLinks } from './navLinks.js';

function Tab({ to, label, icon: Icon }) {
  return (
    <li className="flex-1">
      <NavLink
        to={to}
        end={to === '/'}
        className={({ isActive }) =>
          `flex flex-col items-center gap-1 py-2 text-xs font-semibold ${isActive ? 'text-link' : 'text-muted'}`
        }
      >
        <Icon aria-hidden="true" className="size-5" />
        {label}
      </NavLink>
    </li>
  );
}

export default function MobileTabBar() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t bg-surface pb-[env(safe-area-inset-bottom)] shadow-bar lg:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-start px-2">
        {navLinks.slice(0, 2).map((link) => (
          <Tab key={link.to} {...link} />
        ))}
        <li className="px-2">
          <Link
            to="/invoices/new"
            aria-label="New invoice"
            className="-mt-2 flex size-12 items-center justify-center rounded-full bg-primary text-white shadow-fab"
          >
            <Plus aria-hidden="true" className="size-5" />
          </Link>
        </li>
        {navLinks.slice(2).map((link) => (
          <Tab key={link.to} {...link} />
        ))}
      </ul>
    </nav>
  );
}
