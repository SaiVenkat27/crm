import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePowerSync, useQuery } from '@powersync/react';
import { supabase } from '../lib/supabase';
import type { Business, Product } from '../sync/schema';
import { SyncBadge } from '../components/SyncBadge';

export function Home({ businessId, userId }: { businessId: string; userId: string }) {
  const { t } = useTranslation();
  const db = usePowerSync();
  const [name, setName] = useState('');

  const { data: businesses } = useQuery<Business>('SELECT * FROM businesses WHERE id = ?', [businessId]);
  const { data: products } = useQuery<Product & { id: string }>(
    'SELECT * FROM products WHERE business_id = ? ORDER BY created_at DESC',
    [businessId],
  );

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    // Written to local SQLite immediately (works offline); PowerSync uploads it when online.
    await db.execute(
      'INSERT INTO products (id, business_id, name, created_by, created_at) VALUES (uuid(), ?, ?, ?, ?)',
      [businessId, trimmed, userId, new Date().toISOString()],
    );
    setName('');
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col gap-4 p-4">
      <header className="flex items-center justify-between gap-2">
        <h1 className="truncate text-xl font-semibold">{businesses[0]?.name ?? t('app.name')}</h1>
        <div className="flex items-center gap-3">
          <SyncBadge />
          <button onClick={() => void supabase.auth.signOut()} className="text-sm text-slate-500 underline">
            {t('home.signOut')}
          </button>
        </div>
      </header>

      <form onSubmit={addItem} className="flex gap-2">
        <input
          aria-label={t('home.itemName')}
          placeholder={t('home.itemName')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-3 text-base"
        />
        <button className="rounded-lg bg-slate-900 px-4 py-3 font-medium text-white">{t('home.addItem')}</button>
      </form>

      <section>
        <h2 className="mb-2 text-sm font-medium text-slate-500">{t('home.items')}</h2>
        {products.length === 0 ? (
          <p className="text-slate-500">{t('home.empty')}</p>
        ) : (
          <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200">
            {products.map((p) => (
              <li key={p.id} className="px-3 py-3">
                {p.name}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
