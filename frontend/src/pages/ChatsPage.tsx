import { MessageSquare } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';

export function ChatsPage() {
  return (
    <AppShell>
      <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
        <MessageSquare className="h-12 w-12 text-neutral-700" />
        <div className="space-y-1">
          <div className="font-display text-[22px] font-medium text-neutral-100">
            Pick a chat
          </div>
          <div className="text-sm text-neutral-500">
            Or start a new one from the sidebar.
          </div>
        </div>
      </div>
    </AppShell>
  );
}
