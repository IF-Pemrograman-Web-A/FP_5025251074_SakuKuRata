import { useEffect, useId, useRef } from 'react';
import { XIcon } from './icons.jsx';

const SIZES = { sm: 'max-w-md', md: 'max-w-lg' };

/**
 * Modal memakai elemen <dialog> bawaan browser: fokus terkunci di dalam modal, latar tidak bisa diklik,
 * tombol Esc menutup, dan fokus kembali ke tombol pemicu saat ditutup.
 * Isi (children) hanya dirender saat open, jadi state form selalu bersih setiap modal dibuka.
 * Elemen dengan atribut data-autofocus mendapat fokus pertama saat modal terbuka.
 * dismissible={false} (mis. saat menyimpan) mematikan Esc, klik latar, dan tombol tutup.
 */
export default function Modal({
  open,
  onClose,
  title,
  description,
  describedBy,
  children,
  size = 'md',
  dismissible = true,
  role,
}) {
  const dialogRef = useRef(null);
  const pressStartedOnBackdrop = useRef(false);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (!open) {
      if (dialog.open) dialog.close();
      return undefined;
    }
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('[data-autofocus]')?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; // cegah halaman di belakang ikut bergulir
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      role={role}
      aria-labelledby={titleId}
      aria-describedby={describedBy ?? (description ? descId : undefined)}
      onCancel={(event) => {
        event.preventDefault(); // state dikontrol oleh parent
        if (dismissible) onClose?.();
      }}
      onMouseDown={(event) => {
        pressStartedOnBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        // Tutup hanya jika tekan DAN lepas di latar (bukan saat menyeleksi teks lalu lepas di luar)
        if (dismissible && pressStartedOnBackdrop.current && event.target === event.currentTarget) onClose?.();
      }}
      className={`m-auto w-[calc(100%-2rem)] ${SIZES[size]} overflow-hidden rounded-3xl border border-emerald-100 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/50`}
    >
      {open && (
        <div className="flex max-h-[90dvh] flex-col">
          <div className="flex items-start justify-between gap-4 border-b border-emerald-100 px-5 py-4 sm:px-6">
            <div>
              <h2 id={titleId} className="text-lg font-bold text-slate-900">
                {title}
              </h2>
              {description && (
                <p id={descId} className="mt-0.5 text-sm text-slate-600">
                  {description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={!dismissible}
              aria-label="Tutup"
              className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
            >
              <XIcon />
            </button>
          </div>
          <div className="overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        </div>
      )}
    </dialog>
  );
}
