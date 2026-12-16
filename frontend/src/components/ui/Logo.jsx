export default function Logo({ className = 'h-9 w-9' }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="16" fill="#047857" />
      <path
        d="M16 24a6 6 0 0 1 6-6h22a4 4 0 0 1 4 4v2H22a2 2 0 0 0 0 4h24a4 4 0 0 1 4 4v14a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6V24Z"
        fill="#ecfdf5"
      />
      <circle cx="42" cy="38" r="3.5" fill="#047857" />
    </svg>
  );
}
