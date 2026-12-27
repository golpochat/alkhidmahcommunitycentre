import { PrayerTimesWidget } from "@/components/home/prayer-times-widget";
import { getSiteBranding } from "@/lib/site-branding";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const branding = await getSiteBranding();
  return <PrayerTimesWidget siteName={branding.siteName} />;
}
