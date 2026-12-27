"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PrivacyConsentField } from "@/components/legal/privacy-consent-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  eventRegistrationSchema,
  type EventRegistrationFormValues,
} from "@/lib/validations";

interface EventRegistrationFormProps {
  eventId: string;
  eventTitle: string;
}

export function EventRegistrationForm({
  eventId,
  eventTitle,
}: EventRegistrationFormProps) {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<EventRegistrationFormValues>({
    resolver: zodResolver(eventRegistrationSchema),
    defaultValues: {
      eventId,
      name: "",
      email: "",
      phone: "",
      notes: "",
      privacyConsent: false,
    },
  });

  async function onSubmit(values: EventRegistrationFormValues) {
    setSubmitting(true);
    try {
      const response = await fetch("/api/event-registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Registration failed");
      }

      toast.success(`Registration submitted for ${eventTitle}`);
      reset({
        eventId,
        name: "",
        email: "",
        phone: "",
        notes: "",
        privacyConsent: false,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Registration failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <input type="hidden" {...register("eventId")} />

      <div className="space-y-2">
        <Label htmlFor={`event-name-${eventId}`}>Full Name</Label>
        <Input id={`event-name-${eventId}`} {...register("name")} />
        {errors.name && (
          <p className="text-sm text-destructive">{errors.name.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor={`event-email-${eventId}`}>Email</Label>
        <Input
          id={`event-email-${eventId}`}
          type="email"
          {...register("email")}
        />
        {errors.email && (
          <p className="text-sm text-destructive">{errors.email.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor={`event-phone-${eventId}`}>Phone (optional)</Label>
        <Input id={`event-phone-${eventId}`} {...register("phone")} />
        {errors.phone && (
          <p className="text-sm text-destructive">{errors.phone.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor={`event-notes-${eventId}`}>Notes (optional)</Label>
        <Textarea
          id={`event-notes-${eventId}`}
          rows={4}
          {...register("notes")}
        />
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
        Submit Registration
      </Button>
    </form>
  );
}
