import { buttonVariants } from "@/components/ui/button";
import { PageHero } from "@/components/layout/page-hero";
import { NikahEnquiryForm } from "@/components/services/nikah-enquiry-form";
import { IMAGES } from "@/lib/images";
import type { SiteContactSettings } from "@/lib/site-contact-settings";
import { buildMailtoHref, buildTelHref } from "@/lib/site-contact-settings";
import { cn } from "@/lib/utils";

interface NikahPageContentProps {
  site: SiteContactSettings;
}

export function NikahPageContent({ site }: NikahPageContentProps) {
  const phoneHref = buildTelHref(site.phone);
  const emailHref = buildMailtoHref(site.email);

  return (
    <>
      <PageHero
        badge="Nikah"
        title="Nikah Services"
        description="Nikah services for the community. Send an enquiry to discuss arrangements."
        image={IMAGES.heroes.nikah}
        imageAlt="Al Khidmah Community Centre"
      />

      <section className="section-padding">
        <div className="section-container grid gap-8 lg:grid-cols-[1fr_1.1fr]">
          <div className="space-y-6">
            <p className="text-muted-foreground">
              Al Khidmah Community Centre offers Nikah services. Please send an
              enquiry with your details. We will reply with the next steps.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row">
              {phoneHref ? (
                <a
                  href={phoneHref}
                  className={cn(buttonVariants({ variant: "outline" }))}
                >
                  Call {site.phone}
                </a>
              ) : null}
              {emailHref ? (
                <a
                  href={emailHref}
                  className={cn(buttonVariants({ variant: "outline" }))}
                >
                  Email {site.email}
                </a>
              ) : null}
            </div>
          </div>

          <NikahEnquiryForm />
        </div>
      </section>
    </>
  );
}
