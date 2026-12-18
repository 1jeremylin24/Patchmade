import { LogoMark } from "@/components/logo";
import { MotionToggle } from "@/components/motion-toggle";

// The follow-up emails nobody wants to write, scrolling past in two lanes. The copy exists once for screen
// readers (a list); the moving rows are duplicates, hidden from them. It pauses on hover and with the page toggle.
export function ApologyTicker({ intro, lines }: { intro: string; lines: readonly string[] }): React.JSX.Element {
  const lane = (label: string): React.JSX.Element => (
    <div className="ticker-group" aria-hidden="true" data-lane={label}>
      {lines.map((line) => (
        <span key={line} className="ticker-item">
          <span className="struck struck-ink">{line}</span>
          <LogoMark className="size-[0.6em] shrink-0" />
        </span>
      ))}
    </div>
  );

  return (
    <section aria-labelledby="sorry-title" className="ticker bg-accent text-ink">
      <h2 id="sorry-title" className="mx-auto mb-6 max-w-7xl px-4 text-xl leading-relaxed sm:px-8 sm:text-2xl">
        <span className="block max-w-2xl">{intro}</span>
      </h2>
      <ul className="sr-only">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <div className="ticker-row" data-dir="forward">
        {lane("a")}
        {lane("b")}
      </div>
      <div className="ticker-row" data-dir="back">
        {lane("c")}
        {lane("d")}
      </div>
      <div className="mx-auto flex max-w-7xl justify-end px-4 pb-4 sm:px-8">
        <MotionToggle className="motion-toggle-on-accent" />
      </div>
    </section>
  );
}
