import { useId } from 'react';

/** Pilihan (select) berlabel dengan pola error yang sama seperti TextField. */
export default function SelectField({ label, error, hint, required = false, className = '', id, children, ...rest }) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const errorId = `${selectId}-error`;
  const hintId = `${selectId}-hint`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={className}>
      <label htmlFor={selectId} className="block text-sm font-semibold text-slate-800">
        {label}
      </label>
      <select
        id={selectId}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={describedBy}
        aria-required={required || undefined}
        className={`mt-1.5 block min-h-11 w-full rounded-xl border bg-white px-3 py-2.5 text-base text-slate-900 shadow-sm disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-600 ${
          error ? 'border-red-600 bg-red-50/40' : 'border-slate-300 hover:border-slate-400'
        }`}
        {...rest}
      >
        {children}
      </select>
      {hint && (
        <p id={hintId} className="mt-1.5 text-sm text-slate-600">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-red-700">
          <span aria-hidden="true">⚠</span>
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
