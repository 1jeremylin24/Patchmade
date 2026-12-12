// Shown while a dashboard page loads. Grey bars stand in for the title and the rows.
export default function DashboardLoading() {
  return (
    <div role="status" aria-label="Loading" className="animate-pulse">
      <div className="h-10 w-52 rounded-md bg-line" />
      <div className="mt-3 h-5 w-72 max-w-full rounded-md bg-wash" />
      <div className="mt-10 space-y-3">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="h-16 rounded-md bg-wash" />
        ))}
      </div>
    </div>
  );
}
