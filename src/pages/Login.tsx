import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';

export function Login() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) {
      setError(error.message);
      setState('idle');
    } else {
      setState('sent');
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-semibold">{t('app.name')}</h1>
      {state === 'sent' ? (
        <p className="rounded-lg bg-emerald-50 p-4 text-emerald-800">{t('login.sent', { email })}</p>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3">
          <h2 className="text-lg font-medium">{t('login.title')}</h2>
          <label className="flex flex-col gap-1 text-sm">
            {t('login.email')}
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-3 text-base"
            />
          </label>
          <button
            disabled={state === 'sending'}
            className="rounded-lg bg-slate-900 px-4 py-3 font-medium text-white disabled:opacity-60"
          >
            {state === 'sending' ? t('login.sending') : t('login.send')}
          </button>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </form>
      )}
    </main>
  );
}
