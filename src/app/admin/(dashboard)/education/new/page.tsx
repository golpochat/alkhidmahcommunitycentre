import { Card, CardContent } from "@/components/ui/card";
import { ClassForm } from "@/components/admin/class-form";
import { EDUCATION_NAV_LABEL } from "@/lib/constants";

export default function AdminNewEducationPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="sr-only">Create {EDUCATION_NAV_LABEL} Programme</h1>
      <Card>
        <CardContent>
          <ClassForm mode="create" />
        </CardContent>
      </Card>
    </div>
  );
}
