import { BookOpen, Calendar, HeartHandshake, Users } from "lucide-react";
import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardContent } from "@/components/ui/card";
import { PageHero } from "@/components/layout/page-hero";
import {
  EDUCATION_PATH,
  EVENTS_PATH,
  NIKAH_PATH,
} from "@/lib/constants";
import { IMAGES } from "@/lib/images";

const SERVICE_CARDS = [
  {
    href: EDUCATION_PATH,
    title: "Education",
    description:
      "Qur'an classes for adult men and women, Madrasa, and Islamic education programmes.",
    action: "View programmes",
    icon: BookOpen,
  },
  {
    href: EVENTS_PATH,
    title: "Events",
    description:
      "Iftar gatherings, lectures, mahfil, workshops, and other dated community programmes.",
    action: "View events",
    icon: Calendar,
  },
  {
    href: NIKAH_PATH,
    title: "Nikah",
    description:
      "Nikah services for the community. Contact us to discuss arrangements.",
    action: "View Nikah services",
    icon: HeartHandshake,
  },
  {
    href: "/donations",
    title: "Community programmes",
    description:
      "Iftar support, Ramadan programmes, and other ongoing community work.",
    action: "Support programmes",
    icon: Users,
  },
] as const;

export function ServicesPageContent() {
  return (
    <>
      <PageHero
        badge="Services"
        title="Our Services"
        description="Education, events, Nikah, and community programmes for Clondalkin and surrounding areas."
        image={IMAGES.heroes.services}
        imageAlt="Al Khidmah Community Centre"
      />

      <section className="section-padding">
        <div className="section-container grid gap-6 sm:grid-cols-2">
          {SERVICE_CARDS.map((service) => {
            const Icon = service.icon;

            return (
              <Card key={service.title} className="card-mosque h-full">
                <CardContent className="flex h-full flex-col gap-4 pt-6">
                  <div className="about-value-icon-box">
                    <Icon className="about-value-fallback-icon" />
                  </div>
                  <h2 className="font-heading text-xl font-semibold">
                    {service.title}
                  </h2>
                  <p className="flex-1 text-sm text-muted-foreground">
                    {service.description}
                  </p>
                  <ButtonLink href={service.href} className="btn-gold w-full">
                    {service.action}
                  </ButtonLink>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </>
  );
}
