import { z } from "zod";

// The shape of a saved email. Kept apart from lib/email.ts so pages that only build or check
// emails don't make visitors download the validation library.

const url = z.string().trim().max(2000);
export const blockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("heading"), text: z.string().max(200) }),
  z.object({ type: z.literal("text"), text: z.string().max(5000) }),
  z.object({ type: z.literal("image"), url, alt: z.string().max(300), decorative: z.boolean() }),
  z.object({ type: z.literal("button"), label: z.string().max(100), url }),
  z.object({ type: z.literal("divider") }),
]);
export type Block = z.infer<typeof blockSchema>;

export const templateSchema = z.object({
  name: z.string().trim().min(1, "Give the template a name.").max(100, "Use a name of 100 characters or fewer."),
  subject: z.string().trim().max(200, "Use a subject of 200 characters or fewer."),
  preheader: z.string().trim().max(200, "Use preview text of 200 characters or fewer."),
  blocks: z.array(blockSchema).max(50, "Use 50 blocks or fewer."),
});
export type Template = z.infer<typeof templateSchema>;
