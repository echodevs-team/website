# راهنمای استقرار مستقل از ارائه‌دهندهٔ EchoDevs

**وضعیت: آماده‌سازی محلی؛ نه مجوز استقرار، نه پذیرش محیط میزبانی.** دستورهای میزبانی و عملیات روی پایگاه واقعی فقط پس از تأیید جداگانهٔ مالک، روی نسخه و مقصد مشخص اجرا شوند. همهٔ نمونه‌ها فرضی‌اند. مسیر اصلی این راهنما Linux/Node.js است؛ کانتینر گزینهٔ جایگزین است. گزارش اجرای محلی در انتهای راهنماست.

## ۱. معماری و مرزهای دسترسی

مرورگر ← پراکسی معکوس HTTPS ← برنامهٔ یکپارچهٔ Next.js ← PostgreSQL روی شبکهٔ خصوصی. صفحه‌های سه‌زبانه، نمونه‌کار، تیم، مدیریت محتوا، نشست‌ها، API درخواست و تصاویر پایگاه داده به Node نیاز دارند؛ `static export` جایگزین برنامه نیست. نمایش رستوران یک بستهٔ ایستا روی مبدأ HTTPS جداگانه است و هیچ اتصال مشترکی به برنامه یا پایگاه ندارد. سرویس Node و PostgreSQL نباید ورودی عمومی داشته باشند. نصب وابستگی، ساخت، مهاجرت/مجوزدهی، اجرا و بررسی پس از استقرار پنج مرحلهٔ جداگانه‌اند.

## ۲. محیط پشتیبانی‌شده

برای مسیر اصلی، میزبان Linux با glibc (آزمون محلی: Ubuntu 24.04 x86-64)، Node `24.21.0` و npm `11.19.0` مطابق CI فعلی. `engines` شاخهٔ ۲۴ را می‌پذیرد، اما برای بازتولید از همین نسخه‌های دقیق استفاده کنید. PostgreSQL `18.6` نسخهٔ تمرین محلی و مبنای پیشنهادی برای پذیرش است؛ ابزارهای کلاینت اصلی PostgreSQL را با نسخهٔ اصلی سرور هماهنگ کنید. برای معماری دیگر یا libc متفاوت، دوباره نصب بومی و پردازش تصویر را آزمایش کنید؛ `node_modules` را از سیستم‌عامل یا معماری دیگر منتقل نکنید.

```bash
node --version  # v24.21.0
npm --version   # 11.19.0
psql --version  # روی ایستگاه عملیات، برای نمونه 18.x
```

## ۳. دریافت تمیز و انتخاب نسخه

در دستگاه ساخت و دایرکتوری انتشار جدید، از مخزن مجاز و commit دقیق تأییدشده استفاده کنید. `RELEASE_SHA` باید SHA کامل نسخهٔ مصوب باشد، نه شاخهٔ متغیر. این دستورها برای یک checkout جدیدند، نه برای بازنشانی شاخهٔ کاری.

```bash
git clone https://github.com/echodevs-team/website.git echo-release
cd echo-release
git checkout --detach "$RELEASE_SHA"
test "$(git rev-parse HEAD)" = "$RELEASE_SHA"
test -z "$(git status --porcelain)"
```

نسخهٔ برنامه، قفل وابستگی‌ها، شماره‌های مهاجرت و هش بستهٔ ایستا را با هم ثبت کنید. اگر SHA یا وضعیت فایل‌ها تطابق ندارد، ساخت را متوقف کنید. ورودی ZIP مالک را به checkout انتشار یا تصویر کانتینر اضافه نکنید.

## ۴. نصب وابستگی‌ها

در ریشهٔ checkout ساخت، بدون تنظیمات محیط اجرای واقعی:

```bash
export CI=true NEXT_TELEMETRY_DISABLED=1
test "$(node --version)" = 'v24.21.0'
test "$(npm --version)" = '11.19.0'
npm ci --include=optional --ignore-scripts --no-audit --no-fund
```

`npm ci` قفل نسخه‌ها را رعایت می‌کند؛ `--include=optional` برای بسته‌های بومی لازم است. بررسی امنیتی وابستگی جداست. خطا را با تغییر قفل، فعال‌کردن اسکریپت نصب ناشناخته یا کپی باینری رفع نکنید.

## ۵. ساخت رابط و سرور

از همان ریشه، بدون URL پایگاه داده، رازها یا فایل واقعی `.env*`:

```bash
npm run lint       # ESLint؛ هشدار هم خطاست
npm run typecheck  # next typegen سپس tsc --noEmit
npm test           # Vitest، مجموعهٔ واحد
npm run build      # next build؛ خروجی .next برای Node، نه export ایستا
npm run test:http  # نمونهٔ مستقل روی loopback؛ بدون تنظیمات پایگاه و indexing
test -s .next/BUILD_ID
```

انتظار: خروج صفر، `BUILD_ID`، مسیرهای پویا و پاسخ HTTP محلی. آزمون HTTP به‌تنهایی دسترسی به محتوای پایگاه را ثابت نمی‌کند. برای انتشار بومی، `.next` (بدون `.next/cache` مستعمل)، `public`، `next.config.ts`، `package.json` و `package-lock.json` را در دایرکتوری نسخه روی میزبان هم‌ساز قرار دهید؛ ابزارهای مهاجرت را از checkout مصوب جدا اجرا کنید. در دایرکتوری نسخه نصب بومی وابستگی‌های اجرایی و آزمون واقعی تبدیل تصویر انجام شود:

```bash
npm ci --omit=dev --include=optional --ignore-scripts --no-audit --no-fund
node --input-type=module -e 'import assert from "node:assert/strict"; import sharp from "sharp"; const p = await sharp({create:{width:12,height:8,channels:3,background:"#ff7700"}}).png().toBuffer(); const {info} = await sharp(p).webp().toBuffer({resolveWithObject:true}); assert.deepEqual([info.format,info.width,info.height],["webp",12,8]); console.log("PNG -> WebP OK");'
```

اگر نصب یا پردازش تصویر شکست خورد، همان خروجی را منتشر نکنید. فقط cache اجرایی لازم و مسیر cache بومی SWC باید برای کاربر سرویس قابل نوشتن باشند؛ مالکیت کد و وابستگی‌های منتشرشده را به کاربر سرویس ندهید.

## ۶. اجرای Node در محیط انتشار

پس از بخش‌های ۹ تا ۱۳، در دایرکتوری نسخه، با کاربر غیرریشه و مدیر سرویس، این فرمان foreground را اجرا کنید. نمونه برای پراکسی روی همان میزبان است:

```bash
NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 \
  node --env-file=/secure/echo/runtime.env node_modules/next/dist/bin/next \
  start --hostname 127.0.0.1 --port 3000
```

