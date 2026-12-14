import type { NextRequest } from "next/server";
import { webinarListId } from "@/lib/brevo-contacts";
import { nextWebinar } from "@/lib/webinar";
import { campaignSender, smsSender, webinarEmails, webinarSms } from "@/lib/webinar-campaigns";

// Runs daily (vercel.json "crons"). Schedules the email and SMS reminders for the next Saturday
// webinar in Brevo, so nobody has to set them up by hand each week. Safe to run any number of
// times: a campaign that already exists (same name) is left alone, and one whose send time has
// passed is skipped. Add ?dry=1 to see the plan without creating anything.
export const dynamic = "force-dynamic";

const brevo = "https://api.brevo.com/v3";
/** Campaigns due sooner than this are skipped, so Brevo has time to queue them. */
const minLeadMs = 10 * 60_000;

/** Names of all existing email or SMS campaigns, any status. */
async function existingNames(kind: "emailCampaigns" | "smsCampaigns", headers: Record<string, string>) {
  const names = new Set<string>();
  for (let offset = 0; ; offset += 100) {
    const res = await fetch(`${brevo}/${kind}?limit=100&offset=${offset}&sort=desc`, { headers });
    if (!res.ok) throw new Error(`${kind} lookup failed: ${res.status} ${await res.text()}`);
    const page = ((await res.json()) as { campaigns?: { name: string }[] }).campaigns ?? [];
    page.forEach((c) => names.add(c.name));
    if (page.length < 100) return names;
  }
}

const et = (d: Date) => d.toLocaleString("en-US", { timeZone: "America/New_York", weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + " ET";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) return Response.json({ ok: false, error: "BREVO_API_KEY is not set" }, { status: 500 });
  const headers = { "api-key": apiKey, "Content-Type": "application/json", accept: "application/json" };
  const dry = request.nextUrl.searchParams.get("dry") === "1";

  const webinar = nextWebinar();
  const listId = await webinarListId(webinar, headers);
  if (typeof listId === "string") return Response.json({ ok: false, error: `Brevo list: ${listId}` }, { status: 502 });

  // Brevo refuses to create an email campaign for an empty list, and a new date's list is often
  // empty when this first runs. Keeping the team's own address on it avoids that, and the team
  // gets a copy of every email. It has no SMS number, so it receives no texts.
  if (!dry) {
    const added = await fetch(`${brevo}/contacts`, {
      method: "POST", headers,
      body: JSON.stringify({ email: campaignSender.email, listIds: [listId], updateEnabled: true }),
    });
    if (!added.ok) console.error("could not add the team address to the list", added.status, await added.text());
  }

  const [emailNames, smsNames] = await Promise.all([existingNames("emailCampaigns", headers), existingNames("smsCampaigns", headers)]);
  const now = Date.now();
  const report: { name: string; sendsAt: string; result: string }[] = [];
  let failed = 0;

  const plan = [
    ...webinarEmails(webinar).map((e) => ({ ...e, exists: emailNames.has(e.name), create: () => fetch(`${brevo}/emailCampaigns`, {
      method: "POST", headers,
      body: JSON.stringify({ name: e.name, subject: e.subject, sender: campaignSender, htmlContent: e.htmlContent, recipients: { listIds: [listId] }, scheduledAt: e.sendAt.toISOString() }),
    }) })),
    ...webinarSms(webinar).map((s) => ({ ...s, exists: smsNames.has(s.name), create: () => fetch(`${brevo}/smsCampaigns`, {
      method: "POST", headers,
      body: JSON.stringify({ name: s.name, sender: smsSender, content: s.content, recipients: { listIds: [listId] }, scheduledAt: s.sendAt.toISOString() }),
    }) })),
  ];

  for (const item of plan) {
    const line = { name: item.name, sendsAt: et(item.sendAt), result: "" };
    if (item.exists) line.result = "already scheduled";
    else if (item.sendAt.getTime() < now + minLeadMs) line.result = "skipped: send time has passed";
    else if (dry) line.result = "would schedule";
    else {
      const res = await item.create();
      if (res.ok) line.result = `scheduled #${((await res.json()) as { id: number }).id}`;
      else { failed++; line.result = `FAILED ${res.status} ${(await res.text()).slice(0, 300)}`; }
    }
    report.push(line);
  }

  const created = report.filter((r) => r.result.startsWith("scheduled")).length;
  if (created || failed) {
    // Tell the team what was set up (or what failed) for the coming webinar.
    const rows = report.map((r) => `<tr><td style="padding:4px 12px 4px 0">${r.name}</td><td style="padding:4px 12px 4px 0">${r.sendsAt}</td><td>${r.result}</td></tr>`).join("");
    await fetch(`${brevo}/smtp/email`, {
      method: "POST", headers,
      body: JSON.stringify({
        sender: campaignSender, to: [{ email: campaignSender.email }],
        subject: `${failed ? "ACTION NEEDED: " : ""}Webinar reminders for ${webinar.dateLong}: ${created} scheduled${failed ? `, ${failed} failed` : ""}`,
        htmlContent: `<p>Brevo list: Webinar ${webinar.monthDay} Registrants (#${listId})</p><table style="font-family:Arial;font-size:14px">${rows}</table>`,
        tags: ["webinar-cron"],
      }),
    }).catch((e) => console.error("cron summary email failed", e));
  }
  if (failed) console.error("webinar-campaigns cron failures", report.filter((r) => r.result.startsWith("FAILED")));
  return Response.json({ ok: failed === 0, webinar: webinar.dateLong, listId, dry, created, failed, report }, { status: failed ? 502 : 200 });
}
