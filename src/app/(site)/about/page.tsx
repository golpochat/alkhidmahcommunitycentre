import { Award } from "lucide-react";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { PageHero } from "@/components/layout/page-hero";
import { AboutValuesSection } from "@/components/about/about-values-section";
import { getAboutPageContent } from "@/lib/about-content";
import { ESTABLISHED_DATE } from "@/lib/constants";
import { getSiteBranding } from "@/lib/site-branding";
import { IMAGES } from "@/lib/images";
import { createPageMetadata } from "@/lib/metadata";

export async function generateMetadata() {
  const branding = await getSiteBranding();
  return createPageMetadata(
    "About Us",
    `Learn about ${branding.siteName}'s mission and history serving the Muslim community of Clondalkin.`,
  );
}

export default async function AboutPage() {
  const [content, branding] = await Promise.all([
    getAboutPageContent(),
    getSiteBranding(),
  ]);

  return (
    <>
      <PageHero
        badge="About Us"
        title={`About ${branding.siteName}`}
        description={`${branding.siteName} has been a cornerstone of the Muslim community in Clondalkin since ${ESTABLISHED_DATE}, providing a spiritual home for worship, learning, and charitable service.`}
        image={IMAGES.heroes.about}
        imageAlt={`${branding.siteName} masjid`}
      />

      <section className="section-padding">
        <div className="section-container grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="heading-section mb-6">Our Mission</h2>
            <p className="mb-4 text-muted-foreground">
              To serve the Muslim community of Clondalkin by providing a centre
              for the five daily prayers, Jumu&apos;ah, Islamic education, and
              charitable outreach — while fostering understanding and good
              relations with our neighbours.
            </p>
            <p className="text-muted-foreground">
              We strive to nurture faith, knowledge, and compassion in every
              member of our community, from the youngest child learning their
              first surah to elders sharing wisdom and experience.
            </p>
          </div>
          <div className="image-frame-card relative aspect-video overflow-hidden rounded-lg">
            <Image
              src={IMAGES.communityGathering}
              alt={`${branding.siteName} community gathering`}
              fill
              className="object-cover brightness-105"
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </div>
        </div>
      </section>

      <section className="section-padding bg-secondary/30">
        <div className="section-container">
          <h2 className="heading-section mb-6">Our History</h2>
          <div className="max-w-3xl space-y-4 text-muted-foreground">
            <p>
              Established on {ESTABLISHED_DATE} by a group of dedicated community
              members, Al Khidmah began as a small prayer space serving a handful
              of families in Clondalkin. Through the generosity of donors and
              volunteers, we expanded into a full community centre.
            </p>
            <p>
              Today, we serve hundreds of families with daily prayers, weekend
              Quran classes, youth programmes, Ramadan iftars, and charitable
              initiatives. Our registered charity status ensures transparency
              and accountability in all our financial operations.
            </p>
          </div>

          <Card className="mt-8 max-w-lg border-gold/30 bg-gold/5">
            <CardContent className="flex items-center gap-4 p-6">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gold">
                <Award className="h-8 w-8 text-mosque-black" />
              </div>
              <div>
                <p className="font-heading text-lg font-semibold">
                  Registered Charity
                </p>
                <p className="text-sm text-muted-foreground">
                  Registered charity number: {branding.charityNumber}
                </p>
                {branding.companyNumber ? (
                  <p className="text-sm text-muted-foreground">
                    Company registration number: {branding.companyNumber}
                  </p>
                ) : null}
                <p className="text-xs text-gold">Established {ESTABLISHED_DATE}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {content.valuesVisible ? <AboutValuesSection values={content.values} /> : null}
    </>
  );
}
