// The weekly email and SMS reminders for each Saturday webinar, from the team's copy docs.
// /api/cron/webinar-campaigns schedules them in Brevo for the next session (see that route).
import { type Webinar, webinarJoinUrl, webinarMeetingId, webinarPasscode, webinarTimeText } from "@/lib/webinar";

const FIRST = "{{ contact.FIRSTNAME }}";
const EVENT_NAME = "the Free Live Data Privacy Career Masterclass";
const ZOOM = webinarJoinUrl;
const MEETING = `MEETING ID: ${webinarMeetingId} PASSCODE: ${webinarPasscode}`;
const CONSULT = "https://start-a-career-in-data-privacy-dashboard.vercel.app/apply";
const JOBS = "https://www.linkedin.com/jobs/search/?keywords=data%20privacy%20manager&location=United%20States";
export const campaignSender = { name: "Dataverse Solutions", email: "info@dataversesolutions.org" };
const SUBJECT_TAIL = "Start a High Paying Privacy Career Without Coding or Starting over";

// Tiny markup: **bold**, *italic*, [text](url). Each array item is one paragraph.
const inline = (s: string) => s
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" style="color:#1a73e8;">$1</a>')
  .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
  .replace(/\*([^*]+)\*/g, "<em>$1</em>")
  .replace(/\{\{ contact\.FIRSTNAME \}\}/g, FIRST);
const P = "margin:0 0 16px;font-size:16px;line-height:1.6;color:#1f1f29;";
const para = (s: string) => s.startsWith("URL:")
  ? `<p style="margin:0 0 4px;font-size:16px;line-height:1.5;word-break:break-all;"><a href="${s.slice(4)}" style="color:#1a73e8;">${s.slice(4)}</a></p>`
  : `<p style="${P}">${inline(s)}</p>`;
export const wrapEmail = (body: string[]) => `<!doctype html><html><body style="margin:0;padding:0;background:#f4f2fa;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f2fa;padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;padding:32px 28px;"><tr><td>
${body.map(para).join("\n")}
</td></tr></table></td></tr></table></body></html>`;

const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;

/** When each email goes out, relative to the 12:00 PM ET start. */
const emailOffsets: Record<string, number> = {
  "Pre 1 – 4 Days Before": -4 * day,
  "Pre 2 – 2 Days Before": -2 * day,
  "Pre 3 – 1 Day Before": -1 * day,
  "Pre 4 – 3 Hours Before": -3 * hour,
  "Pre 5 – 1 Hour Before": -1 * hour,
  "Pre 6 – 15 Mins To Go": -15 * minute,
  "Pre 7 – Webinar Start": 0,
  "Post 1 – Immediately After": 1 * hour,
  "Post 2 – 24hrs After": 1 * day + 1 * hour,
  "Post 3 – 2 Days After": 2 * day,
  "Post 4 – 3 Days After": 3 * day,
  "Post 5 – 5 Days After": 5 * day,
};

export type ScheduledEmail = { name: string; subject: string; htmlContent: string; sendAt: Date };

