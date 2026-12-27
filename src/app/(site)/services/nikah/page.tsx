import { NikahPageContent } from "@/components/services/nikah-page-content";
import { createPageMetadata } from "@/lib/metadata";
import { getSiteContactSettings } from "@/lib/site-contact-settings";

export async function generateMetadata() {
  const site = await getSiteContactSettings();

  return await createPageMetadata(
    "Nikah Services",
    `Nikah services at ${site.siteName}. Send an enquiry to discuss arrangements.`
  );
}

export default async function NikahPage() {
  const site = await getSiteContactSettings();
  return <NikahPageContent site={site} />;
}
