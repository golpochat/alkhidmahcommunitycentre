import { describe, expect, it } from "vitest";
import {
  buildStaffInvitationEmailHtml,
  buildStaffInvitationEmailText,
} from "@/lib/staff-invitation-email";

describe("staff invitation email", () => {
  it("includes the mosque contact email in the HTML and text versions", () => {
    const html = buildStaffInvitationEmailHtml({
      recipientName: "Amina",
      roleName: "Admin",
      acceptUrl: "https://alkhidmah.ie/accept-invitation?token=abc",
      email: "info@alkhidmah.ie",
    });
    const text = buildStaffInvitationEmailText({
      recipientName: "Amina",
      roleName: "Admin",
      acceptUrl: "https://alkhidmah.ie/accept-invitation?token=abc",
      email: "info@alkhidmah.ie",
    });

    expect(html).toContain("mailto:info@alkhidmah.ie");
    expect(html).toContain("Questions? Reply to this email or contact");
    expect(text).toContain("Questions? Reply to this email or contact info@alkhidmah.ie.");
  });
});
