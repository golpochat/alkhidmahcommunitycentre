import { ClassesPageContent } from "@/components/classes/classes-page-content";
import {
  getEducationPageContent,
  getPublishedEducationTeachers,
} from "@/lib/education-content";
import { getAllClasses } from "@/lib/queries";
import { createPageMetadata } from "@/lib/metadata";
import { getSiteBranding } from "@/lib/site-branding";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const branding = await getSiteBranding();
  return createPageMetadata(
    "Education",
    `Qur'an and Islamic education programmes for all ages at ${branding.siteName}.`,
  );
}

export default async function EducationPage() {
  const [classes, educationContent] = await Promise.all([
    getAllClasses(),
    getEducationPageContent(),
  ]);
  const publishedTeachers = getPublishedEducationTeachers(educationContent.teachers);

  return (
    <ClassesPageContent
      classes={classes}
      teachers={publishedTeachers}
      teachersVisible={educationContent.teachersVisible}
    />
  );
}
