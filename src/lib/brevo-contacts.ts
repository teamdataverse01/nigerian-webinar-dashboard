// Adds webinar registrants to a Brevo contact list, so the team can send them
// scheduled email/SMS reminders from Brevo.

import type { Webinar } from "@/lib/webinar";

/** Brevo folder that holds the per-webinar lists. */
const webinarListFolderId = 1;
/** List ids by name, so each server instance looks a list up once. */
const listIds = new Map<string, number>();

/**
 * The list for one session, e.g. "Webinar Dec 5 Registrants" (the scheduled email and SMS
 * reminders are sent to it). Uses the list with that exact name, or creates it for the first
 * registrant of a new date.
 */
export async function webinarListId(webinar: Webinar, headers: Record<string, string>): Promise<number | string> {
  const name = `Webinar ${webinar.monthDay} Registrants`;
  const cached = listIds.get(name);
  if (cached) return cached;
  for (let offset = 0; ; offset += 50) {
    const res = await fetch(`https://api.brevo.com/v3/contacts/lists?limit=50&offset=${offset}&sort=desc`, { headers });
    if (!res.ok) return `list-lookup:${res.status}`;
    const page = ((await res.json()) as { lists?: { id: number; name: string }[] }).lists ?? [];
    const match = page.find((l) => l.name === name);
    if (match) { listIds.set(name, match.id); return match.id; }
    if (page.length < 50) break;
  }
  const created = await fetch("https://api.brevo.com/v3/contacts/lists", {
    method: "POST", headers, body: JSON.stringify({ name, folderId: webinarListFolderId }),
  });
  if (!created.ok) {
    console.error("Brevo list create failed", created.status, await created.text());
    return `list-create:${created.status}`;
  }
  const id = ((await created.json()) as { id: number }).id;
  listIds.set(name, id);
  return id;
}

type Registrant = { email: string; firstName: string; lastName: string; phone: string; country: string; smsConsent: boolean };

/**
 * Brevo's SMS field needs the full international number, e.g. +12025550199.
 * The form asks for the country code, but people often type local numbers, so the
 * common US/Canada and Nigerian local formats are converted; anything else is used as typed.
 */
export function toInternationalPhone(phone: string, country: string) {
  const digits = phone.replace(/\D/g, "");
  const typedPlus = phone.trim().startsWith("+");
  if (country === "US" || country === "CA") {
    if (digits.length === 10) return `+1${digits}`;
    if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  }
  if (country === "NG" && !typedPlus) {
    if (digits.length === 11 && digits.startsWith("0")) return `+234${digits.slice(1)}`;
    if (digits.length === 10) return `+234${digits}`;
  }
  return `+${digits}`;
}

/**
 * Creates or updates the contact and adds it to the list for the webinar they registered for. The phone number is only
 * saved for SMS when the registrant ticked the SMS consent box. Returns "ok" or where it stopped.
 */
export async function addWebinarRegistrantToBrevo(r: Registrant, webinar: Webinar): Promise<string> {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) return "no-key";
  const headers = { "api-key": apiKey, "Content-Type": "application/json", accept: "application/json" };
  const listId = await webinarListId(webinar, headers);
  if (typeof listId === "string") return listId;

  const save = (attributes: Record<string, string>) => fetch("https://api.brevo.com/v3/contacts", {
    method: "POST",
    headers,
    body: JSON.stringify({ email: r.email, attributes, listIds: [listId], updateEnabled: true }),
  });

  const names = { FIRSTNAME: r.firstName, LASTNAME: r.lastName };
  if (!r.smsConsent) {
    const res = await save(names);
    if (!res.ok) console.error("Brevo contact save failed", await res.text());
    return res.ok ? "ok-email-only" : `contact:${res.status}`;
  }
  let res = await save({ ...names, SMS: toInternationalPhone(r.phone, r.country) });
  if (!res.ok) {
    // Brevo rejects a number it considers invalid or already used by another contact; keep the email contact anyway.
    const firstError = await res.text();
    res = await save(names);
    if (!res.ok) {
      console.error("Brevo contact save failed", firstError, await res.text());
      return `contact:${res.status}`;
    }
    console.error("Brevo contact saved without SMS number", firstError);
    return "ok-no-sms";
  }
  return "ok";
}
