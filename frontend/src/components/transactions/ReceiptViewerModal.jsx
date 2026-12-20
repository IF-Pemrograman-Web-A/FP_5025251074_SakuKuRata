import { useState } from 'react';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import Modal from '../ui/Modal.jsx';

function Viewer({ src, alt, onClose }) {
  const [broken, setBroken] = useState(false);
  return (
    <div>
      {broken ? (
        <Alert variant="error">Foto struk tidak dapat dimuat. Periksa koneksi internet Anda lalu coba lagi.</Alert>
      ) : (
        <img
          src={src}
          alt={alt}
          onError={() => setBroken(true)}
          className="mx-auto max-h-[65dvh] w-auto max-w-full rounded-xl border border-emerald-100 object-contain"
        />
      )}
      <div className="mt-4 flex justify-end">
        <Button variant="secondary" data-autofocus onClick={onClose}>
          Tutup
        </Button>
      </div>
    </div>
  );
}

/** Melihat foto struk ukuran penuh di dalam modal. */
export default function ReceiptViewerModal({ open, src, alt, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title="Foto struk" size="md">
      <Viewer src={src} alt={alt} onClose={onClose} />
    </Modal>
  );
}
