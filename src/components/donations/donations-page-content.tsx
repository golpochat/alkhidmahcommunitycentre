"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DonationCategoryCard } from "@/components/donations/donation-category-card";
import { DonationForm } from "@/components/donations/donation-form";
import { PageHero } from "@/components/layout/page-hero";
import type { PublicDonationCategory } from "@/lib/donations";
import { IMAGES } from "@/lib/images";
import type { DonationPaymentOptions } from "@/lib/payment-settings";
import { isDonationCategory } from "@/lib/donations";

interface DonationsPageContentProps {
  categories: PublicDonationCategory[];
  initialCategory?: string;
  paymentOptions: DonationPaymentOptions;
  fitrahRateCents: number;
  defaultDonorEmail?: string;
  defaultDonorName?: string;
}

export function DonationsPageContent({
  categories,
  initialCategory,
  paymentOptions,
  fitrahRateCents,
  defaultDonorEmail,
  defaultDonorName,
}: DonationsPageContentProps) {
  const defaultCategory =
    initialCategory && isDonationCategory(initialCategory, categories)
      ? initialCategory
      : categories[0]?.slug ?? "";

  const [selectedCategory, setSelectedCategory] = useState(defaultCategory);
  const [checkoutOpen, setCheckoutOpen] = useState(
    Boolean(initialCategory && isDonationCategory(initialCategory, categories))
  );

  function handleCategorySelect(slug: string) {
    if (!isDonationCategory(slug, categories)) return;
    setSelectedCategory(slug);
    setCheckoutOpen(true);
  }

  const selectedCategoryName =
    categories.find((item) => item.slug === selectedCategory)?.name ?? "Donation";

  return (
    <>
      <PageHero
        badge="Donate"
        title="Support Your Mosque"
        image={IMAGES.heroes.donations}
        imageAlt="Charity food and Qur'an in the mosque hall"
        imageClassName="object-[center_60%]"
      />

      <section className="section-padding">
        <div className="section-container">
          {categories.length === 0 ? (
            <p className="text-center text-muted-foreground">
              No donation categories available.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((category) => (
                <DonationCategoryCard
                  key={category.slug}
                  id={category.slug}
                  title={category.name}
                  description={category.description}
                  selected={selectedCategory === category.slug && checkoutOpen}
                  onSelect={handleCategorySelect}
                />
              ))}
            </div>
          )}
        </div>

        <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
          <DialogContent className="donation-checkout-dialog flex max-h-[min(90vh,44rem)] overflow-hidden sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-heading text-lg">
                {selectedCategoryName}
              </DialogTitle>
            </DialogHeader>
            {selectedCategory ? (
              <DonationForm
                key={selectedCategory}
                category={selectedCategory}
                donationCurrency={paymentOptions.donationCurrency}
                stripeEnabled={paymentOptions.stripeEnabled}
                stripePublishableKey={paymentOptions.stripePublishableKey}
                stripeFee={paymentOptions.stripeFee}
                paypalEnabled={paymentOptions.paypalEnabled}
                paypalFee={paymentOptions.paypalFee}
                bankTransferEnabled={paymentOptions.bankTransferEnabled}
                bankTransfer={paymentOptions.bankTransfer}
                fitrahRateCents={fitrahRateCents}
                defaultDonorEmail={defaultDonorEmail}
                defaultDonorName={defaultDonorName}
                onError={(message) => {
                  toast.error(message);
                }}
              />
            ) : null}
          </DialogContent>
        </Dialog>
      </section>
    </>
  );
}
