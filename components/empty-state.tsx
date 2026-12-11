// Shown when a list has nothing in it yet.
export function EmptyState({
  title,
  description,
  actionLabel,
}: {
  title: string;
  description: string;
  actionLabel: string;
}) {
  return (
    <div className="rounded-md border border-dashed border-line bg-surface px-6 py-14 text-center">
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted">{description}</p>
      {/* Placeholder: disabled until the feature exists. */}
      <button
        type="button"
        disabled
        className="mt-6 min-h-11 cursor-not-allowed rounded-md border border-line px-4 text-sm text-muted"
      >
        {actionLabel} <span className="font-mono text-xs">(coming soon)</span>
      </button>
    </div>
  );
}
