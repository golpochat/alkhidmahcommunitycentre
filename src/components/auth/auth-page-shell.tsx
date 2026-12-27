"use client";

import Link from "next/link";
import { SiteLogo } from "@/components/layout/site-logo";
import { usePublicSiteBranding } from "@/components/layout/site-branding-context";

export function AuthPageShell({ children }: { children: React.ReactNode }) {
  const { siteName } = usePublicSiteBranding();

  return (
    <div className="auth-page-shell">
      <div className="auth-page-stack">
        <Link href="/" className="auth-page-brand" aria-label={`${siteName} home`}>
          <SiteLogo variant="compact" link={false} />
          <span className="auth-page-brand-name">{siteName}</span>
        </Link>
        {children}
        <Link href="/" className="auth-page-home-link">
          Back to home
        </Link>
      </div>
    </div>
  );
}