در توسعه `npm run dev` به loopback محدود است؛ `npm run start -- --port 3000` نیز hostname ثابت `127.0.0.1` دارد و محیط را از شیوهٔ معمول Next/محیط فرایند می‌گیرد. فراخوانی مستقیم اجازهٔ تنظیم صریح `--hostname` و `--port` را می‌دهد. `PORT` پیش‌فرض CLI را تغییر می‌دهد؛ `HOSTNAME` جایگزین سوئیچ `--hostname` نیست. فقط با شبکهٔ خصوصی و کنترل ورودی مصوب برای کانتینر یا میزبان جدا از `--hostname 0.0.0.0` استفاده کنید؛ این نشانی همهٔ رابط‌های شبکه را پوشش می‌دهد، نه فقط شبکهٔ خصوصی. `ss -ltn 'sport = :3000'` باید در مسیر اصلی فقط `127.0.0.1:3000` را برای این سرویس نشان دهد. از بیرون، دسترسی مستقیم به پورت باید رد شود. هدف health فقط زنده‌بودن است؛ برای آمادگی بخش ۱۸ را اجرا کنید. مدیر سرویس با `SIGTERM` و زمان کافی برای تخلیهٔ درخواست‌ها متوقف کند (`143` خروج مورد انتظار Next در پاسخ به SIGTERM است). شکست به معنی مجوز اجرای خودکار مهاجرت یا retry روی پایگاه واقعی نیست.

## ۷. گزینهٔ OCI

در ریشهٔ checkout تمیز، پیش‌نیاز موتور OCI مصوب و دسترسی به تصویر پایهٔ Linux/Debian است. `NODE_IMAGE` را با مرجع digest تأییدشدهٔ تصویر سازگار و `RELEASE_SHA` را با نسخهٔ مصوب تنظیم کنید. ساخت چندمرحله‌ای است، وابستگی اجرایی جدا نصب می‌شود، کاربر نهایی `node` است و هیچ فایل محیطی، ابزار مهاجرت یا ZIP دمو در تصویر اجرا نیست. `ECHO_BIND_ADDRESS` و `PORT` از طریق آرگومان‌های `next start` اعمال می‌شوند.

```bash
docker build --build-arg NODE_IMAGE="$NODE_IMAGE" -t "echodevs:$RELEASE_SHA" .
docker network create echo-app-private
docker run -d --name echo-app --network echo-app-private \
  --env-file /secure/echo/runtime.env \
  --mount type=bind,src=/secure/echo/db-ca.pem,dst=/run/echo/db-ca.pem,readonly \
  -e ECHO_BIND_ADDRESS=0.0.0.0 -e PORT=3000 "echodevs:$RELEASE_SHA"
docker inspect --format '{{.State.Health.Status}}' echo-app
docker exec echo-app node -e 'fetch("http://127.0.0.1:3000/robots.txt").then(r=>{if(!r.ok)process.exitCode=1}).catch(()=>{process.exitCode=1})'
docker stop -t 30 echo-app
```

نمونه پیش‌فرض **هیچ پورتی منتشر نمی‌کند**. پراکسی مجاز باید روی شبکهٔ برنامه به `echo-app:3000` برسد؛ مسیر خصوصی خروجی به PostgreSQL را جدا محدود و بررسی کنید. اگر پراکسی روی میزبان است، فقط نگاشت صریح loopback مانند `-p 127.0.0.1:3000:3000` را با بررسی قواعد واقعی شبکه در نظر بگیرید. مسیر `*_DB_TLS_CA_FILE` در `runtime.env` باید مسیر داخل کانتینر باشد. رازها در runtime تزریق شوند؛ دسترسی به موتور/inspect نیز معادل دسترسی حساس است. `healthy` فقط سلامت HTTP را نشان می‌دهد. دستورهای OCI الگو هستند: در این محیط موتور موجود نبود؛ **تصویر ساخته یا اجرا نشده، شبکه/کاربر/health کانتینر پذیرفته نشده است**. همانند مسیر اصلی، شکست استقرار را با توقف ورودی و نگه‌داشتن نسخهٔ قبلیِ سازگار مدیریت کنید.

## ۸. پراکسی معکوس و HTTPS

روی میزبان پراکسی مصوب، گواهی و کلید را خارج از مخزن فراهم کنید. این نمونهٔ Nginx صرفاً برای پیش‌نمایش، با نام رزروشده و **بدون** مدیریت یا API دریافت درخواست است؛ محلی اجرا یا از نظر production پذیرش نشده. نام، گواهی، upstream و مسیرهای مجاز را متناسب با محیط جایگزین کنید. میزبان پیش‌فرض و aliasها باید fail-closed باشند؛ برای HTTP در صورت نیاز فقط میزبان شناخته‌شده را به URL دقیق HTTPS هدایت کنید. پراکسی نباید دادهٔ پویای کاربران یا redirect انتخاب زبان را cache کند.

```nginx
server {
    listen 443 ssl;
    server_name preview.example.com;
    ssl_certificate /secure/echo/fullchain.pem;
    ssl_certificate_key /secure/echo/tls.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    add_header X-Robots-Tag "noindex, nofollow" always;

    # upstream has no public ingress; only the listed public surfaces are proxied.
    location ~ ^/(?:$|(?:fa|en|ar)(?:/?$|/(?:about|contact|privacy|services|work(?:/[a-z0-9-]+)?)/?$)|(?:robots\.txt|sitemap\.xml|favicon\.ico|icon\.svg)$|_next/static/|fonts/[a-z0-9-]+\.woff2$|media/[a-fA-F0-9-]+$) {
        limit_except GET { deny all; }
        # Forward the normalized path, not the original potentially ambiguous URI.
        proxy_pass http://127.0.0.1:3000$uri$is_args$args;
        proxy_set_header Host preview.example.com;
        proxy_set_header X-Forwarded-Proto https;
        proxy_set_header Forwarded "";
        proxy_set_header X-Forwarded-For "";
        proxy_set_header X-Real-IP "";
        proxy_set_header X-Echo-Client-IP "";
        proxy_set_header X-Echo-Client-Time "";
        proxy_set_header X-Echo-Client-Signature "";
        proxy_cache off;
        proxy_connect_timeout 3s;
        proxy_read_timeout 30s;
    }
    location / { return 404; }
}
```

پیش از reload در میزبان مجاز: `nginx -t`، سپس فرایند تغییر پیکربندی میزبان. از مسیر بیرونی امن `curl -fsSI "https://$SITE_HOST/fa"`، گواهی/نام، header پیش‌نمایش و رد مسیرهای `/admin` و `/api/inquiries` را بررسی کنید؛ alias، شکل‌های نرمال‌شده و دسترسی مستقیم origin نیز باید بررسی شوند. اگر asset یا route با ۴۰۴ روبه‌رو شد، علت را پیدا و فقط مسیر ضروری را با بازبینی اضافه کنید، نه `location /` باز. برای ۴۰۴ محلی‌شدهٔ مسیرهای خارج از فهرست، این قالب ممکن است ۴۰۴ پراکسی بدهد؛ قبل از پذیرش مسیرهای خطای محصول را در پیکربندی منتخب بررسی کنید. محدودیت‌های اتصال/بدنه/زمان و گزارش محرمانه باید برای محیط واقعی تنظیم و آزمون شوند. این نمونه نه دروازهٔ مدیریت است و نه امضاکنندهٔ درخواست.

## ۹. آماده‌سازی PostgreSQL و بررسی اتصال

