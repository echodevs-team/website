import type { Locale } from "../i18n/config";

export type DetailCopy = {
  back: string;
  overview: string;
  images: string;
  links: string;
  linksNote: string;
  cta: string;
  notices: string;
  overviewHeading: string;
  imagesHeading: string;
  linksHeading: string;
  nextHeading: string;
};

/** Shared labels for published portfolio detail pages. Project-specific copy
 * comes only from the owner-managed database record. */
export const workDetailContent: Record<Locale, DetailCopy> = {
  en: {
    back: "Back to all work",
    overview: "Project overview",
    images: "Project images",
    links: "Verified links",
    linksNote: "Only links verified and published by the owner are shown. External links open in a new tab.",
    cta: "Discuss a similar project",
    notices: "This entry is published by Echo Devs from its managed content record. It describes only information verified for publication; no additional results or capabilities are implied.",
    overviewHeading: "About this project",
    imagesHeading: "Images",
    linksHeading: "Links",
    nextHeading: "Next step",
  },
  fa: {
    back: "بازگشت به همه نمونه‌کارها",
    overview: "معرفی پروژه",
    images: "تصاویر پروژه",
    links: "پیوندهای تأییدشده",
    linksNote: "تنها پیوندهایی نمایش داده می‌شوند که مالک تأیید و منتشر کرده است. پیوندهای بیرونی در زبانه جدید باز می‌شوند.",
    cta: "گفتگو درباره پروژه مشابه",
    notices: "این مدخل توسط اکو دوز از سامانهٔ محتوای تحت مدیریت خود منتشر شده است و تنها اطلاعات تأییدشده برای انتشار را شرح می‌دهد؛ نتیجه یا قابلیت بیشتری ادعا نمی‌شود.",
    overviewHeading: "درباره این پروژه",
    imagesHeading: "تصاویر",
    linksHeading: "پیوندها",
    nextHeading: "گام بعدی",
  },
  ar: {
    back: "العودة إلى جميع الأعمال",
    overview: "نظرة عامة على المشروع",
    images: "صور المشروع",
    links: "روابط موثقة",
    linksNote: "لا تظهر إلا الروابط التي تحقق منها المالك ونشرها. تُفتح الروابط الخارجية في علامة تبويب جديدة.",
    cta: "ناقشوا مشروعًا مشابهًا",
    notices: "ينشر إيكو ديفز هذا المدخل من سجل المحتوى الذي يديره، ويصف فقط المعلومات المتحقق منها للنشر؛ ولا تُدّعى نتائج أو قدرات إضافية.",
    overviewHeading: "عن هذا المشروع",
    imagesHeading: "الصور",
    linksHeading: "الروابط",
    nextHeading: "الخطوة التالية",
  },
};
