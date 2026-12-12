import { SimplePage } from "@/components/simple-page";

// Shown while the server waits for Supabase to answer.
export default function StatusLoading() {
  return (
    <SimplePage title="System status">
      <p role="status" className="mt-8 border-y border-line py-6 text-lg text-muted">
        Checking the database...
      </p>
    </SimplePage>
  );
}