از ایستگاه عملیاتی خصوصی و حساب DBA مجاز، یک پایگاه جدا (ترجیحاً کلاستر جدا برای محیط‌ها) بسازید. گروه‌های نقش در PostgreSQL سراسریِ کلاسترند. هویت مالک مهاجرت باید مالک DB/schema/object و مجاز به ساخت/مدیریت گروه‌های نقش باشد (`CREATEROLE` طبق مدل اختیارات میزبان، نه هویت runtime). روی کلاستر غیرآزمایشی تنها پس از مجوز صریح. نمونه برای `psql` با سرویس خصوصی `echo_dba`، مقصد تأییدشده:

```sql
CREATE ROLE echo_migrator LOGIN CREATEROLE NOSUPERUSER NOCREATEDB NOBYPASSRLS;
\password echo_migrator
CREATE DATABASE echo_site OWNER echo_migrator ENCODING 'UTF8';
REVOKE ALL ON DATABASE echo_site FROM PUBLIC;
```

DBA پس از اتصال به `echo_site` مالکیت schema و منع `CREATE` برای `PUBLIC` را بررسی کند. برای TLS، قبل از هر تغییری، روی ایستگاه عملیاتی فایل `PGSERVICEFILE` خارج checkout بسازید؛ سرویس `echo_migrate` با `host` برابر نام DNS روی گواهی، `port`، `dbname=echo_site`، `user=echo_migrator`، `sslmode=verify-full`، `sslrootcert` با مسیر CA مورد اعتماد، و `gssencmode=disable` برای الزام TLS در libpq. رمز را در prompt یا `PGPASSFILE` با مجوز `0600` فراهم کنید، نه در خط فرمان. با اعتبارنامهٔ همان مرحله:

```bash
psql 'service=echo_migrate' -X -v ON_ERROR_STOP=1 \
  -c 'SELECT current_database(), current_user, ssl, version FROM pg_stat_ssl WHERE pid=pg_backend_pid();'
```

نام پایگاه/نقش مورد انتظار، `ssl=t` و TLS 1.2 یا بالاتر لازم است؛ در تست منفی جداگانه نام یا CA اشتباه باید اتصال را رد کند. مشخصات ارائه‌دهنده، قواعد دسترسی شبکه و گواهی در میزبانی هنوز تأیید نشده‌اند. برای محیط موجود پس از preflight از بخش ۲۰ پشتیبان معتبر بگیرید؛ توقف workerهای ناسازگار قبل از مهاجرت الزامی است.

## ۱۰. مهاجرت و بررسی checksum

از ریشهٔ **checkout عملیاتی همان نسخه** با وابستگی‌های قفل‌شده و حساب مهاجرت اجرا کنید. کلید `MIGRATION_DATABASE_URL` تنها الگوی URL ابزار عمومی است. برای TCP این ابزار از تنظیمات خام `pg` استفاده می‌کند، نه verifier مشترک؛ برای رانندهٔ قفل‌شده از `sslmode=verify-full&sslrootcert=…` با مسیر URL-encoded به CA (و نام DNS صحیح) استفاده کنید. نمونهٔ ساختاری: `postgresql://echo_migrator:{DB_PASSWORD_URLENCODED}@db.example.com:5432/echo_site?sslmode=verify-full&sslrootcert=%2Fsecure%2Fecho%2Fdb-ca.pem`. عبارت داخل آکولاد جای‌نگهدار است؛ مقدار واقعی فقط در فایل محافظت‌شده و با encoding مناسب. بدون preflight و آزمون منفی همان مسیر، مهاجرت شبکه‌ای را اجرا نکنید. `MIGRATION_DATABASE_MODE` و `MIGRATION_DB_TLS_*` در `migrate.mjs` و `db:roles` خوانده نمی‌شوند. `sslmode=require`، `no-verify` یا غیرفعال‌کردن اعتبارسنجی جایگزین نیستند.

**مهاجرت ۰۰۴ عمداً همهٔ نشست‌های قبلی مدیر را باطل می‌کند.** پیش از اعمال، نوبت نگه‌داری را اعلام، ترافیک را متوقف و همهٔ workerهای قدیمی login را در تمام replicaها قطع کنید؛ login قدیمی را بعد از آن برنگردانید. روی نسخهٔ جدید:

```bash
node --env-file=/secure/echo/migration.env scripts/migrate.mjs
node --env-file=/secure/echo/migration.env scripts/migrate.mjs --verify
```

انتظار `Migrations applied` و `Migrations verified`. مهاجرت‌ها مرتب، تراکنشی و دارای قفل مشورتی‌اند؛ `--verify` فقط خواندنی است و نسخهٔ ناشناخته، درانتظار یا checksum متفاوت را رد می‌کند. برای پایگاهِ هنوز ارتقان‌یافته، `--verify` نسخهٔ **قبلی** پیش از تغییر مبنای خوبی است. شکست: worker قدیمی یا ورودی را کورکورانه برنگردانید؛ وضعیت ledger و سازگاری را با نسخه و backup بررسی کنید. SQL اعمال‌شده و checksum را دستکاری نکنید.

## ۱۱. فراهم‌کردن نقش‌ها و حساب‌های اتصال

همان checkout عملیاتی، پس از `--verify`. دو فایل جدا: `content-roles.env` با URL **بدون query** و تنظیمات مشترک `MIGRATION_*` در بخش ۱۳؛ `migration.env` با URL مخصوص ابزار خام. این ابزارها login یا membership نمی‌سازند:

```bash
node --env-file=/secure/echo/content-roles.env scripts/provision-content-roles.mjs
node --env-file=/secure/echo/migration.env scripts/provision-inquiry-roles.mjs
```

معادل npm، وقتی متغیرها قبلاً به‌صورت امن تزریق شده‌اند: `npm run db:content-roles` و `npm run db:roles` (دومی فقط گروه‌های عملیاتی درخواست). `--env-file` گزینهٔ Node است، نه آرگومان `npm run ... --`. نتیجهٔ مورد انتظار پیام `groups provisioned` بدون ساخت حساب است. DBA یا هویت مجاز پس از تطبیق نام‌های زیر در `psql` متصل به پایگاه هدف:

```sql
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
CREATE ROLE echo_public_login LOGIN INHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
CREATE ROLE echo_admin_login LOGIN INHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
\password echo_public_login
\password echo_admin_login
GRANT echo_content_reader TO echo_public_login;
GRANT echo_content_admin TO echo_admin_login;
```

در زمان پیش‌نمایش ورود درخواست خاموش است و نیازی به login نویسنده نیست. فقط پس از مجوز §۱۵، DBA یک login مجزای مشابه و بدون عضویت عملیاتی ایجاد کند (`echo_inquiry_login` نام نمونه است) و محدود به grantهای واقعی برنامه کند:

```sql
GRANT CONNECT ON DATABASE echo_site TO echo_inquiry_login;
GRANT USAGE ON SCHEMA public TO echo_inquiry_login;
GRANT INSERT ON inquiries TO echo_inquiry_login;
GRANT SELECT, INSERT, UPDATE, DELETE ON inquiry_submissions, inquiry_network_limit TO echo_inquiry_login;
GRANT SELECT, INSERT, UPDATE ON inquiry_rate_limit TO echo_inquiry_login;
```

