import { formatDateLong, todayISO } from '../lib/format.js';
import { useAuth } from '../hooks/useAuth.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import EmptyState from '../components/ui/EmptyState.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import { DashboardIcon } from '../components/ui/icons.jsx';

export default function DashboardPage() {
  usePageTitle('Dasbor');
  const { user } = useAuth();

  return (
    <>
      <PageHeader title="Dasbor" description={`Halo, ${user?.name}. Hari ini ${formatDateLong(todayISO())}.`} />
      <EmptyState
        icon={DashboardIcon}
        title="Ringkasan keuangan akan tampil di sini"
        description="Total saldo, pemasukan, pengeluaran, dan grafik akan hadir pada tahap berikutnya."
      />
    </>
  );
}
