import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { AuthBranding } from "@/components/auth/auth-branding";
import { AuthPageShell } from "@/components/auth/auth-page-shell";
import { VerifyEmailPageContent } from "@/components/auth/verify-email-page-content";

export default function VerifyEmailPage() {
  return (
    <AuthBranding>
      <Suspense
        fallback={
          <AuthPageShell>
            <Loader2 className="h-8 w-8 animate-spin text-gold" />
          </AuthPageShell>
        }
      >
        <VerifyEmailPageContent />
      </Suspense>
    </AuthBranding>
  );
}
