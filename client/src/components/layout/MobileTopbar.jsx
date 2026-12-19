import { LogOut } from 'lucide-react';
import { useLogout } from '../../hooks/useAuth.js';
import { businessDisplayName, useBusinessProfile } from '../../hooks/useBusinessProfile.js';
import IconButton from '../ui/IconButton.jsx';
import ThemeToggle from '../ui/ThemeToggle.jsx';
import Logo, { APP_NAME } from './Logo.jsx';
import UserAvatar from './UserAvatar.jsx';

export default function MobileTopbar() {
  const { data: business } = useBusinessProfile();
  const logout = useLogout();

  return (
    <header className="flex items-center gap-2 px-4 pt-4 lg:hidden">
      <Logo />
      <div className="min-w-0 flex-1">
        <p className="text-title-md leading-5 font-bold">{APP_NAME}</p>
        <p className="truncate text-xs text-muted">{businessDisplayName(business?.profile)}</p>
      </div>
      <ThemeToggle />
      <IconButton
        bordered
        icon={LogOut}
        label="Logout"
        onClick={() => logout.mutate()}
        disabled={logout.isPending}
      />
      <UserAvatar />
    </header>
  );
}
