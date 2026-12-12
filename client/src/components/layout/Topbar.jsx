import { LogOut, Menu } from 'lucide-react';
import { useAuth, useLogout } from '../../hooks/useAuth.js';
import { businessDisplayName, useBusinessProfile } from '../../hooks/useBusinessProfile.js';
import Button from '../ui/Button.jsx';

export default function Topbar({ onOpenMenu, isMenuOpen }) {
  const { user } = useAuth();
  const { data: business } = useBusinessProfile();
  const logout = useLogout();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-800 bg-slate-950/90 px-4 backdrop-blur md:px-8">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Open menu"
        aria-expanded={isMenuOpen}
        aria-controls="mobile-menu"
        className="-ml-2 rounded-md p-2 text-slate-300 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-emerald-400 md:hidden"
      >
        <Menu aria-hidden="true" className="size-5" />
      </button>

      <p className="min-w-0 flex-1 truncate font-medium text-slate-100">
        {businessDisplayName(business?.profile)}
      </p>

      {user && (
        <span className="hidden truncate text-sm text-slate-400 sm:block">{user.email}</span>
      )}
      <Button
        variant="ghost"
        onClick={() => logout.mutate()}
        isLoading={logout.isPending}
        className="px-3"
      >
        {!logout.isPending && <LogOut aria-hidden="true" className="size-4" />}
        Logout
      </Button>
    </header>
  );
}
