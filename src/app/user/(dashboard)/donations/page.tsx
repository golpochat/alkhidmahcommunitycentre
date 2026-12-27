import { UserDonationsList } from "@/components/user/user-donations-list";
import { ButtonLink } from "@/components/ui/button-link";

export default function UserDonationsPage() {
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <h1 className="sr-only">My Donations</h1>
        <ButtonLink href="/donations" className="btn-gold">
          Make a donation
        </ButtonLink>
      </div>
      <UserDonationsList />
    </div>
  );
}
