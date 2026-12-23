import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePowerSync, useStatus } from '@powersync/react';

/** Shows whether this device is online and whether local changes are still waiting to upload. */
export function SyncBadge() {
  const { t } = useTranslation();
  const db = usePowerSync();
  const status = useStatus();
  const [pending, setPending] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const refresh = () =>
      void db.getUploadQueueStats().then((s) => {
        if (!cancelled) setPending(s.count);
      });
    refresh();
    // The upload queue is an internal table; a cheap poll is more reliable than change events.
    const timer = setInterval(refresh, 2000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [db, status]);

  const label = !status.connected
    ? t('sync.offline')
    : status.dataFlowStatus.uploading
      ? t('sync.uploading')
      : t('sync.online');
  const color = !status.connected ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800';

  return (
    <span
      data-testid="sync-badge"
      title={pending ? t('sync.pending', { count: pending }) : undefined}
      className={`rounded-full px-2 py-1 text-xs font-medium ${color}`}
    >
      {label}
      {pending > 0 && ` · ${pending}`}
    </span>
  );
}
