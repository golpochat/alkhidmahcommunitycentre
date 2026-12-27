import { GalleryPageContent } from "@/components/gallery/gallery-page-content";
import { getAllGallery } from "@/lib/queries";
import { createPageMetadata } from "@/lib/metadata";
import { getSiteBranding } from "@/lib/site-branding";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const branding = await getSiteBranding();
  return createPageMetadata(
    "Gallery",
    `Browse photos from prayer, events, and community life at ${branding.siteName}.`,
  );
}

export default async function GalleryPage() {
  const images = await getAllGallery();
  return <GalleryPageContent images={images} />;
}
