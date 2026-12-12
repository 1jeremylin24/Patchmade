// One small set of line icons, drawn on the same 20px grid with the same stroke.
const PATHS = {
  people: "M7.5 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 17v-1.500A3.500 3.500 0 0 1 5.500 12h4a3.500 3.500 0 0 1 3.500 3.500V17M13 3.300a3 3 0 0 1 0 5.400M18 17v-1.500a3.500 3.500 0 0 0-2.500-3.300",
  page: "M11.500 2.500H5v15h10V6l-3.500-3.500ZM11.500 2.500V6H15M7.500 10h5M7.500 13.500h5",
  send: "M17.500 2.500 9 11M17.500 2.500 12 17.500 9 11 2.500 8l15-5.500Z",
  check: "m4 10.500 4 4 8-9",
  alert: "M10 6.500v4.500M10 14v.1M10 2.500a7.500 7.500 0 1 0 0 15 7.500 7.500 0 0 0 0-15Z",
  undo: "M7 4 3 8l4 4M3.500 8H12a4.500 4.500 0 0 1 0 9H8",
  arrow: "M4 10h12M11 5l5 5-5 5",
} as const;

export type IconName = keyof typeof PATHS;

/** Decoration only: always put the meaning in text beside it. */
export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
