"use client";

import { useSyncExternalStore } from "react";

const format = (iso: string, timeZone?: string): string =>
  new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone }).format(new Date(iso));
const never = () => () => {};

/** A date in the visitor's own time zone. The server doesn't know it, so it shows UTC until the page loads. */
export function LocalTime({ iso }: { iso: string }) {
  const text = useSyncExternalStore(never, () => format(iso), () => `${format(iso, "UTC")} UTC`);
  return <time dateTime={iso}>{text}</time>;
}
