import { redirect } from "next/navigation";
import { AdminPanel } from "@/components/admin/admin-panel";
import { getAdminPageSession } from "@/lib/admin/page-auth";
import { getContentSummary } from "@/lib/content/admin-repository";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminPageSession();
  if (!session) redirect("/admin/login");
  const summary = await getContentSummary();
  return (
    <AdminPanel
      email={session.email}
      csrfToken={session.csrfToken}
      initialTeam={summary.team}
      initialPortfolio={summary.portfolio}
      initialContacts={summary.contacts}
    />
  );
}
