import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { SectionFrame } from "@/components/retro/section-frame";
import { getAdminShellStats, requireAdminSession } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Admin Console",
    template: "%s — Admin Console",
  },
  robots: { index: false, follow: false },
};

export default async function AdminConsoleLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): Promise<React.JSX.Element> {
  const session = await requireAdminSession();
  const stats = await getAdminShellStats(session.userId);

  return (
    <main id="main-content" className="bg-background text-foreground flex flex-1 flex-col">
      <SectionFrame
        surfaceClassName="bg-background"
        outerClassName="flex flex-1 flex-col pt-16"
        innerClassName="flex-1 px-6 py-10 sm:px-10"
      >
        <AdminShell actorEmail={session.email} stats={stats}>
          {children}
        </AdminShell>
      </SectionFrame>
    </main>
  );
}