/** The 12 emails for one session, named like "Dec 5 Webinar – Pre 1 – 4 Days Before". */
export function webinarEmails(webinar: Webinar): ScheduledEmail[] {
  const details = ["** WEBINAR DETAILS:**", `**DATE: ${webinar.dateLong}**`, `**TIME: ${webinarTimeText}**`, "**Join the Session Here:**", `URL:${ZOOM}`, MEETING];
  const join = ["**Join the Session Here:**", `URL:${ZOOM}`, MEETING];
  const consult = `👉[BOOK A FREE CONSULTATION NOW](${CONSULT})`;
  const learn4 = [
    "✅ The 5-Step Transition Framework for moving into data privacy.",
    "✅ The gap that may be holding you back.",
    "✅ How to leverage your existing experience to pursue high-value privacy roles.",
    "✅ How our Big Tech Interview Blueprint can guide your preparation.",
  ];

  const emails: { key: string; subject: string; body: string[] }[] = [
    // ---------- Pre-webinar ----------
    { key: "Pre 1 – 4 Days Before", subject: `4 Days To Go! ${SUBJECT_TAIL}`, body: [
      `Hi ${FIRST},`, "Only 4 days until our LIVE webinar! 🚀", "Think you need a tech degree to break into tech? Think again!",
      "Many professionals already have transferable skills that can help them pursue careers in data privacy.",
      "**Here's what one of our previous students achieved:**",
      "A healthcare professional with 20 years of experience in pharmacy successfully transitioned into a six-figure Senior Data Privacy role on her first attempt.",
      "**You could gain that same career clarity!**",
      "With the right skills, positioning, and preparation, you can work toward competing for privacy opportunities paying **$120k-250K.**",
      ...details, "See you there!"] },
    { key: "Pre 2 – 2 Days Before", subject: `2 Days To Go! ${SUBJECT_TAIL}`, body: [
      `Hi ${FIRST},`, "Only 2 days until our LIVE webinar!",
      "Here are some questions we hear frequently from professionals considering a career in data privacy.",
      "**Q1: Can I really transition into data privacy from an unrelated background?**",
      "Absolutely! One of our students transitioned from marketing into data privacy with no prior experience and secured two data privacy roles in under six weeks.",
      "**Q2: What if I don't get a job after transitioning?**",
      "The key is understanding what employers are looking for, identifying the gaps in your experience, and learning how to position yourself for competitive opportunities.",
      "**The lesson? Your previous experience can become your competitive advantage.**",
      "On Saturday, we'll show you how to:",
      "✅ Identify the gap keeping you stuck.", "✅ Understand our 5-Step Transition Framework.", "✅ Position your experience for high-value privacy roles.",
      ...details, "See you soon!"] },
    { key: "Pre 3 – 1 Day Before", subject: `1 Day To Go! ${SUBJECT_TAIL}`, body: [
      // Revised copy from the team (Nov 19).
      `Hi ${FIRST},`, "We go live in 24hours!",
      "Temi is breaking down the exact response that earned a \"yes\" from the hiring manager for a nearly $1M role at Netflix.",
      "Live hot-seat role-plays: Watch real people get coached on the spot—and step up yourself to win gift cards live on the call.",
      ...details] },
    { key: "Pre 4 – 3 Hours Before", subject: `3 hours To Go! ${SUBJECT_TAIL}`, body: [
      `Hi ${FIRST},`, "**We will go live in 3 HOURS!**",
      "We'll be diagnosing one attendee's resume LIVE, identifying the gaps that may be holding them back and showing them how to bridge those gaps to better position themselves for high-value data privacy opportunities.",
      "Your goal might be a $120K–$250K privacy opportunity. The first step is understanding how to position your existing skills and professional experience to compete for those roles.",
      ...details, "See you soon!"] },
    { key: "Pre 5 – 1 Hour Before", subject: `1 hour To Go! ${SUBJECT_TAIL}`, body: [
      `Hi ${FIRST},`, "We're starting in ONE HOUR! 🔥", "Here's how to get the most from today's session.",
      "Think about your current experience, the roles you're interested in, and what's holding you back from making a career change.",
      "**During the webinar, we'll help you understand:**", ...learn4,
      "We'll also explore what it takes to secure and negotiate competitive privacy opportunities, including roles paying **$120-250K.**",
      "Come prepared with one question about your career transition.",
      ...details, "See you shortly!"] },
    { key: "Pre 6 – 15 Mins To Go", subject: `15 Mins To Go! ${SUBJECT_TAIL}`, body: [
      `Hi ${FIRST},`, "We're starting in 15 minutes! 🚀",
      "You've registered because you're interested in exploring new career possibilities.", "Now it's time to take the next step.",
      "Join us LIVE to discover how to move beyond uncertainty and start building a practical plan for transitioning into data privacy.",
      "We'll explore our 5-Step Transition Framework, the gap keeping professionals stuck, and interview preparation strategies for pursuing opportunities—including privacy roles paying $120k - $250k",
      "Your next career move deserves a clear strategy.",
      ...join, "Grab your notebook. We're about to begin!"] },
    { key: "Pre 7 – Webinar Start", subject: `We are Live! ${SUBJECT_TAIL}`, body: [
      `Hi ${FIRST},`, "**WE'RE LIVE! 🔴**",
      "Our webinar, *How to Transition into Tech Without a Tech Degree*, has officially started!",
      "We're discussing how professionals from nontechnical backgrounds can leverage their existing experience and follow a practical roadmap to compete for high-value data privacy roles.",
      "You'll also discover how our Big Tech Interview Blueprint supports preparation for competitive opportunities, including positions paying **$120k - $250k**",
      "Don't miss the live session and the opportunity to ask questions!",
      ...join, "We're waiting for you!"] },
    // ---------- Post-webinar ----------
    { key: "Post 1 – Immediately After", subject: "You’ve Seen the Opportunity. Now what?", body: [
      `Hi ${FIRST},`, `Thank you for joining ${EVENT_NAME}!`,
      "Today, you discovered that transitioning into tech doesn't necessarily require a tech degree.",
      "But here's what matters most:",
      "Knowing about **$120K–$250K** privacy career opportunities is different from being prepared to compete for them.",
      "Employers want more than certifications. They want professionals who can demonstrate practical skills, solve problems, and confidently explain their experience.",
      "That's exactly why we created the **Data Privacy Career Accelerator**.",
      "Through personalized role matching, targeted training, done-for-you resume and LinkedIn optimization, solid group and individual project reviews, and expert interview preparation, we help you move from:",
      "❌ \"I'm interested in data privacy, but I don't know where to start.\"", "To:",
      "✅ \"I know which privacy roles align with my experience, have a competitive professional profile, a practical portfolio, and a clear interview preparation strategy.\"",
      "You need capability, experience, positioning, and a clear path forward.",
      "If today's webinar showed you what's possible, don't let that excitement end here.",
      consult,
      "**You've seen the opportunity. Now decide what you're going to do with it.**",
      "**To your success,**"] },
    { key: "Post 2 – 24hrs After", subject: "It's Been 24 Hours. What Have You Done With What You Learned?", body: [
      `Hi ${FIRST},`, `It's been 24 hours since **${EVENT_NAME}**.`,
      "By now, the excitement may be fading.", "And this is usually where the difference begins.",
      "Some people attend webinars, take notes, feel motivated… and return to their normal routine.",
      "**Others turn what they've learned into a plan.**", "Which one will you be?",
      "You now know that pursuing a privacy career paying **$120K–$250K** requires more than understanding GDPR, privacy assessments, DPIAs, and RoPAs.",
      "You need to demonstrate that you can actually do the work.",
      "That's what our **Data Privacy Career Accelerator** is designed to help you develop through targeted training, solid group and individual project reviews to build your portfolio, expert coaching, and practical career preparation.",
      "**Don't stop at knowing what's possible. Start preparing for it.**",
      consult,
      "**Your next chapter will be shaped by what you do next.**", "We're rooting for you!"] },
    { key: "Post 3 – 2 Days After", subject: "Another Day: Same Routine or a New Direction?", body: [
      `Hi ${FIRST},`, "**Picture yourself six months from now.**",
      "Will you still be frustrated with your salary, waiting for a promotion, or wondering how to transition into tech?",
      "Or will you be strengthening your privacy skills, building a practical portfolio, and preparing to compete for better opportunities?",
      "**The difference begins with the decisions you make today.**",
      "You attended our webinar because something about your career needs to change.",
      "Perhaps you're tired of limited growth.", "Perhaps you want more financial opportunities.",
      "Or maybe you're finally ready to pursue a career that challenges and rewards you.",
      "Privacy roles paying **$120K–$250K** exist in competitive markets, but pursuing them successfully takes preparation.",
      "**Take a look at some of the career opportunities available in data privacy:**",
      `💼 [Explore Data Privacy Manager Jobs](${JOBS})`,
      "Now imagine having the skills, professional profile, practical portfolio, and interview preparation to confidently compete for opportunities like these.",
      "Our **Data Privacy Career Accelerator** helps you build that foundation through personalized role matching, targeted training, solid group and individual project reviews, resume and LinkedIn transformation, and expert interview coaching.",
      "**You don't have to remain where you are simply because it's familiar.**",
      consult] },
    { key: "Post 4 – 3 Days After", subject: "What Will Be Different 90 Days From Now?", body: [
      `Hi ${FIRST},`, "Here's a question worth thinking about:",
      "**What will be different in your career if you begin preparing now?**", "You could still be:",
      "❌ Collecting certifications without practical experience.", "❌ Watching webinars without implementing what you learn.",
      "❌ Applying for jobs with a resume that doesn't reflect your capabilities.", "❌ Waiting until you feel completely ready.",
      "Or you could be:",
      "✅ Identifying privacy roles that align with your experience and bridging relevant skill gaps.",
      "✅ Building a practical portfolio through solid group and individual project reviews.",
      "✅ Having your resume professionally rewritten and your LinkedIn profile optimized.",
      "✅ Preparing for interviews using our Big Tech Interview Blueprint and live coaching clinics.",
      "✅ Receiving direct mentorship and career guidance from Temi.",
      "**The Data Privacy Career Accelerator** is designed to help you move from passive learning to purposeful preparation, with personalized guidance throughout your career transition.",
      "The goal isn't simply to learn privacy terminology.",
      "**It's to develop the capability and confidence to demonstrate what you know.**",
      consult] },
    { key: "Post 5 – 5 Days After", subject: "Companies Are Hiring Privacy Professionals. Are You Ready? 🚀", body: [
      `Hi ${FIRST},`, "**Have you seen the privacy opportunities companies are recruiting for?**",
      "Organizations are looking for professionals who can manage privacy risks, support compliance programs, and help protect personal data.",
      "Some privacy roles offer salaries in the **$120K–$250K range**, depending on experience and location.",
      "**Don't just take our word for it. Explore these opportunities on LinkedIn:**",
      `💼 [View Data Privacy Job Opportunites Here](${JOBS})`,
      "Now ask yourself:",
      "**If you found your dream privacy role today, would your resume, practical portfolio, and interview preparation make you a competitive candidate?**",
      "That's the gap our **Data Privacy Career Accelerator** is designed to help you close.",
      "Through personalized role matching, targeted training, done-for-you resume and LinkedIn transformation, solid portfolio-building project reviews, and expert interview coaching, we help you strengthen your capabilities and professional positioning.",
      "**The opportunities are worth exploring. The question is how prepared you are to pursue them.**",
      consult,
      "**Don't just admire the opportunities. Start preparing to compete for them.**"] },
  ];

  return emails.map((e) => ({
    name: `${webinar.monthDay} Webinar – ${e.key}`,
    subject: e.subject,
    htmlContent: wrapEmail(e.body),
    sendAt: new Date(webinar.start.getTime() + emailOffsets[e.key]),
  }));
}

