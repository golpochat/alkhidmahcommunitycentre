import { ContactPageContent } from "@/components/contact/contact-page-content";
import { createPageMetadata } from "@/lib/metadata";
import { getSiteContactSettings } from "@/lib/site-contact-settings";

export async function generateMetadata() {
  const site = await getSiteContactSettings();

  return await createPageMetadata(
    "Contact",
    `Contact ${site.siteName} — address, phone, email, and contact form.`
  );
}

export default async function ContactPage({
  searchParams,
}: {
  searchParams: { topic?: string };
}) {
  const site = await getSiteContactSettings();
  const defaultSubject =
    searchParams.topic === "nikah" ? "Nikah enquiry" : undefined;

  return <ContactPageContent site={site} defaultSubject={defaultSubject} />;
}
