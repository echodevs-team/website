import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Header } from "@/components/layout/header";
import { ContactPage } from "@/components/marketing/contact-page";
import { contactContent } from "@/content/contact";
import { isLocale } from "@/i18n/config";
import { PREVIEW_ROBOTS } from "@/lib/seo/policy";
import { localizedAlternates } from "@/lib/seo/site";
import { getPublishedContacts } from "@/lib/content/repository";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return { robots: PREVIEW_ROBOTS };
  const t = contactContent[locale];
  return { title: t.title, description: t.description, alternates: localizedAlternates(locale, "/contact") };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const contacts = await getPublishedContacts(locale);
  return <><Header locale={locale} path="/contact" /><ContactPage locale={locale} contacts={contacts} inquiriesEnabled={process.env.INQUIRIES_ENABLED === "true"} /></>;
}
