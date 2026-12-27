import { AuthBranding } from "@/components/auth/auth-branding";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <AuthBranding>
      <ForgotPasswordForm />
    </AuthBranding>
  );
}
