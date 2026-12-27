"use client";

import Image from "next/image";
import Link from "next/link";
import { usePublicSiteBranding } from "@/components/layout/site-branding-context";
import { LOGO_PATH, withBrandAssetVersion } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface SiteLogoProps {
  className?: string;
  variant?: "navbar" | "footer" | "compact";
  link?: boolean;
  logoPath?: string;
}

const footerSizeClasses = "h-16 w-auto md:h-[4.5rem]";

function isHeaderVariant(variant: SiteLogoProps["variant"]) {
  return variant === "navbar" || variant === "compact";
}

export function SiteLogo({
  className,
  variant = "navbar",
  link = true,
  logoPath = LOGO_PATH,
}: SiteLogoProps) {
  const { siteName } = usePublicSiteBranding();
  const headerLogo = isHeaderVariant(variant);

  const image = (
    <Image
      src={withBrandAssetVersion(logoPath)}
      alt={siteName}
      width={753}
      height={504}
      className={cn(headerLogo ? "header-logo-image" : footerSizeClasses, className)}
      priority={variant === "navbar"}
    />
  );

  if (link) {
    return (
      <Link
        href="/"
        className={cn(
          headerLogo && "header-logo",
          "inline-flex shrink-0 items-center"
        )}
      >
        {image}
      </Link>
    );
  }

  if (headerLogo) {
    return <div className={cn("header-logo", className)}>{image}</div>;
  }

  return image;
}
