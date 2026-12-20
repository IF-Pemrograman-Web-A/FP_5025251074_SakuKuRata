import { useId, useState } from 'react';
import { EyeIcon, EyeOffIcon } from './icons.jsx';

/**
 * Input berlabel. Pesan error tampil tepat di bawah input dan terhubung lewat
 * aria-describedby + aria-invalid, sehingga ikut dibacakan pembaca layar.
 * `prefix` menampilkan teks tetap di dalam kiri input (mis. "Rp").
 */
export default function TextField({
  label,
  error,
  hint,
  prefix,
  type = 'text',
  required = false,
  className = '',
  id,
  ...rest
}) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={className}>
      <label htmlFor={inputId} className="block text-sm font-semibold text-slate-800">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="mt-0.5 text-sm text-slate-600">
          {hint}
        </p>
      )}
      <div className="relative mt-1.5">
        {prefix && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-slate-600">
            {prefix}
          </span>
        )}
        <input
          id={inputId}
          type={isPassword && visible ? 'text' : type}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy}
          aria-required={required || undefined}
          className={`block min-h-11 w-full rounded-xl border bg-white px-3.5 py-2.5 text-base text-slate-900 shadow-sm placeholder:text-slate-500 ${
            isPassword ? 'pr-12' : ''
          } ${prefix ? 'pl-11' : ''} ${error ? 'border-red-600 bg-red-50/40' : 'border-slate-400 hover:border-slate-600'}`}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Sembunyikan password' : 'Tampilkan password'}
            aria-pressed={visible}
            className="absolute inset-y-0 right-1 my-auto flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            {visible ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        )}
      </div>
      {error && (
        <p id={errorId} className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-red-700">
          <span aria-hidden="true">⚠</span>
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
