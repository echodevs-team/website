import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Header } from "@/components/layout/header";
import { AboutPage } from "@/components/marketing/about-page";
import { aboutContent } from "@/content/about";
import { isLocale } from "@/i18n/config";
import { PREVIEW_ROBOTS } from "@/lib/seo/policy";
import { localizedAlternates } from "@/lib/seo/site";
import { getPublishedContacts, getPublishedTeam } from "@/lib/content/repository";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return { robots: PREVIEW_ROBOTS };
  const t = aboutContent[locale];
  return { title: t.title, description: t.description, alternates: localizedAlternates(locale, "/about") };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const [team, contacts] = await Promise.all([
    getPublishedTeam(locale),
    getPublishedContacts(locale),
  ]);
  return <><Header locale={locale} path="/about" /><AboutPage locale={locale} team={team} contacts={contacts} /></>;
}
