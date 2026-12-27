import { SiteBrandingProvider } from "@/components/layout/site-branding-context";
import { getSiteBranding } from "@/lib/site-branding";

export async function AuthBranding({
  children,
}: {
  children: React.ReactNode;
}) {
  const branding = await getSiteBranding();

  return (
    <SiteBrandingProvider
      value={{ siteName: branding.siteName, logoPath: branding.logoPath }}
    >
      {children}
    </SiteBrandingProvider>
  );
}
