import { ReactNode } from 'react';
import { Navbar } from './Navbar';
import { ChatList } from '@/components/chat/ChatList';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full flex-col bg-neutral-950">
      <Navbar />
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-80 shrink-0 border-r border-neutral-800/60 bg-neutral-950 md:block">
          <ChatList />
        </aside>
        <main className="flex min-w-0 flex-1 flex-col">{children}</main>
      </div>
    </div>
  );
}
