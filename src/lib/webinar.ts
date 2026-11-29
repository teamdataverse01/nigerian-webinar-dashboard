// The live masterclass runs every Saturday at 12:00 PM Eastern Time (9:00 AM Pacific) for one hour.
// The date rolls over by itself: once a session ends, the site, the confirmation email, the
// Brevo list and the systeme.io tag all move to the following Saturday.
const easternZone = "America/New_York";
const startHourET = 12;
const lengthMs = 60 * 60 * 1000;
export const webinarTimeText = "12:00 PM Eastern Time, 9:00 AM Pacific Time";

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** The calendar date and weekday in Eastern Time at a given moment. */
function easternDate(at: Date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: easternZone, year: "numeric", month: "numeric", day: "numeric", weekday: "short" })
      .formatToParts(at).map((p) => [p.type, p.value]),
  );
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day), weekday: weekdays.indexOf(parts.weekday) };
}

/** Eastern Time's offset from UTC in minutes at a given moment (-300 in winter, -240 in summer). */
function easternOffsetMinutes(at: Date) {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: easternZone, timeZoneName: "longOffset" })
    .formatToParts(at).find((p) => p.type === "timeZoneName")?.value ?? "GMT-05:00";
  const m = name.match(/GMT([+-])(\d{2}):(\d{2})/);
  return m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 0;
}

/** 12:00 PM Eastern on the given calendar day (the day may overflow into the next month). */
function noonEastern(year: number, month: number, day: number) {
  const asUtc = Date.UTC(year, month - 1, day, startHourET);
  return new Date(asUtc - easternOffsetMinutes(new Date(asUtc)) * 60_000);
}

const ordinal = (n: number) => n + (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th");
const formatET = (d: Date, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: easternZone, ...opts }).format(d);

export type Webinar = {
  start: Date;
  end: Date;
  /** "Saturday, December 5th" */
  dateLong: string;
  /** "Sat, Dec 5" */
  dateShort: string;
  /** "Dec 5", used to name the Brevo list. */
  monthDay: string;
  /** "December 5 2026", used to name the systeme.io tag. */
  fullDate: string;
};

/** The webinar people register for now: this Saturday's session until it ends, then next Saturday's. */
export function nextWebinar(now = new Date()): Webinar {
  const today = easternDate(now);
  const daysToSaturday = (6 - today.weekday + 7) % 7;
  let start = noonEastern(today.year, today.month, today.day + daysToSaturday);
  if (now.getTime() >= start.getTime() + lengthMs) start = noonEastern(today.year, today.month, today.day + daysToSaturday + 7);
  const day = Number(formatET(start, { day: "numeric" }));
  return {
    start,
    end: new Date(start.getTime() + lengthMs),
    dateLong: `${formatET(start, { weekday: "long" })}, ${formatET(start, { month: "long" })} ${ordinal(day)}`,
    dateShort: formatET(start, { weekday: "short", month: "short", day: "numeric" }),
    monthDay: formatET(start, { month: "short", day: "numeric" }),
    fullDate: `${formatET(start, { month: "long" })} ${day} ${formatET(start, { year: "numeric" })}`,
  };
}

export const webinarName = "the Free Live Data Privacy Career Masterclass";
export const webinarJoinUrl = "https://us02web.zoom.us/j/87865848853?pwd=v7d1vfRC2xAH6rF5FPdr77KflnwN5s.1";
export const webinarMeetingId = "878 6584 8853";
export const webinarPasscode = "267410";
export const whatsappCommunityUrl = "https://chat.whatsapp.com/EQGgwCtcU1k5M3GOTYByij?s=cl&p=i&ilr=4&iam=2";

const utcStamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Google Calendar "add event" link for the webinar, with the Zoom details in the description. */
export function webinarGoogleCalendarUrl({ start, end }: Webinar) {
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: "Free Data Privacy Career Masterclass – DataVerse Solutions",
    dates: `${utcStamp(start)}/${utcStamp(end)}`,
    details: `Join on Zoom: ${webinarJoinUrl}\nMeeting ID: ${webinarMeetingId}\nPasscode: ${webinarPasscode}`,
    location: webinarJoinUrl,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}
