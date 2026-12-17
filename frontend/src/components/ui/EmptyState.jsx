export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <section className="rounded-2xl border border-dashed border-emerald-300 bg-white px-6 py-14 text-center">
      {Icon && (
        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
          <Icon className="h-7 w-7" />
        </span>
      )}
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {description && <p className="mx-auto mt-1 max-w-md text-slate-600">{description}</p>}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </section>
  );
}
