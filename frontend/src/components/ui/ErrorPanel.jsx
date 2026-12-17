import Alert from './Alert.jsx';
import Button from './Button.jsx';

/** Tampilan gagal memuat data + tombol coba lagi. */
export default function ErrorPanel({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-red-200 bg-white p-6">
      <Alert variant="error">{message || 'Gagal memuat data.'}</Alert>
      {onRetry && (
        <Button variant="secondary" className="mt-4" onClick={onRetry}>
          Coba lagi
        </Button>
      )}
    </div>
  );
}
