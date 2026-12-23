import type { AbstractPowerSyncDatabase, PowerSyncBackendConnector } from '@powersync/web';
import { supabase } from '../lib/supabase';
import { isFatalUploadError, toSupabaseOp } from './upload';

export const powerSyncUrl: string = import.meta.env.VITE_POWERSYNC_URL ?? '';

export class SupabaseConnector implements PowerSyncBackendConnector {
  async fetchCredentials() {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session) return null;
    return { endpoint: powerSyncUrl, token: data.session.access_token };
  }

  async uploadData(database: AbstractPowerSyncDatabase): Promise<void> {
    const tx = await database.getNextCrudTransaction();
    if (!tx) return;

    try {
      for (const entry of tx.crud) {
        const op = toSupabaseOp(entry);
        const table = supabase.from(op.table);
        const { error } =
          op.kind === 'upsert'
            ? await table.upsert(op.data)
            : op.kind === 'update'
              ? await table.update(op.data).eq('id', op.id)
              : await table.delete().eq('id', op.id);
        if (error) throw error;
      }
      await tx.complete();
    } catch (err) {
      if (isFatalUploadError(err)) {
        // The server will never accept this change; drop it so the queue isn't blocked.
        // TODO(#4): surface rejected writes to the owner instead of only logging — bills must never vanish silently.
        console.error('Upload rejected by server, discarding transaction', err, tx.crud);
        await tx.complete();
      } else {
        throw err; // network/transient: PowerSync retries later
      }
    }
  }
}
