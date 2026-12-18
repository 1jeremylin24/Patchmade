export function PageHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-8">
      <h1 className="font-display text-[min(2.25rem,12.5vw)] leading-tight font-bold tracking-tight">{title}</h1>
      <p className="mt-1 text-muted">{description}</p>
    </div>
  );
}
