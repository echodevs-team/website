import type { Locale } from "../i18n/config";

export const workKinds = ["internal", "client"] as const;
export type WorkKind = (typeof workKinds)[number];
/** Internal products lead; client work follows once approved entries exist. */
export const workDisplayOrder = ["internal", "client"] as const;

export type WorkCopy = {
  title: string;
  description: string;
  navigation: string;
  notice: string;
  cta: string;
  details: string;
  indexTitle: string;
  groups: Record<WorkKind, { title: string; description: string; badge: string }>;
};

export const workContent: Record<Locale, WorkCopy> = {
  en: {
    title: "Work and internal products",
    description: "Published client projects and internal products from Echo Devs, with a clear label for each entry. Every entry is maintained in the content record and reflects only verified details.",
    navigation: "Work categories",
    notice: "Entries below are published from verified records. Each card states whether it is an internal product or client project; no results or capabilities are implied beyond the published description.",
    cta: "Discuss a similar project",
    details: "View project details",
    indexTitle: "Published entries",
    groups: {
      internal: { title: "Internal products", description: "Products designed and built by Echo Devs for its own work. Status and available details are stated in each entry.", badge: "Internal project" },
      client: { title: "Client projects", description: "Client engagements published with approved scope and descriptions. No client work is listed until an entry is approved and published.", badge: "Client project" },
    },
  },
  fa: {
    title: "نمونه‌کارها و محصولات داخلی",
    description: "پروژه‌های مشتری و محصولات داخلی منتشرشدهٔ اکو دوز، همراه با برچسب روشن برای هر مدخل. هر مدخل در سامانهٔ محتوا نگهداری می‌شود و تنها جزئیات تأییدشده را بازتاب می‌دهد.",
    navigation: "دسته‌بندی نمونه‌کارها",
    notice: "مدخل‌های زیر از رکوردهای تأییدشده منتشر شده‌اند. هر کارت مشخص می‌کند محصول داخلی است یا پروژه مشتری؛ هیچ نتیجه یا قابلیتی فراتر از توضیح منتشرشده ادعا نمی‌شود.",
    cta: "گفتگو درباره پروژه مشابه",
    details: "دیدن جزئیات پروژه",
    indexTitle: "مدخل‌های منتشرشده",
    groups: {
      internal: { title: "محصولات داخلی", description: "محصولاتی که اکو دوز برای کار خود طراحی و می‌سازد. وضعیت و جزئیات موجود در هر مدخل ذکر شده است.", badge: "محصول داخلی" },
      client: { title: "پروژه‌های مشتری", description: "همکاری‌های مشتری که با دامنه و توضیحات تأییدشده منتشر می‌شوند. تا زمان تأیید و انتشار یک مدخل، کار مشتری اینجا فهرست نمی‌شود.", badge: "پروژه مشتری" },
    },
  },
  ar: {
    title: "الأعمال والمنتجات الداخلية",
    description: "مشاريع العملاء والمنتجات الداخلية المنشورة من إيكو ديفز، مع وسم واضح لكل مدخل. يُحفظ كل مدخل في سجل المحتوى ولا يعكس إلا التفاصيل المتحقق منها.",
    navigation: "فئات الأعمال",
    notice: "المدخلات أدناه منشورة من سجلات متحقق منها. توضح كل بطاقة ما إذا كانت منتجًا داخليًا أو مشروع عميل، ولا تُدّعى نتائج أو قدرات تتجاوز الوصف المنشور.",
    cta: "ناقشوا مشروعًا مشابهًا",
    details: "عرض تفاصيل المشروع",
    indexTitle: "المدخلات المنشورة",
    groups: {
      internal: { title: "المنتجات الداخلية", description: "منتجات تصممها إيكو ديفز وتبنيها لعملها الخاص. تُذكر الحالة والتفاصيل المتاحة في كل مدخل.", badge: "منتج داخلي" },
      client: { title: "مشاريع العملاء", description: "مشاريع عملاء تُنشر بنطاق موافق عليه ووصف معتمد. لا تُدرج أعمال العملاء قبل اعتماد المدخل ونشره.", badge: "مشروع عميل" },
    },
  },
};

export function workKindBadge(locale: Locale, kind: WorkKind) {
  return workContent[locale].groups[kind].badge;
}
