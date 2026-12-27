import { ServicesPageContent } from "@/components/services/services-page-content";
import { createPageMetadata } from "@/lib/metadata";
import { getSiteBranding } from "@/lib/site-branding";

export async function generateMetadata() {
  const branding = await getSiteBranding();
  return createPageMetadata(
    "Services",
    `Education, events, Nikah, and community programmes at ${branding.siteName}.`,
  );
}

export default function ServicesPage() {
  return <ServicesPageContent />;
}
