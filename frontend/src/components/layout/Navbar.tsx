import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Settings, MessageSquare } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { authApi } from '@/api/auth.api';
import { disconnectSocket } from '@/lib/socket';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';

export function Navbar() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const onLogout = async () => {
    try {
      await authApi.logout();
    } catch {
      /* ignore */
    }
    disconnectSocket();
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-neutral-800/60 bg-neutral-950/80 px-4 backdrop-blur">
      <Link to="/chats" className="flex items-center gap-2">
        <MessageSquare className="h-5 w-5 text-brand-500" />
        <span className="font-display text-base font-semibold tracking-tight text-neutral-50">
          Polyglot Chat
        </span>
      </Link>
      {user && (
        <div className="flex items-center gap-2">
          <Link to="/settings">
            <Button variant="ghost" size="icon" aria-label="Settings">
              <Settings className="h-4 w-4" />
            </Button>
          </Link>
          <Button variant="ghost" size="icon" aria-label="Logout" onClick={onLogout}>
            <LogOut className="h-4 w-4" />
          </Button>
          <Avatar
            name={user.username}
            src={user.avatarUrl}
            size="sm"
            languageCode={user.primaryLanguage}
          />
        </div>
      )}
    </header>
  );
}
