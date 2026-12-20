import { useEffect, useId, useRef, useState } from 'react';
import { formatBytes, RECEIPT_ACCEPT, validateReceiptFile } from '../../lib/receipt.js';
import Button from '../ui/Button.jsx';
import { TrashIcon } from '../ui/icons.jsx';
import { PhotoIcon } from '../ui/moreIcons.jsx';

/**
 * Input foto struk (opsional) dengan pratinjau.
 * - memilih file: dicek jenis dan ukuran (maks 2 MB) di sini; pratinjau + tombol "Hapus pilihan"
 * - existing = { src, alt } bila transaksi sudah punya struk: thumbnail + tombol Lihat dan Hapus struk
 * Semua gambar punya teks alt yang menjelaskan isinya.
 */
export default function ReceiptField({
  file,
  onFileChange,
  error,
  disabled = false,
  disabledReason,
  existing = null,
  onViewExisting,
  onDeleteExisting,
}) {
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const inputRef = useRef(null);
  const [localError, setLocalError] = useState('');
  const [previewUrl, setPreviewUrl] = useState(null);
  const [brokenExisting, setBrokenExisting] = useState(false);
  const shownError = localError || error;

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function handlePick(event) {
    const picked = event.target.files?.[0];
    if (!picked) return;
    const problem = validateReceiptFile(picked);
    if (problem) {
      setLocalError(problem);
      event.target.value = '';
      onFileChange(null);
      return;
    }
    setLocalError('');
    onFileChange(picked);
  }

  function clearSelection() {
    if (inputRef.current) inputRef.current.value = '';
    setLocalError('');
    onFileChange(null);
    inputRef.current?.focus();
  }

  return (
    <div>
      <label htmlFor={inputId} className="block text-sm font-semibold text-slate-800">
        Foto struk (opsional)
      </label>
      <p id={hintId} className="mt-0.5 text-sm text-slate-600">
        {disabled && disabledReason ? disabledReason : 'JPG, PNG, atau WebP, maksimal 2 MB.'}
      </p>

      {existing && !file && (
        <div className="mt-2 flex flex-col gap-3 rounded-xl border border-emerald-100 bg-emerald-50/50 p-3 sm:flex-row sm:items-center">
          {brokenExisting ? (
            <p className="flex-1 text-sm text-slate-700">Foto struk tersimpan, tetapi tidak dapat dimuat sekarang (mungkin Anda sedang offline).</p>
          ) : (
            <img
              src={existing.src}
              alt={existing.alt}
              onError={() => setBrokenExisting(true)}
              className="h-20 w-20 shrink-0 rounded-lg border border-emerald-100 bg-white object-cover"
            />
          )}
          <div className="flex flex-wrap gap-2 sm:flex-col sm:flex-nowrap">
            <Button variant="secondary" size="sm" icon={<PhotoIcon className="h-4 w-4" />} onClick={onViewExisting} disabled={disabled || brokenExisting}>
              Lihat
            </Button>
            <Button variant="dangerOutline" size="sm" icon={<TrashIcon className="h-4 w-4" />} onClick={onDeleteExisting} disabled={disabled}>
              Hapus struk
            </Button>
          </div>
        </div>
      )}
      {existing && file && (
        <p className="mt-2 text-sm text-slate-700">Foto baru ini akan menggantikan struk yang tersimpan saat Anda menyimpan.</p>
      )}

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={RECEIPT_ACCEPT}
        disabled={disabled}
        aria-invalid={shownError ? 'true' : 'false'}
        aria-describedby={[hintId, shownError && errorId].filter(Boolean).join(' ')}
        onChange={handlePick}
        className="mt-2 block w-full text-sm text-slate-700 file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-xl file:border-0 file:bg-emerald-700 file:px-4 file:font-semibold file:text-white hover:file:bg-emerald-800 disabled:opacity-60 disabled:file:cursor-not-allowed"
      />

      {file && previewUrl && (
        <div className="mt-3 flex flex-col gap-3 rounded-xl border border-emerald-100 bg-white p-3 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={previewUrl}
              alt={`Pratinjau foto struk yang akan diunggah: ${file.name}`}
              className="h-20 w-20 shrink-0 rounded-lg border border-emerald-100 object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="break-all text-sm font-medium text-slate-900">{file.name}</p>
              <p className="text-sm text-slate-600">{formatBytes(file.size)}</p>
            </div>
          </div>
          <Button variant="dangerOutline" size="sm" icon={<TrashIcon className="h-4 w-4" />} className="self-start sm:ml-auto sm:self-auto" onClick={clearSelection}>
            Hapus pilihan
          </Button>
        </div>
      )}

      {shownError && (
        <p id={errorId} className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-red-700">
          <span aria-hidden="true">⚠</span>
          <span>{shownError}</span>
        </p>
      )}
    </div>
  );
}
