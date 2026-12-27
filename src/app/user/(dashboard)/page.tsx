import { ButtonLink } from "@/components/ui/button-link";

export default function UserDashboardPage() {
  return (
    <div>
      <h1 className="sr-only">Dashboard</h1>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-border p-6">
          <h2 className="font-heading text-lg font-semibold">My Donations</h2>
          <ButtonLink href="/user/donations" variant="outline" className="mt-4">
            View donations
          </ButtonLink>
        </div>

        <div className="rounded-lg border border-border p-6">
          <h2 className="font-heading text-lg font-semibold">My Registrations</h2>
          <ButtonLink href="/user/registrations" variant="outline" className="mt-4">
            View registrations
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
