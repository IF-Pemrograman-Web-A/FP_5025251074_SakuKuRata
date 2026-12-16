import { usePageTitle } from '../hooks/usePageTitle.js';
import EmptyState from '../components/ui/EmptyState.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import { TagIcon } from '../components/ui/icons.jsx';

export default function CategoriesPage() {
  usePageTitle('Kategori');
  return (
    <>
      <PageHeader title="Kategori" description="Kelompokkan pemasukan dan pengeluaran Anda." />
      <EmptyState
        icon={TagIcon}
        title="Daftar kategori akan tampil di sini"
        description="Fitur tambah, ubah, dan hapus kategori menyusul."
      />
    </>
  );
}
