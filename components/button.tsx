const base =
  "inline-flex min-h-11 items-center justify-center rounded-md px-4 py-2 text-left text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60";

export const buttonStyles = {
  primary: `${base} bg-accent text-white enabled:hover:bg-accent-ink [a]:hover:bg-accent-ink`,
  secondary: `${base} border border-ink/30 bg-surface text-ink enabled:hover:border-ink [a]:hover:border-ink`,
} as const;

// 16px text on phones: iPhones zoom the page when a smaller field gets focus.
export const fieldStyles =
  "block min-h-11 w-full rounded-md border border-ink/50 bg-surface px-3 py-2 text-base text-ink sm:text-sm";

type ButtonProps = React.ComponentProps<"button"> & { kind?: keyof typeof buttonStyles };

export function Button({ kind = "primary", type = "button", className = "", ...props }: ButtonProps) {
  return <button type={type} className={`${buttonStyles[kind]} ${className}`} {...props} />;
}
