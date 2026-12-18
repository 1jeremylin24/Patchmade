const MOST = 100;

/** One dot per person: filled gets the email, dashed is skipped. Above 100 people each dot stands for several. */
export function AudienceDots({ getting, skipped }: { getting: number; skipped: number }) {
  const total = getting + skipped;
  const scale = Math.max(1, total / MOST);
  // Always show at least one dashed dot when anyone is skipped, however small their share.
  const dashed = skipped > 0 ? Math.max(1, Math.round(skipped / scale)) : 0;
  const filled = Math.min(MOST, Math.round(total / scale)) - dashed;
  const many = filled + dashed > 40;
  return (
    <div>
      <div aria-hidden="true" className={`flex flex-wrap ${many ? "gap-1" : "gap-1.5"}`}>
        {Array.from({ length: filled + dashed }, (_, i) => (
          <span
            key={i}
            style={{ "--wait": `${Math.min(i * 14, 260)}ms` }}
            className={`swap-in rounded-full ${many ? "size-3" : "size-5"} ${i < filled ? "bg-accent" : "border-2 border-dashed border-ink/50"}`}
          />
        ))}
      </div>
      {scale >= 1.5 && <p className="mt-2 text-sm text-muted">Each dot is about {Math.round(scale)} people.</p>}
    </div>
  );
}
