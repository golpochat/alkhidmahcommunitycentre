import Link from "next/link";
import { Settings, Shield, Users } from "lucide-react";
import { AccountTier } from "@prisma/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function SuperAdminDashboardPage() {
  let staffCount = 0;
  let memberCount = 0;

  try {
    if (process.env.DATABASE_URL) {
      staffCount = await db.user.count({
        where: { role: { tier: AccountTier.STAFF } },
      });
      memberCount = await db.user.count({
        where: { role: { tier: AccountTier.MEMBER } },
      });
    }
  } catch {
    // Database unavailable
  }

  const cards = [
    {
      title: "Staff & Users",
      href: "/super-admin/users",
      icon: Users,
      stat: `${staffCount} staff · ${memberCount} members`,
    },
    {
      title: "Roles & Permissions",
      href: "/super-admin/roles",
      icon: Shield,
    },
    {
      title: "Settings",
      href: "/super-admin/settings",
      icon: Settings,
    },
  ];

  return (
    <div>
      <h1 className="sr-only">Dashboard</h1>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Link key={card.href} href={card.href}>
            <Card className="admin-stat-card h-full transition-colors hover:border-gold/40">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="font-heading text-lg">{card.title}</CardTitle>
                <card.icon className="h-5 w-5 text-gold" />
              </CardHeader>
              <CardContent>
                {card.stat ? (
                  <p className="text-xs font-medium text-gold">{card.stat}</p>
                ) : null}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
