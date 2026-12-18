const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 py-2 text-left text-base font-bold transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 cursor-pointer";

export const buttonStyles = {
  primary: `${base} bg-accent text-ink not-disabled:hover:bg-accent-deep`,
  secondary: `${base} border border-ink/35 bg-white text-ink not-disabled:hover:border-ink not-disabled:hover:bg-wash`,
  // For the orange band, where an orange button would disappear.
  onAccent: `${base} min-h-13 bg-ink px-6 text-lg text-white not-disabled:hover:bg-white not-disabled:hover:text-ink`,
  // For actions repeated on every row of a list, where a border on each would be noise.
  quiet:
    "inline-flex min-h-11 cursor-pointer items-center rounded-md px-3 text-sm font-semibold text-ink underline decoration-ink/30 underline-offset-4 transition-colors duration-150 hover:bg-wash hover:decoration-ink disabled:cursor-not-allowed disabled:opacity-60",
} as const;

// 16px text on phones: iPhones zoom the page when a smaller field gets focus.
export const fieldStyles =
  "block min-h-11 w-full rounded-md border border-ink/45 bg-white px-3 py-2 text-base text-ink transition-colors duration-150 hover:border-ink";

type ButtonProps = React.ComponentProps<"button"> & { kind?: keyof typeof buttonStyles };

export function Button({ kind = "primary", type = "button", className = "", ...props }: ButtonProps) {
  return <button type={type} className={`${buttonStyles[kind]} ${className}`} {...props} />;
}