گروه‌های `echo_inquiry_reader`، `echo_inquiry_eraser`، `echo_inquiry_backup` و `echo_inquiry_restore` برای افراد/وظایف مجزای مجازند، نه برنامه و نه حساب مدیر محتوا. `echo_inquiry_backup` یک نقش backup کامل نیست. با ورود جداگانه و `psql -X` از `SELECT current_user;`، `\du`، `\dp` و آزمون مجوز (بخش ۱۸) استفاده کنید. اگر دسترسی اضافه دیدید، قبل از اجرا مالکیت، membership و grantهای مستقیم/`PUBLIC` را اصلاح و دوباره آزمایش کنید؛ به‌جای آن نقش پرقدرت ندهید.

## ۱۲. ایجاد حساب مدیر انسانی

در checkout عملیاتی، بعد از مهاجرت ۰۰۴، از هویت PostgreSQL جداگانهٔ اپراتوری با عضویت فقط در `echo_content_admin` و فایل `/secure/echo/account.env` استفاده کنید؛ متغیرهای آن `ADMIN_*` طبق بخش ۱۳ هستند، ولی رمز اتصال همان runtime نباشد. ابزار فعلی گروه محدودتری برای مدیریت حساب ندارد. `owner@example.invalid` فقط نمونهٔ ساختاری است:

```bash
node --env-file=/secure/echo/account.env scripts/admin-account.mjs create owner@example.invalid
node --env-file=/secure/echo/account.env scripts/admin-account.mjs list
```

رمز ۱۲ تا ۲۰۰ نویسه از ورودی تعاملی پنهان (یا خط اول stdin امن)، نه آرگومان یا history. معادل پس از تزریق محیط: `npm run admin:account -- create owner@example.invalid`. `list` ایمیل و وضعیت را می‌نمایاند؛ در ترمینال خصوصی. پس از تأیید هویت، `reset-password`، `disable` و `enable` با همین الگو؛ تغییر رمز/وضعیت نشست‌های قبلی را باطل می‌کند. بازگردانی معمول با نقش مجاز، نه حساب پشتی اضطراری، نه ویرایش شمارنده و نه افشای نشست انجام شود. ورود را تنها از راه خصوصیِ تأییدشده در §۱۴ بررسی کنید.

## ۱۳. تنظیمات و رازها، به تفکیک مرحله

دایرکتوری خارج repository با مجوز `0700`، فایل‌های حاوی راز با `0600` و دسترسی جداگانه به ازای سرویس/اپراتور؛ CA معتبر را read-only به مصرف‌کننده بدهید. از `.env.example` برای نام‌ها استفاده کنید، نه برای کپی رازها به checkout. فایل `--env-file` را `source` نکنید؛ Node مقادیر ارث‌رسیده از محیط را بر فایل مقدم می‌داند، پس سرویس با محیط کنترل‌شده اجرا شود. هیچ رازی در `NEXT_PUBLIC_*`، args، گزارش، تصویر یا خروجی build قرار نگیرد. محیط به‌کارگیری را به Build تزریق نکنید.

| مرحله / مصرف‌کننده | متغیرها و الزامات |
|---|---|
| ساخت و تست | `CI=true` و `NEXT_TELEMETRY_DISABLED=1`؛ هیچ متغیر کاربردی یا رمز لازم نیست. |
| فرایند Node | `NODE_ENV=production`، `NEXT_TELEMETRY_DISABLED=1`، `PORT` یا سوئیچ CLI؛ `ECHO_BIND_ADDRESS` فقط برای entrypoint تصویر. |
| خواندن محتوای منتشرشده | `CONTENT_DATABASE_URL` برای reader؛ در TCP: `CONTENT_DATABASE_MODE=managed-tls`، `CONTENT_DB_TLS_HOST`، `CONTENT_DB_TLS_CA_FILE`. نبود URL، سایت خالی از محتوای DB می‌دهد، نه محیط آماده. |
| مدیریت برنامه | `ADMIN_DATABASE_URL`؛ TCP: `ADMIN_DATABASE_MODE=managed-tls`، `ADMIN_DB_TLS_HOST`، `ADMIN_DB_TLS_CA_FILE`؛ `ADMIN_ORIGIN` مبدأ دقیق HTTPS بدون `/` انتهایی برای Origin و کوکی. HTTP فقط loopback آزمایشی. |
| محیط CLI حساب | `ADMIN_DATABASE_URL`، `ADMIN_DATABASE_MODE`، `ADMIN_DB_TLS_HOST`، `ADMIN_DB_TLS_CA_FILE` با حساب عملیاتی؛ `ADMIN_ORIGIN` را نمی‌خواند. |
| مهاجرت/مجوزدهی درخواست | `MIGRATION_DATABASE_URL` مخصوص `pg` خام، پیش‌نیاز TLS طبق §۱۰؛ به runtime ندهید. |
| فراهم‌سازی گروه‌های محتوا | `MIGRATION_DATABASE_URL` بدون query، `MIGRATION_DATABASE_MODE=managed-tls`، `MIGRATION_DB_TLS_HOST`، `MIGRATION_DB_TLS_CA_FILE` در TCP. |
| SEO در runtime | `ECHO_PUBLIC_INDEXING=false`؛ `ECHO_SITE_ORIGIN` اختیاری، خالی تا تأیید origin. برای canonical باید HTTPS عمومیِ معتبر، بدون path/port/query/fragment باشد. Index نیاز به تأیید جداگانه دارد. |
| دریافت درخواست در runtime | `INQUIRIES_ENABLED=false` پیش‌فرض و الزام این مرحله. فقط مسیر مصوب §۱۵: `DATABASE_URL` (نویسنده)، `INQUIRY_DATABASE_MODE=managed-tls`، `INQUIRY_DB_TLS_HOST`، `INQUIRY_DB_TLS_CA_FILE`، `INQUIRY_ORIGIN` دقیق HTTPS، `INQUIRY_DIGEST_SECRET` مستقل حداقل ۳۲ نویسه، `INQUIRY_NETWORK_MODE=signed-proxy`، `INQUIRY_PROXY_SECRET` مستقل حداقل ۳۲ نویسه. `loopback` برای تست خصوصی نه پراکسی عمومی. |
| فرایند امضاکننده، در صورت مجوز | `INQUIRY_ORIGIN`، `INQUIRY_PROXY_SECRET`، `INQUIRY_INGRESS_BACKEND` (HTTP loopback ثابت)، `INQUIRY_INGRESS_BIND` و `INQUIRY_INGRESS_PORT` (پیش‌فرض `127.0.0.1` و `3001`)، `INQUIRY_INGRESS_TRUSTED_PEERS` و `INQUIRY_INGRESS_VERIFIED_IP_HEADER` (§۱۵). |
| عملیات درخواست | `OPERATOR_DATABASE_URL` برای list/show؛ TCP با `INQUIRY_OPERATOR_MODE=managed-tls` و `INQUIRY_DB_TLS_HOST`/`INQUIRY_DB_TLS_CA_FILE`. `ERASURE_DATABASE_URL`، `BACKUP_DATABASE_URL`، `RESTORE_DATABASE_URL` فقط مسیر محلی پشتیبانی‌شده؛ `INQUIRY_BACKUP_KEY` کلید مستقل ۳۲ بایت در قالب ۶۴ رقم hex. `db:cleanup` از `DATABASE_URL` خام استفاده می‌کند و `INQUIRY_DATABASE_MODE` را نمی‌خواند؛ برای زمان‌بندی واقعی بررسی و مجوز جدا لازم است. |

