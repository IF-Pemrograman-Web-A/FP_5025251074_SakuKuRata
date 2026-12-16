import { usePageTitle } from '../hooks/usePageTitle.js';
import EmptyState from '../components/ui/EmptyState.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import { WalletIcon } from '../components/ui/icons.jsx';

export default function WalletsPage() {
  usePageTitle('Dompet');
  return (
    <>
      <PageHeader title="Dompet" description="Kelola dompet tunai, bank, dan e-wallet Anda." />
      <EmptyState
        icon={WalletIcon}
        title="Daftar dompet akan tampil di sini"
        description="Fitur tambah, ubah, dan hapus dompet menyusul."
      />
    </>
  );
}
