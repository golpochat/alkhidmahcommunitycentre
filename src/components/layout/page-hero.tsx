import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface PageHeroProps {
  badge: string;
  title: string;
  description?: string;
  image?: string;
  imageAlt?: string;
  imageClassName?: string;
  className?: string;
}

export function PageHero({
  badge,
  title,
  description,
  image,
  imageAlt,
  imageClassName,
  className,
}: PageHeroProps) {
  if (image) {
    return (
      <section
        className={cn(
          "relative flex min-h-[21vh] items-end overflow-hidden md:min-h-[24vh]",
          className
        )}
      >
        <div className="image-frame image-frame-hero absolute inset-0">
          <Image
            src={image}
            alt={imageAlt ?? title}
            fill
            priority
            className={cn("object-cover brightness-105", imageClassName)}
            sizes="100vw"
          />
        </div>
        <div className="section-container relative z-10 py-4 md:py-5">
          <Badge variant="outline" className="mb-2 border-gold text-gold">
            {badge}
          </Badge>
          <h1 className="max-w-4xl text-balance font-heading text-2xl font-bold tracking-tight text-white md:text-3xl lg:text-4xl">
            {title}
          </h1>
          {description ? (
            <p className="mt-2 max-w-3xl text-sm text-neutral-200 md:text-base">
              {description}
            </p>
          ) : null}
        </div>
      </section>
    );
  }

  return (
    <section className={cn("bg-secondary/30 py-8 md:py-10", className)}>
      <div className="section-container">
        <Badge variant="outline" className="mb-2 border-gold text-gold">
          {badge}
        </Badge>
        <h1 className="font-heading text-2xl font-bold tracking-tight md:text-3xl lg:text-4xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground md:text-base">
            {description}
          </p>
        ) : null}
      </div>
    </section>
  );
}