در verifier مشترک TCP، نام DNS در URL و تنظیم ثابت `*_DB_TLS_HOST` و گواهی باید مطابق باشد. CA یک گواهی PEM معتبر از مرجع تأییدشده (نه leaf، bundle یا کلید خصوصی)؛ URL بدون query/fragment/override، دارای user/password و نام پایگاه. در fixture سوکت Unix، mode/host/CA را خالی بگذارید و فقط از URL سوکت خصوصی تولیدشده استفاده کنید. اشتباه در گواهی یا نقش باید fail-closed شود: از تغییر TLS به cleartext یا تغییر سیاست نام میزبان اجتناب کنید.

نمونهٔ **غیراجرایی** فایل runtime در مسیر خصوصی (مقادیر ساختگی):

```dotenv
INQUIRIES_ENABLED=false
ECHO_PUBLIC_INDEXING=false
CONTENT_DATABASE_URL=postgresql://echo_public_login:{DB_PASSWORD_URLENCODED}@db.example.com:5432/echo_site
CONTENT_DATABASE_MODE=managed-tls
CONTENT_DB_TLS_HOST=db.example.com
CONTENT_DB_TLS_CA_FILE=/secure/echo/db-ca.pem
ADMIN_DATABASE_URL=postgresql://echo_admin_login:{DB_PASSWORD_URLENCODED}@db.example.com:5432/echo_site
ADMIN_DATABASE_MODE=managed-tls
ADMIN_DB_TLS_HOST=db.example.com
ADMIN_DB_TLS_CA_FILE=/secure/echo/db-ca.pem
ADMIN_ORIGIN=https://admin.example.com
```

## ۱۴. پیش‌نیاز ورودی مدیریت (R03)

تا تأیید مالک، در edge مسیر `/admin` و همهٔ زیرمسیرها (از جمله login، API و media خصوصی) بسته بماند. یک دروازهٔ **مستقل و fail-closed** با هویت فردی قابل ابطال و ترجیحاً MFA، یا مسیر خصوصی احراز هویت‌شدهٔ مصوب، لازم است. احراز هویت برنامه، کوکی `HttpOnly`، `SameSite=Strict` و `Secure` در HTTPS، CSRF و حدهای گروهی/حساب نباید جایگزین یا خاموش شوند. `ADMIN_ORIGIN` را برابر origin مرورگر در مسیر مصوب تنظیم کنید. پروکسی نباید `Origin` مرورگر را جعل کند. فقط پراکسی/مسیر مجاز به origin برنامه دسترسی داشته باشد؛ host alias، replica و شکل‌های دیگر مسیر باید همان قواعد را داشته باشند.

