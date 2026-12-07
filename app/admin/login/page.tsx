import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { RetroPanel } from "@/components/retro/retro-panel";
import { SectionFrame } from "@/components/retro/section-frame";
import { getCurrentAdminSession } from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/db/pool";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Authentication",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage(): Promise<React.JSX.Element> {
  const session = await getCurrentAdminSession();
  if (session) {
    redirect("/admin");
  }

  return (
    <main id="main-content" className="bg-background text-foreground flex flex-1 flex-col">
      <SectionFrame
        surfaceClassName="bg-background"
        outerClassName="flex flex-1 flex-col pt-16"
        innerClassName="flex flex-1 flex-col items-center justify-center px-6 py-16 sm:px-10"
      >
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center justify-between font-mono text-xs">
            <Link
              href="/"
              className="text-text-secondary hover:text-accent-orange inline-flex items-center gap-2 transition-colors"
            >
              <span aria-hidden="true" className="text-accent-orange">
                ←
              </span>
              <span>BACK TO PORTFOLIO</span>
            </Link>
            <span className="text-muted-foreground">SYS // AUTH GATE</span>
          </div>

          <RetroPanel
            chamfer="md"
            footerRule
            headerLeft={
              <>
                <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                <span className="text-foreground">BOBOGENG CMS {"// OPERATOR LOGIN"}</span>
              </>
            }
            headerRight={<span className="text-muted-foreground">POSTGRES 16</span>}
          >
            <div className="p-6 sm:p-7">
              <h1 className="font-display text-foreground text-2xl font-semibold tracking-tight">
                Admin Console Access
              </h1>
              <p className="text-text-secondary mt-1.5 mb-6 text-sm leading-relaxed">
                Manage projects, career entries, profile availability, and incoming project briefs
                stored on self-hosted PostgreSQL.
              </p>

              <AdminLoginForm dbConfigured={isDatabaseConfigured()} />
            </div>
          </RetroPanel>
        </div>
      </SectionFrame>
    </main>
  );
}
