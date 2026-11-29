import { LandingPage } from "@/components/sites/dataverse/landing-page";
import { nextWebinar } from "@/lib/webinar";

// The page is rebuilt at most every 5 minutes, so the date and countdown move to the next
// Saturday on their own once a session ends (no redeploy needed).
export const revalidate = 300;

export default function Home() {
  const { start, dateLong, dateShort } = nextWebinar();
  return <LandingPage webinar={{ startIso: start.toISOString(), dateLong, dateShort }} />;
}
