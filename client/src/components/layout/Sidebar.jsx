import { NavLink } from 'react-router';
import { LogOut } from 'lucide-react';
import { useAuth, useLogout } from '../../hooks/useAuth.js';
import { businessDisplayName, useBusinessProfile } from '../../hooks/useBusinessProfile.js';
import BusinessMark from './BusinessMark.jsx';
import Logo, { APP_NAME } from './Logo.jsx';
import { navLinks } from './navLinks.js';

const pill =
  'flex w-full items-center gap-4 rounded-full px-4 py-2 text-label-lg transition-colors focus-visible:outline-white';
const idle = 'text-sidebar-muted hover:bg-white/10 hover:text-white';

export default function Sidebar() {
  const { user } = useAuth();
  const { data: business } = useBusinessProfile();
  const logout = useLogout();

  return (
    <div className="flex h-full flex-col gap-8 overflow-y-auto p-6">
      <div className="flex items-center gap-2 px-1">
        <Logo />
        <span className="text-title-md font-bold text-white">{APP_NAME}</span>
      </div>
      <nav aria-label="Main">
        <ul className="space-y-1">
          {navLinks.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `${pill} ${isActive ? 'bg-sidebar-pill text-white' : idle}`
                }
              >
                <Icon aria-hidden="true" className="size-4" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-auto border-t border-sidebar-border pt-6">
        <div className="mb-4 flex items-center gap-3 px-1">
          <BusinessMark profile={business?.profile} logo={business?.logo} />
          <div className="min-w-0">
            <p className="text-xs text-sidebar-muted">Business profile</p>
            <p className="truncate text-label-lg text-white">
              {businessDisplayName(business?.profile)}
            </p>
            {user && (
              <p title={user.email} className="truncate text-xs text-sidebar-muted">
                {user.email}
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
          aria-busy={logout.isPending || undefined}
          className={`${pill} ${idle} disabled:opacity-60`}
        >
          <LogOut aria-hidden="true" className="size-4" />
          Logout
        </button>
      </div>
    </div>
  );
}
