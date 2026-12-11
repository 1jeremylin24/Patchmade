// Shown while a dashboard page loads. Grey bars stand in for the header and content.
export default function DashboardLoading() {
  return (
    <div role="status" aria-label="Loading" className="animate-pulse">
      <div className="h-7 w-40 rounded bg-line" />
      <div className="mt-3 h-4 w-64 rounded bg-line" />
      <div className="mt-8 h-56 rounded-md bg-line/60" />
    </div>
  );
}
