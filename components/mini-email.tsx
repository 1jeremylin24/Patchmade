import type { Block } from "@/lib/template-schema";

/** A thumbnail of an email, drawn from its real blocks. Decoration: the name beside it says what it is. */
export function MiniEmail({ blocks }: { blocks: Block[] }) {
  return (
    <div aria-hidden="true" className="h-44 overflow-hidden rounded-t-xl bg-wash px-6 pt-5">
      <div className="h-full space-y-2 rounded-t-md bg-white p-4 shadow-[0_6px_18px_-8px_rgb(23_26_36/0.35)]">
        {blocks.slice(0, 5).map((block, i) => (
          <MiniBlock key={i} block={block} />
        ))}
        {blocks.length === 0 && <p className="pt-8 text-center text-sm text-muted">Your words here</p>}
      </div>
    </div>
  );
}

function MiniBlock({ block }: { block: Block }) {
  if (block.type === "heading") return <p className="truncate text-[0.8125rem] leading-tight font-bold">{block.text}</p>;
  if (block.type === "button") return <span className="block h-4 w-20 rounded-sm bg-accent" />;
  if (block.type === "divider") return <span className="block h-px bg-line" />;
  if (block.type === "image") return <span className="block h-8 rounded-sm bg-accent-soft" />;
  // Text becomes grey lines, more of them when there's more to read.
  const lines = Math.min(3, Math.ceil(block.text.length / 45));
  return (
    <span className="block space-y-1">
      {Array.from({ length: lines }, (_, i) => (
        <span key={i} className={`block h-1.5 rounded-full bg-line ${i === lines - 1 ? "w-3/5" : ""}`} />
      ))}
    </span>
  );
}
