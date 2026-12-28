import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { getAdminPageSession } from "@/lib/admin/page-auth";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getAdminPageSession().catch(() => null);
  if (session) redirect("/admin");
  return (
    <main className="admin-shell admin-login-shell">
      <section className="admin-card admin-login-card" aria-labelledby="admin-login-title">
        <p className="admin-eyebrow">Echo Devs</p>
        <h1 id="admin-login-title">Content admin</h1>
        <p className="admin-muted">Sign in with an owner-created account. There is no public sign-up.</p>
        <LoginForm />
      </section>
    </main>
  );
}
