/** What a server action sends back: the data, or a message written for the person using the app. */
export type Result<T> = { ok: true; data: T } | { ok: false; error: string };
export const TRY_AGAIN = "Something went wrong and nothing was saved. Please try again.";
