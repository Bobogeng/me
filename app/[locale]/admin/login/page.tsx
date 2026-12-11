import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { RetroPanel } from "@/components/retro/retro-panel";
import { SectionFrame } from "@/components/retro/section-frame";
import { Link, redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getCurrentAdminSession } from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/db/pool";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "admin.auth" });
  return {
    title: t("metaTitle"),
    robots: { index: false, follow: false },
  };
}

export default async function AdminLoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<React.JSX.Element> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const session = await getCurrentAdminSession();
  if (session) {
    redirect({ href: "/admin", locale });
  }

  const t = await getTranslations({ locale, namespace: "admin.auth" });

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
              <span>{t("backPortfolio")}</span>
            </Link>
            <span className="text-muted-foreground">{t("gateTag")}</span>
          </div>

          <RetroPanel
            chamfer="md"
            footerRule
            headerLeft={
              <>
                <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                <span className="text-foreground">{t("panelHeader")}</span>
              </>
            }
            headerRight={<span className="text-muted-foreground">POSTGRES 16</span>}
          >
            <div className="p-6 sm:p-7">
              <h1 className="font-display text-foreground text-2xl font-semibold tracking-tight">
                {t("heading")}
              </h1>
              <p className="text-text-secondary mt-1.5 mb-6 text-sm leading-relaxed">
                {t("intro")}
              </p>

              <AdminLoginForm dbConfigured={isDatabaseConfigured()} />
            </div>
          </RetroPanel>
        </div>
      </SectionFrame>
    </main>
  );
}
