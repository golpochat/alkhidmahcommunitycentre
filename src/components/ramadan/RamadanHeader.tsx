"use client";

import Image from "next/image";
import {
  formatRamadanArabicSubtitle,
  formatRamadanTimetableTitle,
} from "@/lib/ramadan-format";
import { CONTACT, LOGO_PATH, SITE_NAME, SITE_URL, withBrandAssetVersion } from "@/lib/constants";

interface RamadanHeaderProps {
  year: number;
  startDate: string;
  endDate: string;
  hijriYear?: number | null;
  logoUrl?: string;
  siteName?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
}

export function RamadanHeader({
  year,
  hijriYear,
  logoUrl = LOGO_PATH,
  siteName = SITE_NAME,
  address = CONTACT.address,
  phone = CONTACT.phone,
  email = CONTACT.email,
  website = SITE_URL,
}: RamadanHeaderProps) {
  return (
    <header className="ramadan-header">
      <div className="ramadan-header-logo-wrap">
        <Image
          src={withBrandAssetVersion(logoUrl)}
          alt={siteName}
          width={96}
          height={64}
          className="ramadan-header-logo"
        />
      </div>
      <div className="ramadan-header-contact">
        <p>{address}</p>
        <p>
          {phone} · {email}
        </p>
        <p>{website.replace(/^https?:\/\//, "")}</p>
      </div>
      <div className="ramadan-header-copy">
        <h2 className="ramadan-header-title">{formatRamadanTimetableTitle(year)}</h2>
        <p className="ramadan-header-arabic">{formatRamadanArabicSubtitle(hijriYear)}</p>
      </div>
      <div className="ramadan-header-divider" />
    </header>
  );
}

export { RamadanHeader as RamadanTimetableHeader };
