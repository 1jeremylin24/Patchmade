// Decides whether an email address is complete, and suggests a fix for common slips.

const EMAIL =
  /^[^\s@"(),:;<>[\]\\]+@(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?\.)+\p{L}[\p{L}\p{N}-]*[\p{L}\p{N}]$/u;

export function isEmail(value: string): boolean {
  const name = value.split("@")[0] ?? "";
  return EMAIL.test(value) && value.length <= 254 && !name.startsWith(".") && !name.endsWith(".") && !name.includes("..");
}

const MISTYPED_DOMAINS: Record<string, string> = {
  "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gmal.com": "gmail.com", "gnail.com": "gmail.com",
  "gamil.com": "gmail.com", "gmail.co": "gmail.com", "hotmial.com": "hotmail.com", "hotmal.com": "hotmail.com",
  "yaho.com": "yahoo.com", "yahooo.com": "yahoo.com", "outlok.com": "outlook.com", "outloo.com": "outlook.com",
  "iclod.com": "icloud.com", "icloud.co": "icloud.com", "exmaple.com": "example.com", "examlpe.com": "example.com",
};
// None of these endings exist, so they can only be slips.
const MISTYPED_ENDINGS: Record<string, string> = {
  con: "com", comm: "com", cmo: "com", ocm: "com", ogr: "org", orgg: "org", nte: "net", nett: "net",
};

function suggestDomain(email: string): string | undefined {
  const [name, domain = ""] = email.split("@");
  if (MISTYPED_DOMAINS[domain]) return `${name}@${MISTYPED_DOMAINS[domain]}`;
  const dot = domain.lastIndexOf(".");
  const ending = MISTYPED_ENDINGS[domain.slice(dot + 1)];
  return ending ? `${name}@${domain.slice(0, dot + 1)}${ending}` : undefined;
}

/** Tries small repairs on something that isn't an address: "Ben <ben@x.com>", "ben@x,com", "ben @x.com". */
function suggestRepair(value: string): string | undefined {
  const inBrackets = value.match(/<([^<>]+)>/)?.[1] ?? value;
  const repaired = inBrackets.replace(/^mailto:/, "").replace(/\s+/g, "").replace(/,/g, ".").replace(/[.;]+$/, "");
  if (!isEmail(repaired)) return undefined;
  return suggestDomain(repaired) ?? repaired;
}

// Reserved for documentation, so they can never belong to a real person.
export const isTestAddress = (email: string): boolean => /@([a-z0-9-]+\.)*example\.(com|org|net)$/.test(email);

/** A likely correction for a lowercase address, or undefined when it looks fine or can't be guessed. */
export function suggestAddress(email: string): string | undefined {
  return isEmail(email) ? suggestDomain(email) : suggestRepair(email);
}
