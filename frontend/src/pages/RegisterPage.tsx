import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { authApi } from '@/api/auth.api';
import { useAuthStore } from '@/store/auth.store';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { LANGUAGES } from '@/lib/languages';

interface FormValues {
  email: string;
  username: string;
  password: string;
  primaryLanguage: string;
}

export function RegisterPage() {
  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    defaultValues: { primaryLanguage: 'en' },
  });
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: authApi.register,
    onSuccess: (data) => {
      login(data.user, data.accessToken);
      navigate('/chats', { replace: true });
    },
    onError: (err: unknown) => setServerError(extractError(err) ?? 'Registration failed'),
  });

  return (
    <div className="flex min-h-full items-center justify-center bg-neutral-950 p-6">
      <form
        onSubmit={handleSubmit((v) => mutation.mutate(v))}
        className="w-full max-w-sm rounded-2xl border border-neutral-800/80 bg-neutral-900/40 p-7 shadow-2xl"
      >
        <h1 className="mb-1 font-display text-[28px] font-semibold tracking-tight text-neutral-50">
          Create account
        </h1>
        <p className="mb-6 text-sm text-neutral-400">Join the conversation in your language.</p>

        <div className="space-y-3">
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            error={errors.email?.message}
            {...register('email', { required: 'Email is required' })}
          />
          <Input
            label="Username"
            autoComplete="username"
            error={errors.username?.message}
            {...register('username', {
              required: 'Username is required',
              minLength: { value: 3, message: 'Min 3 chars' },
              pattern: { value: /^[a-zA-Z0-9_]+$/, message: 'Letters, digits, underscores only' },
            })}
          />
          <PasswordInput
            label="Password"
            autoComplete="new-password"
            error={errors.password?.message}
            {...register('password', {
              required: 'Password is required',
              minLength: { value: 8, message: 'Min 8 chars' },
              pattern: { value: /^(?=.*[A-Za-z])(?=.*\d).+$/, message: 'Need at least 1 letter and 1 digit' },
            })}
          />
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-neutral-400" htmlFor="primaryLanguage">
              Primary language
            </label>
            <select
              id="primaryLanguage"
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
        </div>

        {serverError && <div className="mt-3 text-sm text-red-500">{serverError}</div>}

        <Button className="mt-5 w-full" type="submit" loading={mutation.isPending}>
          Create account
        </Button>

        <p className="mt-4 text-center text-sm text-neutral-500">
          Already have an account?{' '}
          <Link to="/login" className="text-brand-500 hover:underline">
            Sign in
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
