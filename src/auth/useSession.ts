import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { db } from '../sync/db';
import { powerSyncUrl, SupabaseConnector } from '../sync/connector';

/** Tracks the Supabase session and connects/disconnects PowerSync with it. */
export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'SIGNED_OUT') void db.disconnectAndClear();
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  useEffect(() => {
    if (userId && powerSyncUrl) void db.connect(new SupabaseConnector());
  }, [userId]);

  return { session, loading };
}
