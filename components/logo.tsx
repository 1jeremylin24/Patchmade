import { useId } from "react";

// A P with a check cut out of it. The check is a real hole, so the mark works on any background
// and takes its color from the text around it. app/icon.svg is the same drawing.
export function LogoMark({ className = "size-8" }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <mask id={id}>
        <path fill="#fff" d="M4 2h18a7 7 0 0 1 7 7v6a7 7 0 0 1-7 7h-8v8H4z" />
        <path d="m10.4 11.9 4.3 4.3 8-8.6" fill="none" stroke="#000" strokeWidth="3.4" />
      </mask>
      <path fill="currentColor" mask={`url(#${id})`} d="M4 2h25v28H4z" />
    </svg>
  );
}

/** The mark and the name together. Set the mark's color with markClassName. */
export function Logo({ markClassName = "text-accent" }: { markClassName?: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark className={`size-8 ${markClassName}`} />
      <span className="font-display text-2xl leading-none font-bold tracking-tight">patchmade</span>
    </span>
  );
}
