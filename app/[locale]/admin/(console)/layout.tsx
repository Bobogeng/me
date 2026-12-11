import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AdminShell } from "@/components/admin/admin-shell";
import { SectionFrame } from "@/components/retro/section-frame";
import { routing } from "@/i18n/routing";
import { getAdminShellStats, requireAdminSession } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "admin.shell" });
  const defaultTitle = t("metaTitleDefault");
  return {
    title: {
      default: defaultTitle,
      template: `%s — ${defaultTitle}`,
    },
    robots: { index: false, follow: false },
  };
}

export default async function AdminConsoleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>): Promise<React.JSX.Element> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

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