در staging مصوب از بیرون و از مسیر خصوصی با حساب مصنوعی مقایسه کنید: `curl -sS -o /dev/null -w '%{http_code}\n' "https://$SITE_HOST/admin/login"` باید در لبه رد شود؛ ورود عادی از مسیر خصوصی مجاز باید کار کند و درخواست بی‌نشست به API مدیریت رد شود. دسترسی مستقیم، ابطال هویت مستقل، ابطال نشست برنامه و عدم مصرف بودجهٔ login با ترافیک بیرونی را بررسی کنید. مسئول رخداد و رویهٔ خروج اپراتور، log کمینه و زمان بازیابی باید مصوب باشند. در `429` retry را متوقف و `Retry-After` را رعایت کنید؛ مهار را تأیید و مطابق [راهنمای R03](CONTENT-ADMIN.md#echo-408-r03--high--partial--admin-login-availability) تا پایان پنجره صبر کنید. تغییر گذرواژه صرفاً برای 429 یا پاک‌کردن شمارنده ممنوع؛ این تست محلی اثبات امنیت ورودی نیست.

## ۱۵. شرایط فعال‌سازی دریافت عمومی درخواست

در تمام مراحل این بسته `INQUIRIES_ENABLED=false`؛ مستقیم در loopback، POST باید `503` و بدون نوشتن باشد. از edge نمونه، مسیر رد می‌شود. هیچ دریافت عمومی مجاز نیست. پذیرش آینده طبق [P2-B1](P2-B1.md#network-identity--deployment-assumptions) و [عملیات درخواست](INQUIRY-OPERATIONS.md): مجوز مالک/حقوقی، سیاست حریم خصوصی FA/EN/AR، مسئول خواندن درخواست با مسیر محدود، مهلت نگهداری/پاک‌سازی، TLS خصوصی، سناریوی synthetic محدود، و مسیر امضاشدهٔ واقعی. پراکسی معمولی نمی‌تواند جایگزین امضا باشد.

- edge فقط POST دقیق `/api/inquiries` (بدون query) را به `scripts/inquiry-ingress.mjs` یا معادل مصوب بدهد. پیاده‌سازی فعلی فقط به backend HTTP **روی loopback فرایند امضاکننده** وصل می‌شود؛ توپولوژی container جداگانه با شبکهٔ bridge بدون اشتراک namespace با این اسکریپت کار نمی‌کند. اگر این قرارداد ممکن نیست، دریافت خاموش بماند.
- edge نشانی IP واقعی را از socket یا زنجیرهٔ احراز‌شده بگیرد، هدرهای جعلی forwarding/identity و `x-echo-client-*` را پاک کند و فقط یک هدر IP معتبرِ overwrite‌شده به signer بدهد؛ peerهای واقعی و دقیق با `INQUIRY_INGRESS_TRUSTED_PEERS` و نام هدر با `INQUIRY_INGRESS_VERIFIED_IP_HEADER`. فقط signer و برنامه راز مشترک مستقل داشته باشند؛ origin برنامه و signer مستقیم عمومی نباشند.
- پیام امضا پنج خط UTF-8 است: زمان Unix میلی‌ثانیه، IP خالص، `POST`، `/api/inquiries`، و UUID حروف‌کوچک `Idempotency-Key`. هدرهای `x-echo-client-time`، `x-echo-client-ip` و `x-echo-client-signature` (HMAC-SHA256 hex)، پنجرهٔ ±۳۰ ثانیه و ساعت همگام. فقط `INQUIRY_NETWORK_MODE=signed-proxy` در میزبانی. تنظیم app/signer و `INQUIRY_ORIGIN` باید دقیق باشد. این اطلاعات وارد log نشوند.
- پس از مجوز جدا، signer از ریشهٔ checkout عملیاتی با `node --env-file=/secure/echo/inquiry-ingress.env scripts/inquiry-ingress.mjs` شروع می‌شود. انتظار: listener خصوصی؛ foreground بی‌خروجی. معیار پذیرش staging: انتساب IP درست، رد امضای جعلی/منقضی و دسترسی مستقیم، محدودیت بدنه/مهلت/نرخ، `201` پس از commit، replay بدون رکورد دوم، خواندن با نقش مجزا، پاک‌سازی مصنوعی از مسیر مصوب و نبود PII در log. ابتدا و انتهای پنجرهٔ آزمایش، ورودی بسته باشد؛ در رخداد دوباره هم در runtime و هم در edge آن را ببندید. هیچ sender یا notification خودکاری فعال نیست.

## ۱۶. مدیریت محتوا و نمونه‌کار

در مرورگر روی راه خصوصی §۱۴، پس از ساخت حساب و بررسی سه زبان، `/admin` ← `New portfolio item` ← slug ثابت، نوع `Internal project`، وضعیت `Draft`. هر سه ورودی `Title`، `Summary` و `Description` را کامل کنید. `Add link` در `Verified links` نشانی HTTPS ریشهٔ دامنهٔ جداگانه و مصوب، و برچسب FA/EN/AR را می‌گیرد؛ تا تأیید URL، لینک اضافه نکنید. `Save item`؛ `Edit` برای اصلاح. برچسب پیشنهادی `مشاهده پیش‌نمایش` / `View preview` / `معاينة العرض` است. این یک پیوند موجود در بخش پیوندهای صفحهٔ جزئیات است، نه فیلد تازه یا دکمهٔ hardcode‌شده. وجود HTTPS در ورودی جای بررسی واقعی میزبان و مجوز انتشار را نمی‌گیرد.

در تمرین محلی، ابتدا عنوان و slug در `/fa/work` و معادل‌ها دیده نشوند؛ جزئیات پیش‌نویس باید ۴۰۴ بماند. فقط بعد از تأیید مالک، حق بازنشر دارایی، بازبینی بومی/ویراستاری سه زبان و پذیرش بستهٔ مستقل، `Publish` (یا `Published` و `Save item` در ویرایشگر) را برای رکورد مجاز استفاده کنید. در rehearsal فقط URL مصنوعی و DB موقت. سه route جزئیات، برچسب و مقصد پیوند، metadata و رفتار تازه‌سازی را بررسی کنید. برای به‌روزرسانی، `Edit` → ذخیره و بازبینی سه زبان؛ برای بازپس‌گیری `Unpublish` (یا `Draft` و `Save item`) و سپس ۴۰۴ جزئیات، حذف از فهرست و ورودی sitemap و ۴۰۴ media صرفاً پیش‌نویس را کنترل کنید. حذف عمومی بستهٔ ایستا عملیات جداگانه است؛ unpublish دسترسی به میزبان دمو را قطع نمی‌کند. تصاویر مجازِ JPEG/PNG/WebP حداکثر ۸ MiB ورودی‌اند و به WebP بدون metadata تبدیل می‌شوند؛ مجوز عکس و alt سه‌زبانه را قبل از استفاده بررسی کنید. [پیشنهاد متن و جزئیات دمو](RESTAURANT-PORTFOLIO-DRAFT.md) و [راهنمای پنل](CONTENT-ADMIN.md#content-workflow).

## ۱۷. بستهٔ ایستا و میزبانی جداگانه

در ریشهٔ checkout با Python ≥۳٫۱۱ و `unzip`، ورودی مالک را دست‌نخورده نگه دارید. بسته‌ساز قبل از استخراج هش، مسیرها، انواع فایل و حد اندازه را بررسی می‌کند؛ فایل‌ها در مسیر موقت جدا کپی می‌شوند و حافظهٔ اصلی برنامه یا `public/` تغییر نمی‌کند. نام خروجی باید جدید باشد:

```bash
umask 077
out="$PWD/test-results/restaurant-fa-v1"
install -d "$out"
python3 scripts/package-restaurant-demo.py restaurant-fa.zip "$out/restaurant-fa-v1.zip"
unzip -tq "$out/restaurant-fa-v1.zip"
install -d -m 700 "$PWD/.local"
root=$(mktemp -d "$PWD/.local/echo-demo.XXXXXXXX")
unzip -q "$out/restaurant-fa-v1.zip" -d "$root/showcase"
xvfb-run -a -s '-screen 0 1600x1000x24 -nolisten tcp' \
  /usr/bin/python3 scripts/rehearse-restaurant-demo.py "$root" "$out"
```

جایگزین برای مرور دستی، `python3 -m http.server 8080 --bind 127.0.0.1 --directory "$root/showcase"` پس از بررسی آزادبودن پورت؛ مسیر `/` و `/fa/counter/` و `/fa/cookbook/` را باز کنید و در پایان برنامه را با Ctrl+C متوقف کنید. خروجی: root فارسی RTL، دو پیوند نسبی، فایل‌های کامل و مجوزها. شکست checksum/route: بسته را سرو نکنید. برای انتشار جداگانه و مصوب، محتویات ZIP (نه ZIP ورودی یا کل checkout) را در document root ایستای HTTPS با `index.html` دایرکتوری، بدون directory listing، بدون SPA fallback، اسکریپت یا سمت سرور و بدون کوکی مشترک EchoDevs قرار دهید. مسیر پیش‌نمایش خصوصی یا محدود، `X-Robots-Tag: noindex, nofollow` روی **همه** پاسخ‌های پیش‌نمایش و بدون indexing؛ `robots.txt` کنترل دسترسی نیست. inline handlerهای نسخهٔ اصلی به CSP سازگار نیاز دارند؛ تنظیم آزمایش‌نشده یا افزودن استثناهای این دمو به CSP برنامهٔ اصلی مجاز نیست. پیش از هر انتشار واقعی، حقوق بازنشر عکس‌ها جدا تأیید شود. هنگام شکست، نسخهٔ ایستای قبلی را برگردانید یا مسیر را ببندید و در صورت لزوم پیوند را unpublish کنید.

## ۱۸. بررسی پس از استقرار

از میزبان خصوصی روی برنامه و پس از مجوز، از بیرون روی edge معتبر (با URL و CA واقعی و **بدون** `curl -k`). اجرای نمونه در میزبان Node، بدون اعتبارنامهٔ مهاجرت در سرویس:

```bash
curl -fsS http://127.0.0.1:3000/robots.txt
curl -fsS http://127.0.0.1:3000/sitemap.xml
curl -sS -o /dev/null -w '%{http_code}\n' -X POST http://127.0.0.1:3000/api/inquiries
for locale in fa en ar; do
  curl -fsS -o /dev/null "https://$SITE_HOST/$locale/work"
done
```

پیش‌نمایش: robots ممنوع، sitemap خالی، `noindex, nofollow`، `503` برنامه برای POST و عدم ثبت رکورد، محتوای پایگاه مصوب در هر سه زبان، ۴۰۴ واقعی برای slug و media پیش‌نویس. وجود `200` برای Work ممکن است صفحهٔ خالی باشد: یک رکورد مصنوعی مجاز یا دادهٔ مصوب و رسانهٔ شناخته‌شده را واقعاً بررسی کنید. سمت DB، با پروفایل TLS و login واقعی هر نقش `SELECT current_user, current_database();` و با `psql -X` بررسی کنید: reader فقط `SELECT` از `published_*` و بدون دسترسی به جدول خام/`inquiries`؛ admin فقط DML محتوایی و بدون `inquiries`، `schema_migrations` و DDL؛ نویسنده در صورت وجود فقط grantهای §۱۱؛ اپراتور فقط نقش مصوب. با `has_table_privilege` و بررسی عضویت/مالکیت، و در staging مصنوعی با queryهای موفق/ردشدهٔ جدا، نتایج را ثبت کنید. آزمون‌های ریشهٔ checkout آزمایشی:

```bash
npm run test:content-admin
node --conditions=react-server scripts/test-content-tls.mjs
npm run test:inquiries -- --http
npm run test:operations
npm run rehearse:content-admin
```

این آزمون‌ها از PostgreSQL موقت و loopback استفاده می‌کنند، نه DB انتخابی اپراتور. آزمون inquiry ممکن است API را فقط در فرایند منزوی و با دادهٔ مصنوعی به‌کار گیرد. از staging پذیرش مستقل برای مرورگر/موبایل، navigation/theme/RTL/keyboard/zoom، بازیابی، امنیت و بررسی گزارش‌های بدون داده لازم است. در صورت شکست پیش‌نمایش را باز نکنید؛ ابتدا علت و مالک رفع مشخص شوند.

## ۱۹. گزارش‌ها و کنترل‌های عملیاتی

روی میزبان مصوب، در صورت استفاده از systemd با نام نمونهٔ واحد `echo-app.service`: `systemctl status echo-app.service` و `journalctl -u echo-app.service --since '15 minutes ago'` را در ترمینال خصوصی ببینید. نسخه، زمان، وضعیت HTTP، خطای storage، نرخ/latency و تعداد `429` و خطای backup را کمینه ثبت کنید. متن فرم، query حساس، IP خام خارج از سیاست مصوب، رمز و URL DB، session/CSRF و envelope امضا را ثبت نکنید. گزارش سلامت liveness را از readiness محتوای DB جدا کنید. اپراتور هشدار، گواهی/چرخش، خطای jobها، پرشدن ذخیره و escalation باید قبل از پذیرش تعیین شود. گزارش‌های مشکوک را خارج از سیستم حفاظت‌شده کپی نکنید.

## ۲۰. پشتیبان کامل و بازیابی

هدف: همهٔ schema/data، درخواست و state مربوط، محتوای پیش‌نویس و منتشرشده، رسانهٔ `bytea`، حساب/نشست مدیر و تاریخچهٔ مهاجرت. نسخه، نقش/عضویت/مالکیت، grantهای سطح DB و schema، محدودیت اتصال، قواعد شبکه، تنظیمات عملیاتی، secrets و CA را **جدا** و با کنترل دسترسی نگه دارید. `pg_dump` نقش‌های سراسری و تنظیمات میزبان را نمی‌گیرد. برای کلاستر اختصاصی، DBA می‌تواند از `pg_dumpall --dbname='service=echo_dba' --roles-only --no-role-passwords` در مخزن رمزنگاری‌شده استفاده کند؛ قبل از بازسازی فقط نقش‌ها، membership و grantهای مربوط را استخراج و بازبینی کنید. رمز login را از سیاست مصوب دوباره فراهم کنید؛ هرگز dump سراسری را کورکورانه روی کلاستر دیگر اجرا نکنید. در محیط مدیریت‌شده از snapshot/PITR تأییدشده یا نقش دسترسی مورد تأیید میزبان استفاده کنید. ابزار [inquiry](INQUIRY-OPERATIONS.md#7-encrypted-logical-backup--restore) فقط snapshot محلی محدود درخواست است، نه پشتیبان کامل.

الگوی عملیات با ابزارهای اصلی 18.x روی ایستگاه عملیاتی خصوصی؛ `BACKUP_DIR` حتماً یک **مخزن رمزنگاری‌شدهٔ از قبل mount‌شده**، با دسترسی محدود، خارج از app/artifacts، و نام مقصد جدید باشد. این مثال دادهٔ بدون رمز به دیسک معمولی نمی‌نویسد؛ export برای ارسال باید جدا رمز شود. سرویس‌های `echo_backup` و `echo_restore` در libpq با TLS مانند §۹، حساب محدود مصوبِ پوشش‌دهندهٔ همهٔ جدول‌ها (یا مالک مجاز در پنجرهٔ کنترل‌شده)، و مقصد بازیابی جداگانه. این فرمان‌ها روی دادهٔ واقعی اجرا نشده‌اند:

```bash
umask 077
artifact=$(mktemp -d "$BACKUP_DIR/echo-pg.XXXXXXXX")
pg_dump --dbname='service=echo_backup' --format=custom --file="$artifact/echo.dump"
pg_restore --list "$artifact/echo.dump"
(cd "$artifact" && sha256sum echo.dump > SHA256SUMS && sha256sum -c SHA256SUMS)
psql 'service=echo_restore' -X -v ON_ERROR_STOP=1 -c 'SELECT current_database(), current_user;'
pg_restore --dbname='service=echo_restore' --exit-on-error --single-transaction "$artifact/echo.dump"
node --env-file=/secure/echo/restore-verify.env scripts/migrate.mjs --verify
```

بازیابی را فقط در **کلاستر/پایگاه ایزولهٔ خالی** با نام و نقش تأییدشده انجام دهید؛ نقش‌های لازم برای owner/grantهای dump را ابتدا بازسازی کنید. اگر نگاشت نقش دیگری لازم است، گزینه‌های `--no-owner --no-acl` طرح جداگانهٔ بازسازی کامل مالکیت و grantها می‌خواهند؛ به‌صورت پیش‌فرض از آن‌ها استفاده نکنید. CREATE DATABASE، database-level ACL و تنظیمات کلاینت را مستقل از archive بازسازی و بررسی کنید. هیچ `--clean` یا بازنویسی هدف واقعی در این رویه نیست. پس از restore، تعداد و نشانگرهای مصنوعی inquiry و محتوا/پیش‌نویس، checksum ledger، هش و دسترسی رسانهٔ WebP، membership و رد نقش‌ها، ورود و ابطال نشست‌ها و سازگاری نسخه را در محیط جدا کنترل کنید. نشست‌های بازیابی‌شده را پیش از بازکردن دسترسی طبق رویهٔ مصوب بی‌اعتبار کنید (با مسئول مجاز و CLI حساب؛ نه انتشار نشست قدیمی). حذف‌های پس از backup و state replay/راز متناظر را با سیاست حقوقی و اپراتور هماهنگ کنید؛ دادهٔ حذف‌شده را بازنگردانید. کلید بازیابی، retention، آزمون زمان بازیابی و RPO/RTO با مالک. در این VM ابزارهای اصلی `pg_dump`، `pg_dumpall` و `pg_restore` موجود نبودند؛ تمرین backup/restore کامل باز است و تمرین موفقِ inquiry جای آن را نمی‌گیرد.

## ۲۱. ارتقا و بازگشت

روی checkout و runner نسخه‌دار، نسخهٔ جاری و بعدی، schema compatibility، digest تصویر/بستهٔ وب، ZIP دمو و backup را ثبت کنید. اول restore آزمایشی و کنترل `--verify` نسخهٔ مناسب؛ قبل از ارتقا، ورود قدیمی و ترافیک ناسازگار را drain/stop کنید، مهاجرت و مجوزدهی را مستقل انجام دهید، نسخهٔ تازه را خصوصی شروع کنید و §۱۸ را تکرار کنید. اگر فقط فایل دمو مشکل دارد، بستهٔ قبلی یا حالت بسته را برگردانید و URL را بررسی کنید. اگر نسخهٔ برنامه پس از تغییر schema می‌شکند، بازگرداندن image به‌تنهایی امن فرض نمی‌شود (خصوصاً ۰۰۴). ورودی را بسته نگه دارید، سازگاری SQL و قرارداد نشست را بررسی کنید و در اولویت اصلاح رو‌به‌جلو یا restore ایزولهٔ آزموده و تصمیم صریح دربارهٔ داده‌های جدید/حذف‌شده قرار دهید. تعویض هدف بازیابی و بازگشایی فقط با تأیید جدا.

## ۲۲. پذیرش باز و مجوز انتشار

A14 و وضعیت ECHO-402–408 و R01–R07 بدون تغییر است. ECHO-607/702 آماده‌سازی محلی است؛ تأیید میزبان، TLS پایگاه واقعی و تفکیک نقش‌ها (R01)، دروازه و بازیابی مدیریت (R03)، شبکه و runtime واقعی OCI در صورت انتخاب، restore کامل/rollback مرحله‌ای، جریان کامل دریافت تا خواندن، حریم خصوصی/امنیت/دسترس‌پذیری، تأیید محتوای سه‌زبانه، مالک/DNS/گواهی/حق بازنشر و آزمون release در revision تأییدشده باقی‌اند. R02 بدون تغییر وضعیت؛ Batch B آغاز نشده. [تصمیم A13](DECISIONS.md) دربارهٔ تحلیل خصوصی V1 همچنان سد انتشار است تا پذیرش یا تصمیم جداگانهٔ تغییر دامنه. نه indexing فعال شده، نه پذیرش hosted، نه انتشار نمونه‌کار.

## ۲۳. عیب‌یابی

| نشانه | بررسی بی‌خطر / انتظار |
|---|---|
| `ERR_SWC_NATIVE_CACHE` یا شکست `next typegen` | پس از بررسی معماری و نصب قفل‌شده، cache خصوصی با اجداد غیرقابل جایگزینی بسازید. روی Linux با `/tmp` دارای sticky bit و مالک root: `export SWC_NATIVE_BINDING_CACHE="$(mktemp -d /tmp/echo-swc.XXXXXXXX)"`؛ برای سرویس mount خصوصیِ قابل‌نوشتن به کاربر بدهید. checkout یا temp گروه‌نوشتنی ممکن است از سوی SWC رد شود. تنظیمات امنیتی cache یا مجوز میزبان را دور نزنید. |
| `sharp` بار نمی‌شود | دستور تبدیل §۵؛ گرهٔ glibc/معماری و optional dependencies را بررسی کنید. |
| `Ready in` اما HTTP شکست می‌خورد | `curl` واقعی و `ss -ltn`، خطای راه‌اندازی پس از چاپ banner و `.next/BUILD_ID` را بررسی کنید؛ وجود banner معادل سلامت نیست. |
| محتوا نیست یا رسانه `404/503` | ابتدا publish بودن، اتصال reader/admin جداگانه، TLS و grant روی view را بررسی کنید. draft نباید عمومی شود؛ به runtime دسترسی مالک ندهید. |
| خطای TLS یا checksum | تطبیق DNS و CA؛ `--verify` با نسخهٔ صحیح؛ تنظیمات verifier مشترک را با `pg` خام مخلوط نکنید. SQL اعمال‌شده و TLS را دستکاری نکنید. |
| login رد می‌شود یا `429` | origin واقعی HTTPS، دروازه، انقضای پنجره و ابطال نشست ۰۰۴؛ مطابق §۱۴، بدون خاموش‌کردن محدودکننده. |
| asset دمو `404` | ساختار کامل ZIP، index دایرکتوری و حساسیت حروف مسیر را بررسی کنید. فایل مشترک را به CDN یا API برنامه متصل نکنید. |

### محدودهٔ ممیزی قابلیت حمل

مسیرهای اجرای فعال `src/`، اسکریپت‌ها، تنظیمات، lockfile و CI بررسی شد: نیاز اجرایی به ارائه‌دهندهٔ قبلی پیدا نشد. CI GitHub برای همین مخزن است، فرمان‌های ساخت آن محلی هم اجرا می‌شوند و کاری برای deploy ندارد. رکوردهای تاریخی و برنامه‌های بررسی قبلی دست‌نخورده‌اند و دستور استقرار جدید محسوب نمی‌شوند. مسیر HTTP، Node، PostgreSQL و بستهٔ ایستا وابستگی میزبانی اختصاصی ندارند؛ هیچ ارائه‌دهنده، دامنه یا مسیر اعتماد جدیدی تأیید نشده است.

### نتیجهٔ تمرین محلی و محدودیت آن

- تمرین اولیه روی تغییرات محلی `integration/v1-staging-candidate` با مبنای `1f787606fb7bb2477856e4b9caae1385d970f22d` انجام شد. نصب قفل‌شده، lint، typecheck، ۵۰۴ آزمون واحد، build و smoke هجده سند و ۶۲ مقصد محلی موفق شدند. `qa:validate` و محافظ فایل مرجع نیز اجرا شدند. برای نتایج رسمیِ ثبت‌شده پس از commit، [تاریخچهٔ QA](../qa/results/automated.jsonl) را ببینید.
- نصب production-only و تبدیل واقعی PNG به WebP با `sharp` ۰٫۳۵٫۵ موفق بود. ابتدا آزمایش تنظیم `HOSTNAME` به‌تنهایی به bind پیش‌فرض Next انجامید و سریع متوقف شد؛ هیچ پایگاه یا راز واقعی به فرایند داده نشده بود. آزمون اصلاح‌شده با `node --env-file … next start --hostname 127.0.0.1 --port …`، `ss` (فقط loopback)، HTTP سلامت، 503 درخواست غیرفعال و خروج `143` با `SIGTERM` و بسته‌شدن listener را تأیید کرد. bind خارج از loopback یا شبکهٔ OCI بخشی از پذیرش نیست.
- روی PostgreSQL موقت ۱۸٫۶، `migrate`/`--verify`، دو ابزار نقش و `admin-account create/list` با فایل‌های جدا و دادهٔ مصنوعی موفق بودند. آزمون محتوا/مدیر **۲۷**، درخواست HTTP **۵۱** (۱۶ مورد skip در انتخاب suite)، عملیات/بازیابی محدود درخواست **۱۴** و fixture امنیت ورودی **۶** موفق بودند. آزمون TLS **۸۳** assertion، از جمله موفقیت `verify-full` با CA درست و رد CA و نام نادرست در مسیر خام CLI (فقط fixture)، موفق بود. شمارش‌های قدیمی مهاجرت در دو آزمون inquiry با `--verify` جایگزین شد؛ هیچ مهاجرت واقعی تغییر نکرد.
- تمرین WebKit مدیر از draft تا publish و sign-out، سه برچسب preview و ویژگی‌های پیوند را با URL مصنوعی (بدون بازکردن مقصد) بررسی کرد. دو مسیر دمو در دو اندازه و نتایج شبیه‌سازی، در [سند دمو](RESTAURANT-PORTFOLIO-DRAFT.md) ثبت شده‌اند. این تمرین جای آزمون مرورگرهای دیگر، ابزارهای کمکی یا تأیید انسانی نیست.
- نصب اولیهٔ باینری SWC به دلیل cache نامعتبر شکست خورد؛ آزمون‌ها با مسیر خصوصیِ معتبر (§۲۳) دوباره اجرا و موفق شدند. هیچ بررسی TLS، حساب، نقش یا ورودی برنامه برای عبور از آزمون‌ها خاموش نشد. اجرای کانتینر، Nginx، پذیرش میزبان و backup/restore کامل انجام نشده‌اند.
