import { Suspense } from "react";
import { AuthBranding } from "@/components/auth/auth-branding";
import { AuthPageShell } from "@/components/auth/auth-page-shell";
import { AcceptInvitationForm } from "@/components/auth/accept-invitation-form";

export default function AcceptInvitationPage() {
  return (
    <AuthBranding>
      <Suspense
        fallback={
          <AuthPageShell>
            <p className="text-muted-foreground">Loading invitation…</p>
          </AuthPageShell>
        }
      >
        <AcceptInvitationForm />
      </Suspense>
    </AuthBranding>
  );
}
