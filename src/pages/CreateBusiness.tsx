import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useStatus } from '@powersync/react';
import { supabase } from '../lib/supabase';

/** Onboarding runs server-side (RPC) so business + owner membership + location are created atomically. */
export function CreateBusiness() {
  const { t } = useTranslation();
  const status = useStatus();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await supabase.rpc('create_business', { p_name: name.trim() });
    // On success the new membership arrives through sync and ShopGate moves on.
    if (error) setError(error.message);
    setBusy(false);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">{t('onboarding.title')}</h1>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm">
          {t('onboarding.name')}
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-3 text-base"
          />
        </label>
        <button
          disabled={busy || !status.connected}
          className="rounded-lg bg-slate-900 px-4 py-3 font-medium text-white disabled:opacity-60"
        >
          {busy ? t('onboarding.creating') : t('onboarding.create')}
        </button>
        {!status.connected && <p className="text-sm text-amber-700">{t('onboarding.needsInternet')}</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
      </form>
    </main>
  );
}
