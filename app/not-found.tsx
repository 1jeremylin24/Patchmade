import { ButtonLink } from "@/components/button-link";
import { SimplePage } from "@/components/simple-page";

export default function NotFound() {
  return (
    <SimplePage title="Page not found">
      <p className="mt-4 text-lg text-muted">That address doesn&apos;t match any page. It may have been deleted or mistyped.</p>
      <div className="mt-8">
        <ButtonLink href="/">Go to the home page</ButtonLink>
      </div>
    </SimplePage>
  );
}
