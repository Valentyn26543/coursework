import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { authApi } from '@/api/auth.api';
import { useAuthStore } from '@/store/auth.store';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';

interface FormValues {
  email: string;
  password: string;
}

export function LoginPage() {
  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>();
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: (data) => {
      login(data.user, data.accessToken);
      navigate('/chats', { replace: true });
    },
    onError: (err: unknown) => {
      setServerError(extractError(err) ?? 'Login failed');
    },
  });

  return (
    <div className="flex min-h-full items-center justify-center bg-neutral-950 p-6">
      <form
        onSubmit={handleSubmit((v) => mutation.mutate(v))}
        className="w-full max-w-sm rounded-2xl border border-neutral-800/80 bg-neutral-900/40 p-7 shadow-2xl"
      >
        <h1 className="mb-1 font-display text-[28px] font-semibold tracking-tight text-neutral-50">
          Welcome back
        </h1>
        <p className="mb-6 text-sm text-neutral-400">Sign in to continue chatting.</p>

        <div className="space-y-3">
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            error={errors.email?.message}
            {...register('email', { required: 'Email is required' })}
          />
          <PasswordInput
            label="Password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'Min 8 chars' } })}
          />
        </div>

        {serverError && <div className="mt-3 text-sm text-red-500">{serverError}</div>}

        <Button className="mt-5 w-full" type="submit" loading={mutation.isPending}>
          Sign in
        </Button>

        <p className="mt-4 text-center text-sm text-neutral-500">
          No account?{' '}
          <Link to="/register" className="text-brand-500 hover:underline">
            Create one
          </Link>
        </p>
      </form>
    </div>
  );
}

function extractError(err: unknown): string | null {
  if (err && typeof err === 'object' && 'response' in err) {
    const resp = (err as { response?: { data?: { message?: unknown } } }).response;
    const msg = resp?.data?.message;
    if (Array.isArray(msg)) return msg.join(', ');
    if (typeof msg === 'string') return msg;
  }
  return null;
}
