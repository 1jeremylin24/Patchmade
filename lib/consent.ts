// Kept apart from lib/contacts.ts so the browser doesn't download server code for five labels.
export const CONSENT_SOURCES = {
  signup_form: "Signed up on a form",
  in_person: "Agreed in person",
  customer: "Is a customer",
  member: "Is a member",
  other: "Another way",
} as const;
