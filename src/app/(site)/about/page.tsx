import { Award } from "lucide-react";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { PageHero } from "@/components/layout/page-hero";
import { AboutValuesSection } from "@/components/about/about-values-section";
import { getAboutPageContent } from "@/lib/about-content";
import { getSiteBranding } from "@/lib/site-branding";
import { IMAGES } from "@/lib/images";
import { createPageMetadata } from "@/lib/metadata";

export async function generateMetadata() {
  const branding = await getSiteBranding();
  return await createPageMetadata(
    "About Us",
    `Learn about ${branding.siteName}'s mission and history serving the Muslim community of Clondalkin.`,
  );
}

function StoryDescription({ text }: { text: string }) {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <div className="space-y-4 text-muted-foreground">
      {paragraphs.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </div>
  );
}

function StoryImage({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="image-frame-card relative aspect-video overflow-hidden rounded-lg">
      <Image
        src={src}
        alt={alt}
        fill
        className="object-cover brightness-105"
        sizes="(max-width: 1024px) 100vw, 50vw"
      />
    </div>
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
        image={IMAGES.heroes.about}
        imageAlt={`${branding.siteName} masjid`}
      />

      <section className="section-padding">
        <div
          className={
            content.missionImageUrl
              ? "section-container grid gap-12 lg:grid-cols-2 lg:items-center"
              : "section-container"
          }
        >
          <div className={content.missionImageUrl ? undefined : "max-w-3xl"}>
            <h2 className="heading-section mb-6">{content.missionTitle}</h2>
            <StoryDescription text={content.missionDescription} />
          </div>
          {content.missionImageUrl ? (
            <StoryImage
              src={content.missionImageUrl}
              alt={`${branding.siteName} community gathering`}
            />
          ) : null}
        </div>
      </section>

      <section className="section-padding bg-secondary/30">
        <div className="section-container">
          <div
            className={
              content.historyImageUrl
                ? "grid gap-12 lg:grid-cols-2 lg:items-center"
                : undefined
            }
          >
            <div className={content.historyImageUrl ? undefined : "max-w-3xl"}>
              <h2 className="heading-section mb-6">{content.historyTitle}</h2>
              <StoryDescription text={content.historyDescription} />
            </div>
            {content.historyImageUrl ? (
              <StoryImage
                src={content.historyImageUrl}
                alt={`${branding.siteName} history`}
              />
            ) : null}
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
                <p className="text-xs text-gold">
                  Established {content.establishedDate}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {content.valuesVisible ? <AboutValuesSection values={content.values} /> : null}
    </>
  );
}
