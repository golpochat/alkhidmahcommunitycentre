"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PrivacyConsentField } from "@/components/legal/privacy-consent-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { nikahEnquirySchema, type NikahEnquiryFormValues } from "@/lib/validations";
import { cn } from "@/lib/utils";

export function NikahEnquiryForm() {
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<NikahEnquiryFormValues>({
    resolver: zodResolver(nikahEnquirySchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      preferredDate: "",
      message: "",
      privacyConsent: false,
    },
  });

  async function onSubmit(data: NikahEnquiryFormValues) {
    setSubmitting(true);
    setSubmitted(false);

    try {
      const response = await fetch("/api/nikah", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to send enquiry");
      }

      setSubmitted(true);
      toast.success("Enquiry sent");
      reset();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to send enquiry. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="card-mosque contact-form-card">
      <CardHeader>
        <CardTitle className="font-heading">Nikah enquiry</CardTitle>
      </CardHeader>
      <CardContent>
        {submitted && (
          <div className="contact-success-banner mb-6 flex items-start gap-3 rounded-lg border border-gold/30 bg-gold/10 p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
            <p className="font-medium text-gold">Enquiry sent</p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="nikah-name" className="contact-form-label">
                Name
              </Label>
              <Input
                id="nikah-name"
                {...register("name")}
                aria-invalid={Boolean(errors.name)}
                className={cn("contact-form-input", errors.name && "contact-form-input-error")}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="nikah-email" className="contact-form-label">
                Email
              </Label>
              <Input
                id="nikah-email"
                type="email"
                {...register("email")}
                aria-invalid={Boolean(errors.email)}
                className={cn("contact-form-input", errors.email && "contact-form-input-error")}
              />
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="nikah-phone" className="contact-form-label">
                Phone (optional)
              </Label>
              <Input
                id="nikah-phone"
                {...register("phone")}
                aria-invalid={Boolean(errors.phone)}
                className={cn("contact-form-input", errors.phone && "contact-form-input-error")}
              />
              {errors.phone && (
                <p className="text-sm text-destructive">{errors.phone.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="nikah-date" className="contact-form-label">
                Preferred date (optional)
              </Label>
              <Input
                id="nikah-date"
                type="date"
                {...register("preferredDate")}
                className="contact-form-input"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="nikah-message" className="contact-form-label">
              Message
            </Label>
            <Textarea
              id="nikah-message"
              {...register("message")}
              rows={5}
              aria-invalid={Boolean(errors.message)}
              className={cn("contact-form-input", errors.message && "contact-form-input-error")}
            />
            {errors.message && (
              <p className="text-sm text-destructive">{errors.message.message}</p>
            )}
          </div>

          <Controller
            name="privacyConsent"
            control={control}
            render={({ field }) => (
              <PrivacyConsentField
                checked={Boolean(field.value)}
                onCheckedChange={field.onChange}
                error={errors.privacyConsent?.message}
              />
            )}
          />

          <Button type="submit" className="btn-gold w-full" disabled={submitting}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Send enquiry
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
