import { UserRegistrationsList } from "@/components/user/user-registrations-list";

export default function UserRegistrationsPage() {
  return (
    <div>
      <h1 className="sr-only">My Registrations</h1>
      <UserRegistrationsList />
    </div>
  );
}
