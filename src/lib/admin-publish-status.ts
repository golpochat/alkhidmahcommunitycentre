import "server-only";

import { db } from "@/lib/db";
import { getActiveRamadanYear, listRamadanTimetable } from "@/lib/ramadan-timetable";
import { getSavedRamadanPdfPath } from "@/lib/ramadan-pdf-storage";

export interface PublishStatusRow {
  key: string;
  label: string;
  published: number;
  unpublished: number;
  adminHref: string;
  detail?: string;
}

export interface PublishStatusOverview {
  rows: PublishStatusRow[];
  totalPublished: number;
  totalUnpublished: number;
  hasUnpublishedContent: boolean;
}

export async function getPublishStatusOverview(): Promise<PublishStatusOverview> {
  const [
    eventsPublished,
    eventsUnpublished,
    classesPublished,
    classesUnpublished,
    albumsPublished,
    albumsUnpublished,
    categoriesPublished,
    categoriesUnpublished,
    ramadanYear,
    ramadanPdfPath,
  ] = await Promise.all([
    db.event.count({ where: { published: true } }),
    db.event.count({ where: { published: false } }),
    db.class.count({ where: { published: true } }),
    db.class.count({ where: { published: false } }),
    db.galleryAlbum.count({ where: { published: true } }),
    db.galleryAlbum.count({ where: { published: false } }),
    db.donationCategory.count({ where: { isActive: true } }),
    db.donationCategory.count({ where: { isActive: false } }),
    getActiveRamadanYear(),
    getSavedRamadanPdfPath(),
  ]);

  const ramadanRows = ramadanYear ? await listRamadanTimetable(ramadanYear) : [];
  const ramadanPdfReady = Boolean(ramadanPdfPath) && ramadanRows.length > 0;
  const ramadanPublished = ramadanPdfReady ? 1 : 0;
  const ramadanUnpublished = ramadanPdfReady ? 0 : 1;
  const ramadanDetail = ramadanPdfReady
    ? ramadanYear
      ? `Ramadan ${ramadanYear} PDF ready`
      : "Ramadan timetable PDF ready"
    : "Ramadan timetable PDF not generated yet";

  const rows: PublishStatusRow[] = [
    {
      key: "events",
      label: "Events",
      published: eventsPublished,
      unpublished: eventsUnpublished,
      adminHref: "/admin/events",
    },
    {
      key: "education",
      label: "Education programmes",
      published: classesPublished,
      unpublished: classesUnpublished,
      adminHref: "/admin/education",
    },
    {
      key: "gallery",
      label: "Gallery albums",
      published: albumsPublished,
      unpublished: albumsUnpublished,
      adminHref: "/admin/gallery",
    },
    {
      key: "donation-categories",
      label: "Donation categories",
      published: categoriesPublished,
      unpublished: categoriesUnpublished,
      adminHref: "/admin/donations",
    },
    {
      key: "ramadan-timetable",
      label: "Ramadan timetable PDF",
      published: ramadanPublished,
      unpublished: ramadanUnpublished,
      adminHref: "/admin/special-prayers",
      detail: ramadanDetail,
    },
  ];

  const totalPublished = rows.reduce((sum, row) => sum + row.published, 0);
  const totalUnpublished = rows.reduce((sum, row) => sum + row.unpublished, 0);

  return {
    rows,
    totalPublished,
    totalUnpublished,
    hasUnpublishedContent: totalUnpublished > 0,
  };
}
