import { unsubscribe } from "@/lib/unsubscribe";

// The "one-click" standard (RFC 8058): Gmail and others send this POST when someone presses their own
// Unsubscribe button. It must work with no login, no cookies and no redirect.
export async function POST(_request: Request, { params }: { params: Promise<{ token: string }> }): Promise<Response> {
  const result = await unsubscribe((await params).token);
  if (result === "failed") return new Response("Please try again", { status: 503 });
  return result === "done" ? new Response("Unsubscribed") : new Response("Unknown link", { status: 404 });
}
