import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Header } from "@/components/layout/header";
import { WorkPage } from "@/components/marketing/work-page";
import { workContent } from "@/content/work";
import { isLocale } from "@/i18n/config";
import { PREVIEW_ROBOTS } from "@/lib/seo/policy";
import { localizedAlternates } from "@/lib/seo/site";
import { getPublishedContacts, getPublishedPortfolio } from "@/lib/content/repository";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return { robots: PREVIEW_ROBOTS };
  const t = workContent[locale];
  return { title: t.title, description: t.description, alternates: localizedAlternates(locale, "/work") };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const [items, contacts] = await Promise.all([
    getPublishedPortfolio(locale),
    getPublishedContacts(locale),
  ]);
  return <><Header locale={locale} path="/work" /><WorkPage locale={locale} items={items} contacts={contacts} /></>;
}
