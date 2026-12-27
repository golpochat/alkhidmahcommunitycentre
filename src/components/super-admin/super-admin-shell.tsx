import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { SUPER_ADMIN_PAGE_TITLES } from "@/lib/dashboard-titles";

interface SuperAdminShellProps {
  children: React.ReactNode;
  email: string;
  name?: string | null;
  siteName: string;
  copyrightText: string;
}

export function SuperAdminShell({
  children,
  email,
  name,
  siteName,
  copyrightText,
}: SuperAdminShellProps) {
  return (
    <DashboardShell
      email={email}
      name={name}
      profilePath="/super-admin/profile"
      pageTitles={SUPER_ADMIN_PAGE_TITLES}
      defaultTitle="Super Admin"
      basePath="/super-admin"
      siteName={siteName}
      copyrightText={copyrightText}
    >
      {children}
    </DashboardShell>
  );
}
