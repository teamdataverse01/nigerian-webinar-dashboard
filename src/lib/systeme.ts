// Adds webinar registrants to systeme.io and tags them, using the public API.
const apiBase = "https://api.systeme.io/api";
import type { Webinar } from "@/lib/webinar";

type Registrant = { email: string; firstName: string; lastName: string; phone: string; country: string };
/** "ok", or where it stopped (e.g. "no-key", "create:422", "tag:404"), for logs and the registration response. */
export type SystemeResult = string;

function apiKey() {
  return (process.env.SYSTEME_API_KEY ?? process.env.SYSTEMEAPIKEY)?.trim().replace(/^["']|["']$/g, "");
}

async function call(path: string, key: string, init: RequestInit = {}) {
  return fetch(`${apiBase}${path}`, {
    ...init,
    headers: { "X-API-Key": key, "Content-Type": "application/json", accept: "application/json", ...init.headers },
  });
}

/** Tag ids by name, so each server instance looks a tag up once. */
const tagIds = new Map<string, number>();

/**
 * The tag for one session, e.g. "Webinar Registrants - December 5 2026 (Americans)".
 * Uses the tag with that exact name, or creates it for the first registrant of a new date.
 */
async function webinarTagId(webinar: Webinar, key: string): Promise<number | string> {
  const name = `Webinar Registrants - ${webinar.fullDate} (Americans)`;
  const cached = tagIds.get(name);
  if (cached) return cached;
  const found = await call(`/tags?query=${encodeURIComponent(name)}&limit=100`, key);
  if (!found.ok) return `tag-lookup:${found.status}`;
  let id = ((await found.json()) as { items?: { id: number; name: string }[] }).items?.find((t) => t.name === name)?.id;
  if (!id) {
    const created = await call("/tags", key, { method: "POST", body: JSON.stringify({ name }) });
    if (!created.ok) {
      console.error("systeme.io tag create failed", created.status, await created.text());
      return `tag-create:${created.status}`;
    }
    id = ((await created.json()) as { id: number }).id;
  }
  tagIds.set(name, id);
  return id;
}

/** Finds or creates the contact, then adds the tag for the webinar they registered for. */
export async function tagWebinarRegistrant(r: Registrant, webinar: Webinar): Promise<SystemeResult> {
  const key = apiKey();
  if (!key) return "no-key";
  const tagId = await webinarTagId(webinar, key);
  if (typeof tagId === "string") return tagId;

  const created = await call("/contacts", key, {
    method: "POST",
    body: JSON.stringify({
      email: r.email,
      fields: [
        { slug: "first_name", value: r.firstName },
        { slug: "surname", value: r.lastName },
        { slug: "phone_number", value: r.phone },
        { slug: "country", value: r.country },
      ],
    }),
  });

  let contactId: number | undefined;
  if (created.ok) {
    contactId = ((await created.json()) as { id?: number }).id;
  } else {
    // Usually "already exists": look the contact up by email instead.
    const createError = await created.text();
    const found = await call(`/contacts?email=${encodeURIComponent(r.email)}`, key);
    if (found.ok) contactId = ((await found.json()) as { items?: { id: number }[] }).items?.[0]?.id;
    if (!contactId) {
      console.error("systeme.io contact create failed", created.status, createError);
      return `create:${created.status} lookup:${found.status}`;
    }
  }

  const tagged = await call(`/contacts/${contactId}/tags`, key, { method: "POST", body: JSON.stringify({ tagId }) });
  if (!tagged.ok) {
    console.error("systeme.io tagging failed", tagged.status, await tagged.text());
    return `tag:${tagged.status}`;
  }
  return "ok";
}
