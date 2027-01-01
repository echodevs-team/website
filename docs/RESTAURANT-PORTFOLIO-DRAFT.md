# Restaurant interface study — draft for owner, native-language and editorial review

**Do not publish.** Proposed single `internal` work item, slug `restaurant-interface-study` (subject to approval), containing two Persian-only interactive demonstrations. No customer, production system, commercial result, real orders, real pricing or verified business outcome. No entry, link or asset was seeded in the EchoDevs app. Do not use the example domain from the test in an actual record.

| Field | فارسی | English | العربية |
|---|---|---|---|
| Title | نارنج و دانه — پژوهش رابط‌های رستوران | Narenj and Daneh — a restaurant interface study | نارنج ودانه — دراسة لواجهات المطاعم |
| Summary | دو نمایش تعاملی فارسی برای بررسی گردش سفارش و محاسبهٔ هزینهٔ دستور پخت، با داده‌های ساختگی. | Two Persian-language demos that explore order workflows and recipe costing using synthetic data. | عرضان تفاعليان باللغة الفارسية لاستكشاف سير الطلبات وحساب تكلفة الوصفات باستخدام بيانات افتراضية. |
| Description | نارنج انتخاب غذا و اندازه، تغییر تعداد و فرستادن سفارش آزمایشی به صف شبیه‌سازی‌شدهٔ آشپزخانه را نشان می‌دهد. در دانه می‌توان دستور پخت را بررسی کرد، اندازه‌های موجود را مقایسه کرد و با تغییر تعداد پرس، مقدار و هزینهٔ مواد لازم را دید. این پژوهش داخلی فقط تعامل رابط را در مرورگر شبیه‌سازی می‌کند؛ پایگاه داده، درگاه پرداخت یا اتصال به سامانهٔ واقعی رستوران ندارد. داده‌ها و مبالغ ساختگی‌اند و تغییرات پس از بارگذاری دوباره باقی نمی‌مانند. | Narenj demonstrates menu and size selection, quantity changes, and sending a sample order to a simulated kitchen queue. Daneh lets visitors inspect a recipe, compare available sizes, and change the number of servings to see updated ingredient amounts and costs. This internal study simulates interactions in the browser. It has no database, payment gateway, or connection to a live restaurant system. Data and prices are synthetic; changes reset on reload. | يوضح نارنج اختيار الصنف والحجم وتعديل الكمية وإرسال طلب تجريبي إلى قائمة انتظار تحاكي عمل المطبخ. ويتيح دانه استعراض الوصفات ومقارنة الأحجام المتاحة وتعديل عدد الحصص لمراجعة كميات المكونات وتكلفتها. تحاكي هذه الدراسة الداخلية التفاعلات داخل المتصفح فقط، من دون قاعدة بيانات أو بوابة دفع أو اتصال بنظام مطعم فعلي. البيانات والأسعار افتراضية، وتزول التغييرات عند إعادة تحميل الصفحة. |
| Preview label | مشاهده پیش‌نمایش | View preview | معاينة العرض |

Use the existing editor’s **Verified links** (one HTTPS URL, three localized labels). It renders a separate external action on published locale detail pages, not an external override of the internal detail links on Home or Work. URLs are validated on input and on public render: HTTPS, public-shaped DNS name, no credentials, nondefault port, IP literal or local/test/internal suffix; link renders with `noopener noreferrer`. Validation does not verify control, license, DNS, redirects or availability: the owner must check those and approve the destination (root of the separately hosted HTTPS demo) before entering it. Keep the link absent until then. Exact panel workflow and safe unpublication are in [the Persian guide](DEPLOYMENT.fa.md#۱۶-مدیریت-محتوا-و-نمونهکار). No separate persistent model, permission change or admin redesign is required.

## Artifact and provenance

- Owner input `restaurant-fa.zip`, SHA-256 `9747428c63724a377d598e51ea4fd8ba6660f3a28394a7526a8e93199d7f148b`. The original was not changed. All 39 supplied files are preserved byte-for-byte, including the two original demo HTML/JS/CSS trees and shared assets. Added root files: Persian RTL `index.html`, `showcase.css`, and preview `robots.txt`.
- Output `test-results/restaurant-fa-v1/restaurant-fa-v1.zip`, SHA-256 `21b6f713783b4c567abf937dd6f69eb1fd726f6e47c52be6a22a755eb9c8d1be`. ZIP paths are rooted at the document root; deploy the contents, not a parent directory. [Build and test commands](DEPLOYMENT.fa.md#۱۷-بستهٔ-ایستا-و-میزبانی-جداگانه).
- Preserve `fa/OFL.txt`, `assets/lucide-static-license.txt` and `fa/img/credits.txt`. The latter credits The Caspian Chef, Cooking With Ayeh and Unsplash sources; attribution alone is not evidence that every image is cleared for republication. The owner must verify rights and terms before any public use. Design references in the original in-demo help are optional outbound hyperlinks, not fetched runtime dependencies; they were not followed in testing and are not endorsements. No remote media, CDN, app APIs, authentication, payment services or secrets are required for the demonstrated flows.
- Intended static routes `/`, `/fa/counter/`, `/fa/cookbook/`, also tested under `/showcase/`. Demo files were not redesigned. The package is technically ready for static hosting review, not cleared for publication.

## Reproduce the package locally

From the repository root with Python 3.11+ and `unzip`, set `SOURCE_ZIP` to the path of the original owner-supplied ZIP (it is not in Git). Use a new private output directory; the script never overwrites an archive.

```bash
umask 077
mkdir -p test-results
out=$(mktemp -d "$PWD/test-results/restaurant-fa-v1.XXXXXXXX")
python3 scripts/package-restaurant-demo.py "$SOURCE_ZIP" "$out/restaurant-fa-v1.zip"
unzip -tq "$out/restaurant-fa-v1.zip"
```

Compare the reported SHA-256 with the artifact above. See [the deployment guide, §17](DEPLOYMENT.fa.md) for unpacking the verified result and running the loopback browser rehearsal.

## Observed local demo checks

`scripts/rehearse-restaurant-demo.py` used ephemeral WebKitGTK/Xvfb and a loopback-only HTTP fixture at **1440×900** and **375×812**. Both landing links navigated correctly; expected font and images loaded, no horizontal document overflow at captured states, no HTTP error, page error or unexpected external resource request in those flows. The test clicked an available size and increased quantity in Narenj, added the item to the existing synthetic order and confirmed ticket **۱۲۹** with the chosen size and quantity in the kitchen queue. In Daneh a variant change updated the per-serving cost from **۱۲۵٬۴۳۶** to **۲۳۲٬۹۵۱** toman; increasing one to two servings changed ingredient subtotal from **۲۰۷٬۹۵۱** to **۴۱۵٬۹۰۲** while the per-serving cost stayed constant. These numbers illustrate fixture arithmetic, not commercial prices.

Ten desktop/mobile PNGs are alongside the output ZIP (landing, counter, kitchen, cookbook and recipe at both sizes). No supplied-demo defect was reproduced in those scripted flows and no demo source was changed. Tooling reported missing accessibility bus and GPU access; software-rendered snapshots succeeded. This is not assistive-technology, native keyboard, physical mobile, cross-browser, external link availability or publishing acceptance. The supplied demos rely on JS and inline event handlers; do not enforce an untested CSP on the independent host or weaken the main site's policy to accommodate them.
