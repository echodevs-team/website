import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Header } from "@/components/layout/header";
import { WorkDetailPage } from "@/components/marketing/work-detail-page";
import { workContent } from "@/content/work";
import { isLocale } from "@/i18n/config";
import { PREVIEW_ROBOTS } from "@/lib/seo/policy";
import { localizedAlternates } from "@/lib/seo/site";
import { getPublishedContacts, getPublishedPortfolioItem } from "@/lib/content/repository";

export const dynamic = "force-dynamic";
export const dynamicParams = true;

type Params = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return { robots: PREVIEW_ROBOTS };
  const item = await getPublishedPortfolioItem(locale, slug);
  if (!item) return { robots: PREVIEW_ROBOTS };
  const kind = item.kind === "client" ? "client" : "internal";
  return {
    title: `${item.title} — ${workContent[locale].groups[kind].badge}`,
    description: item.summary,
    alternates: localizedAlternates(locale, `/work/${item.slug}`),
  };
}

export default async function Page({ params }: Params) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const [item, contacts] = await Promise.all([
    getPublishedPortfolioItem(locale, slug),
    getPublishedContacts(locale),
  ]);
  if (!item) notFound();
  setRequestLocale(locale);
  return <><Header locale={locale} path={`/work/${item.slug}`} /><WorkDetailPage locale={locale} item={item} contacts={contacts} /></>;
}
