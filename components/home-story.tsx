import { GlowLayer } from "@/components/glow-layer";
import { Icon } from "@/components/icons";

export type StoryRow = {
  row: number;
  name: string;
  email: string;
  /** What is wrong, in plain words. Empty when the row was fine from the start. */
  problem: string;
  /** What happens to this person once the check is done. */
  end: "go" | "skip";
  /** The fix Patchmade suggests, when it has one. */
  suggestion?: string;
};

const STEPS = [
  ["Drop in the spreadsheet", "Whatever shape it's in. Patchmade reads every row."],
  ["See what's wrong, and why", "Each problem is marked in plain words, next to the row it belongs to."],
  ["Nobody gets a surprise", "Mistyped addresses are fixed when you say so. Anyone who can't be emailed is left off."],
  ["Send it. Then take it back.", "Every send waits five minutes. This is a practice run, so nothing leaves Patchmade."],
] as const;

/**
 * One email, followed from messy spreadsheet to sent, and back. On a browser that can tie animation to
 * scrolling it plays as you scroll (see ".story" in globals.css). Everywhere else, and for anyone who asks for
 * less motion, it is a still picture of the finished check. The rows come from the app's real import check.
 */
export function HomeStory({ rows }: { rows: StoryRow[] }): React.JSX.Element {
  const going = rows.filter((r) => r.end === "go").length;
  const leftOff = rows.length - going;

  return (
    <section id="story" aria-labelledby="story-title" className="story relative bg-ink text-white">
      <GlowLayer />
      <div className="story-track">
        <div className="story-pin">
          <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-x-16 gap-y-6 px-4 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
            <div>
              <h2
                id="story-title"
                className="font-display text-[min(2.25rem,12.5vw)] leading-[1.05] font-bold tracking-tight sm:text-6xl"
              >
                One send, start to finish
              </h2>
              <ol className="story-steps mt-5 lg:mt-8">
                {STEPS.map(([title, detail]) => (
                  <li key={title} className="s-cap">
                    <strong className="block font-display text-xl leading-tight font-bold sm:text-3xl">{title}</strong>
                    <span className="mt-2 block max-w-md text-base leading-relaxed sm:text-lg">{detail}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* A picture of the real check, so it is hidden from screen readers: the steps beside it say the same. */}
            <div aria-hidden="true" className="story-paper s-paper">
              <div className="story-file">
                <Icon name="page" className="size-4" />
                contacts.csv
              </div>
              <ul className="story-rows">
                {rows.map(({ row, name, email, problem, end, suggestion }) => (
                  <li key={row} className="story-row s-row" style={{ "--i": row } as React.CSSProperties}>
                    <div className="story-row-body s-skip" data-end={end}>
                      <span className="story-name">{name || "(no name)"}</span>
                      <span className="story-email">{email || "(blank)"}</span>
                      <span className="story-verdict">
                        {problem && (
                          <span className="s-pre story-problem">
                            <span className="s-mark marked">{problem}</span>
                          </span>
                        )}
                        <span className="s-post story-end" data-end={end}>
                          {end === "go" ? <Icon name="check" className="size-4" /> : null}
                          {end === "go" ? (suggestion ? "Fixed. Will get it" : "Will get it") : "Left off"}
                        </span>
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="story-send">
                <span className="s-send1">Sending now. Undo for 4:59</span>
                <span className="s-send2">Taken back. Nobody got it.</span>
                <span className="story-send-still">Then five minutes to undo</span>
              </div>

              <div className="story-email-card s-email">
                <p className="hidden text-sm font-semibold text-muted sm:block">Spring planting day, to Garden members</p>
                <p className="font-display text-2xl leading-tight font-bold sm:mt-3 sm:text-3xl">Spring planting day</p>
                <p className="mt-3 max-w-sm leading-relaxed">
                  Join us on Saturday at 10 am to plant this year&apos;s vegetables. You don&apos;t need any experience.
                </p>
                <p className="mt-4 w-fit rounded-md border-2 border-ink px-3 py-2 font-bold">Tell us you&apos;re coming</p>
                <p className="story-recipients">
                  Goes to {going} {going === 1 ? "person" : "people"}. {leftOff} left off.
                </p>
                <p className="story-stamp s-stamp">Good to go</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
