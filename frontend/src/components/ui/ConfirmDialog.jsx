import { useId } from 'react';
import Alert from './Alert.jsx';
import Button from './Button.jsx';
import Modal from './Modal.jsx';

/**
 * Pengganti window.confirm(). Fokus awal ada di tombol Batal (aman untuk aksi berbahaya).
 * `error` menampilkan pesan gagal di dalam dialog (mis. data masih dipakai) tanpa menutupnya.
 */
export default function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel = 'Ya, lanjutkan',
  loadingText = 'Memproses...',
  cancelLabel = 'Batal',
  variant = 'danger',
  loading = false,
  error = '',
  onConfirm,
  onCancel,
}) {
  const messageId = useId();

  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      role="alertdialog"
      describedBy={messageId}
      size="sm"
      dismissible={!loading}
    >
      <div id={messageId} className="text-slate-700">
        {children}
      </div>
      {error && (
        <Alert variant="error" className="mt-4">
          {error}
        </Alert>
      )}
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" data-autofocus onClick={onCancel} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button variant={variant} onClick={onConfirm} loading={loading} loadingText={loadingText}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
