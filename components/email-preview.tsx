/** A finished email in a frame that can't run scripts, submit forms or open links. */
export function EmailPreview({ html, title, className = "" }: { html: string; title: string; className?: string }) {
  return (
    <div tabIndex={0} role="region" aria-label={title} className={`overflow-x-auto rounded-xl border border-line bg-wash ${className}`}>
      <iframe title={title} sandbox="" srcDoc={html} className="mx-auto block h-[32rem] w-full max-w-[40rem]" />
    </div>
  );
}
