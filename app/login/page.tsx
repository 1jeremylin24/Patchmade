import type { Metadata } from "next";
import Link from "next/link";
import { SignIn } from "@/app/demo/forms";
import { SimplePage } from "@/components/simple-page";
import { DEMO_OPEN } from "@/lib/site";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function LoginPage() {
  return (
    <SimplePage title="Sign in">
      <p className="mt-4 mb-8 text-lg text-muted">
        For presenters only for now.
        {DEMO_OPEN && (
          <>
            {" "}
            Everyone else can use{" "}
            <Link href="/demo" className="text-accent-ink underline">
              the demo
            </Link>
            .
          </>
        )}
      </p>
      <SignIn />
      <p className="mt-6 text-muted">
        By signing in you agree to the{" "}
        <Link href="/terms" className="text-accent-ink underline">
          Terms
        </Link>
        .
      </p>
    </SimplePage>
  );
}
