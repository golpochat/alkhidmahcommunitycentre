import { UserRegistrationsList } from "@/components/user/user-registrations-list";

export default function UserRegistrationsPage() {
  return (
    <div>
      <h1 className="sr-only">My Registrations</h1>
      <p className="mb-6 text-muted-foreground">
        Class sign-ups registered with your account email.
      </p>
      <UserRegistrationsList />
    </div>
  );
}
