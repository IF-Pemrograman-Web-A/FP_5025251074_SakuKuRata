import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertIcon, CheckCircleIcon, InfoIcon, XIcon } from '../components/ui/icons.jsx';
import { ToastContext } from './ToastContext.js';

const STYLES = {
  success: { box: 'border-emerald-300 bg-emerald-50 text-emerald-950', Icon: CheckCircleIcon, ms: 5000 },
  info: { box: 'border-sky-300 bg-sky-50 text-sky-950', Icon: InfoIcon, ms: 5000 },
  error: { box: 'border-red-300 bg-red-50 text-red-950', Icon: AlertIcon, ms: 9000 },
};

function ToastItem({ toast, onDismiss }) {
  const { box, Icon, ms } = STYLES[toast.variant];

  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), ms);
    return () => clearTimeout(timer);
  }, [toast.id, ms, onDismiss]);

  return (
    <div className={`pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl border px-4 py-3 shadow-lg ${box}`}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" />
      <p className="flex-1 text-sm font-medium">{toast.message}</p>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Tutup notifikasi"
        className="-mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg hover:bg-black/10"
      >
        <XIcon className="h-4 w-4" />
      </button>
    </div>
  );
}

/**
 * Notifikasi (toast) yang bisa dipakai di halaman mana pun lewat useToast().
 * Sukses/info dibacakan sopan (aria-live polite), error langsung dibacakan (aria-live assertive).
 */
export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const show = useCallback((variant, message) => {
    const id = ++nextId.current;
    setToasts((list) => [...list.slice(-3), { id, variant, message }]); // maksimal 4 sekaligus
    return id;
  }, []);

  const api = useMemo(
    () => ({
      success: (message) => show('success', message),
      error: (message) => show('error', message),
      info: (message) => show('info', message),
      dismiss,
    }),
    [show, dismiss],
  );

  const polite = toasts.filter((t) => t.variant !== 'error');
  const alerts = toasts.filter((t) => t.variant === 'error');

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-20 z-[60] flex flex-col items-center gap-2 px-4">
        <div aria-live="polite" className="flex w-full flex-col items-center gap-2">
          {polite.map((t) => (
            <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
          ))}
        </div>
        <div aria-live="assertive" className="flex w-full flex-col items-center gap-2">
          {alerts.map((t) => (
            <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
          ))}
        </div>
      </div>
    </ToastContext.Provider>
  );
}
