import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AppShell } from '@/components/layout/AppShell';
import { useAuthStore } from '@/store/auth.store';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { LANGUAGES } from '@/lib/languages';
import { usersApi } from '@/api/users.api';

interface FormValues {
  username: string;
  primaryLanguage: string;
  avatarUrl?: string;
}

export function SettingsPage() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const qc = useQueryClient();

  const { register, handleSubmit } = useForm<FormValues>({
    defaultValues: {
      username: user?.username ?? '',
      primaryLanguage: user?.primaryLanguage ?? 'en',
      avatarUrl: user?.avatarUrl ?? '',
    },
  });

  const mutation = useMutation({
    mutationFn: usersApi.update,
    onSuccess: (updated) => {
      setUser(updated);
      qc.invalidateQueries({ queryKey: ['chats'] });
    },
  });

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-xl p-6">
        <h1 className="mb-1 font-display text-[28px] font-semibold tracking-tight text-neutral-50">
          Settings
        </h1>
        <p className="mb-6 text-sm text-neutral-400">Update your profile.</p>

        <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="space-y-4">
          <Input label="Username" {...register('username')} />
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-neutral-400">Primary language</label>
            <select
              className="h-10 rounded-lg border border-neutral-800 bg-neutral-900 px-3 text-sm focus:border-brand-500 focus:outline-none"
              {...register('primaryLanguage')}
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
          <Input label="Avatar URL" placeholder="https://…" {...register('avatarUrl')} />
          <Button type="submit" loading={mutation.isPending}>
            Save changes
          </Button>
          {mutation.isSuccess && (
            <p className="text-sm text-emerald-500">Saved.</p>
          )}
        </form>
      </div>
    </AppShell>
  );
}
