import type { Metadata } from "next";
import { ButtonLink } from "@/components/button-link";
import { SimplePage } from "@/components/simple-page";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <SimplePage>
      <h1 className="font-display text-5xl leading-[1.05] font-bold tracking-tight sm:text-7xl">
        This page is a <span className="marked-big">mistake</span>
      </h1>
      <p className="mt-5 text-lg leading-relaxed text-muted">
        That address doesn&apos;t match anything here. It may have been mistyped, or the page may have been deleted.
      </p>
      <div className="mt-8">
        <ButtonLink href="/">Go to the home page</ButtonLink>
      </div>
    </SimplePage>
  );
}
