import { useAuth } from '../../hooks/useAuth.js';
import Avatar from '../ui/Avatar.jsx';

export default function UserAvatar() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <span title={user.email} className="shrink-0 rounded-full border">
      <Avatar
        name={user.name || user.email.split('@')[0]}
        size="lg"
        tint="bg-primary-soft text-on-primary-soft"
      />
      <span className="sr-only">Signed in as {user.email}</span>
    </span>
  );
}