export const smsSender = "DataVerse";
const STOP = "Reply STOP to opt out";
const SMS_EVENT_NAME = "How to Start a High Paying Privacy Career Without Coding or Starting Over";
const SMS_TIME = "12:00 PM ET (9:00 AM PT)";

export type ScheduledSms = { name: string; content: string; sendAt: Date };

/**
 * The SMS reminders for one session, named like "Dec 5 SMS – 4 Days To Go". They go only to
 * contacts with an SMS number, which the site saves only when the consent box is ticked.
 * No "6 hours to go" text: 6 AM ET is 3 AM PT, inside SMS quiet hours.
 */
export function webinarSms(webinar: Webinar): ScheduledSms[] {
  const date = webinar.dateLong;
  const texts: [string, number, string][] = [
    ["4 Days To Go", -4 * day,
      `Hi ${FIRST},\nHere's a reminder that ${SMS_EVENT_NAME} is ${date} at ${SMS_TIME}. Join here: ${ZOOM}\nSee you !\n${STOP}`],
    ["2 Days To Go", -2 * day,
      `Hi ${FIRST},\n2 days until your tech transition plan takes off! Don't miss the webinar session on how to start a high paying privacy career without coding or starting over on ${date} by ${SMS_TIME}\nSee you !\n${STOP}`],
    ["24 Hours Before", -1 * day,
      `24 hrs until we go live.\nTemi is breaking down the exact answer that got a "yes" for a ~$1M Netflix role + we're doing live role-plays (with gift cards for top winners). Success leaves clues - don't miss the room tomorrow. Join here: ${ZOOM}\n${STOP}`],
    ["1 Hour", -1 * hour,
      `We start in 1 hour! Ready to explore tech without starting your career over? Grab a notebook and join us. Join here: ${ZOOM}\n${STOP}`],
    ["Live", 0,
      `We're LIVE, Join Temi now for "How to Start a High Paying Privacy Career Without Coding or Starting over." Your next career move starts with knowing your options: Join here: ${ZOOM}\n${STOP}`],
    ["20 Minutes In", 20 * minute,
      `We're 20 minutes in! It's not too late to jump on board and learn how to transition into a high-paying privacy career. Join here: ${ZOOM}\n${STOP}`],
  ];
  return texts.map(([key, offset, content]) => ({
    name: `${webinar.monthDay} SMS – ${key}`,
    content,
    sendAt: new Date(webinar.start.getTime() + offset),
  }));
}
