import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { AuthBranding } from "@/components/auth/auth-branding";
import { AuthPageShell } from "@/components/auth/auth-page-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export default function ResetPasswordPage() {
  return (
    <AuthBranding>
      <Suspense
        fallback={
          <AuthPageShell>
            <Loader2 className="h-8 w-8 animate-spin text-gold" />
          </AuthPageShell>
        }
      >
        <ResetPasswordForm />
      </Suspense>
    </AuthBranding>
  );
}
