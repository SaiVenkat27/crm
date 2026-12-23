import { useTranslation } from 'react-i18next';
import { useQuery, useStatus } from '@powersync/react';
import { useSession } from './auth/useSession';
import { powerSyncUrl } from './sync/connector';
import { Login } from './pages/Login';
import { CreateBusiness } from './pages/CreateBusiness';
import { Home } from './pages/Home';

export function App() {
  const { t } = useTranslation();
  const { session, loading } = useSession();

  if (loading) return <Centered>{t('app.loading')}</Centered>;
  if (!session) return <Login />;
  if (!powerSyncUrl) return <Centered>{t('setup.syncMissing')}</Centered>;
  return <ShopGate userId={session.user.id} />;
}

/** Routes a signed-in user to onboarding or their shop, based on locally synced membership. */
function ShopGate({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const status = useStatus();
  const { data: memberships } = useQuery<{ business_id: string; role: string }>(
    'SELECT business_id, role FROM business_members WHERE user_id = ?',
    [userId],
  );

  const membership = memberships[0];
  if (membership) return <Home businessId={membership.business_id} userId={userId} />;
  if (!status.hasSynced) {
    const error = status.dataFlowStatus.downloadError;
    return (
      <Centered>
        <div className="flex flex-col gap-3">
          <p>{t('onboarding.firstSync')}</p>
          {error && (
            <p role="alert" className="text-sm break-words text-red-600">
              {t('onboarding.syncError', { message: error.message })}
            </p>
          )}
        </div>
      </Centered>
    );
  }
  return <CreateBusiness />;
}

export function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-screen items-center justify-center p-6 text-center text-slate-600">{children}</div>;
}
