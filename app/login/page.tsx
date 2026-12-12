import type { Metadata } from "next";
import Link from "next/link";
import { SignIn } from "@/app/demo/forms";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function LoginPage() {
  return (
    <main id="main" className="mx-auto max-w-sm px-4 py-16 sm:py-24">
      <Link href="/" className="font-mono text-sm font-semibold">
        patchmade
      </Link>
      <h1 className="mt-8 text-3xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-2 mb-6 text-muted">
        For presenters only for now. Everyone else can{" "}
        <Link href="/demo" className="text-accent-ink underline">
          try the demo
        </Link>
        .
      </p>
      <SignIn />
    </main>
  );
}
