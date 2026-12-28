-- Additive content-management schema and authenticated admin state.
-- Existing inquiry tables, roles and controls are intentionally untouched.

CREATE TABLE media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mime_type text NOT NULL CHECK (mime_type = 'image/webp'),
  width integer NOT NULL CHECK (width BETWEEN 1 AND 4096),
  height integer NOT NULL CHECK (height BETWEEN 1 AND 4096),
  byte_size integer NOT NULL CHECK (byte_size BETWEEN 1 AND 2097152),
  sha256 text NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
  data bytea NOT NULL CHECK (octet_length(data) BETWEEN 1 AND 2097152),
  alt_fa text CHECK (alt_fa IS NULL OR char_length(alt_fa) BETWEEN 1 AND 300),
  alt_en text CHECK (alt_en IS NULL OR char_length(alt_en) BETWEEN 1 AND 300),
  alt_ar text CHECK (alt_ar IS NULL OR char_length(alt_ar) BETWEEN 1 AND 300),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order BETWEEN 0 AND 1000000),
  name_fa text CHECK (name_fa IS NULL OR char_length(name_fa) BETWEEN 1 AND 140),
  name_en text CHECK (name_en IS NULL OR char_length(name_en) BETWEEN 1 AND 140),
  name_ar text CHECK (name_ar IS NULL OR char_length(name_ar) BETWEEN 1 AND 140),
  role_fa text CHECK (role_fa IS NULL OR char_length(role_fa) BETWEEN 1 AND 180),
  role_en text CHECK (role_en IS NULL OR char_length(role_en) BETWEEN 1 AND 180),
  role_ar text CHECK (role_ar IS NULL OR char_length(role_ar) BETWEEN 1 AND 180),
  image_media_id uuid REFERENCES media_assets(id) ON DELETE SET NULL,
  profile_url text CHECK (profile_url IS NULL OR (char_length(profile_url) BETWEEN 12 AND 500 AND profile_url ~ '^https://')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    status = 'draft' OR (
      btrim(coalesce(name_fa, '')) <> '' AND btrim(coalesce(name_en, '')) <> '' AND btrim(coalesce(name_ar, '')) <> ''
      AND btrim(coalesce(role_fa, '')) <> '' AND btrim(coalesce(role_en, '')) <> '' AND btrim(coalesce(role_ar, '')) <> ''
    )
  )
);

CREATE TABLE portfolio_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 1 AND 80),
  kind text NOT NULL CHECK (kind IN ('client', 'internal')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order BETWEEN 0 AND 1000000),
  title_fa text CHECK (title_fa IS NULL OR char_length(title_fa) BETWEEN 1 AND 160),
  title_en text CHECK (title_en IS NULL OR char_length(title_en) BETWEEN 1 AND 160),
  title_ar text CHECK (title_ar IS NULL OR char_length(title_ar) BETWEEN 1 AND 160),
  summary_fa text CHECK (summary_fa IS NULL OR char_length(summary_fa) BETWEEN 1 AND 500),
  summary_en text CHECK (summary_en IS NULL OR char_length(summary_en) BETWEEN 1 AND 500),
  summary_ar text CHECK (summary_ar IS NULL OR char_length(summary_ar) BETWEEN 1 AND 500),
  description_fa text CHECK (description_fa IS NULL OR char_length(description_fa) BETWEEN 1 AND 6000),
  description_en text CHECK (description_en IS NULL OR char_length(description_en) BETWEEN 1 AND 6000),
  description_ar text CHECK (description_ar IS NULL OR char_length(description_ar) BETWEEN 1 AND 6000),
  links jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(links) = 'array' AND jsonb_array_length(links) <= 8),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    status = 'draft' OR (
      btrim(coalesce(title_fa, '')) <> '' AND btrim(coalesce(title_en, '')) <> '' AND btrim(coalesce(title_ar, '')) <> ''
      AND btrim(coalesce(summary_fa, '')) <> '' AND btrim(coalesce(summary_en, '')) <> '' AND btrim(coalesce(summary_ar, '')) <> ''
      AND btrim(coalesce(description_fa, '')) <> '' AND btrim(coalesce(description_en, '')) <> '' AND btrim(coalesce(description_ar, '')) <> ''
    )
  )
);

CREATE TABLE portfolio_media (
  portfolio_id uuid NOT NULL REFERENCES portfolio_items(id) ON DELETE CASCADE,
  media_id uuid NOT NULL REFERENCES media_assets(id) ON DELETE CASCADE,
  position integer NOT NULL CHECK (position BETWEEN 0 AND 12),
  PRIMARY KEY (portfolio_id, media_id),
  UNIQUE (portfolio_id, position)
);

CREATE TABLE contact_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order BETWEEN 0 AND 1000000),
  kind text NOT NULL CHECK (kind IN ('email', 'phone', 'link')),
  value text NOT NULL CHECK (char_length(value) BETWEEN 3 AND 500),
  label_fa text CHECK (label_fa IS NULL OR char_length(label_fa) BETWEEN 1 AND 100),
  label_en text CHECK (label_en IS NULL OR char_length(label_en) BETWEEN 1 AND 100),
  label_ar text CHECK (label_ar IS NULL OR char_length(label_ar) BETWEEN 1 AND 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    status = 'draft' OR (
      btrim(coalesce(label_fa, '')) <> '' AND btrim(coalesce(label_en, '')) <> '' AND btrim(coalesce(label_ar, '')) <> ''
    )
  )
);

-- Admin authentication state. No default account or credential is inserted.
CREATE TABLE admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE CHECK (email = lower(email) AND email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' AND char_length(email) <= 254),
  password_hash text NOT NULL CHECK (password_hash ~ '^scrypt\$(16384|32768|65536)\$8\$1\$[0-9a-f]{32}\$[0-9a-f]{128}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  disabled_at timestamptz
);

CREATE TABLE admin_sessions (
  token_hash text PRIMARY KEY CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  user_id uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  csrf_token text NOT NULL CHECK (csrf_token ~ '^[A-Za-z0-9_-]{32,128}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL CHECK (expires_at > created_at)
);
CREATE INDEX admin_sessions_expiry_idx ON admin_sessions (expires_at);
CREATE INDEX admin_sessions_user_idx ON admin_sessions (user_id);

CREATE TABLE admin_login_attempts (
  key text PRIMARY KEY CHECK (key = 'global' OR key ~ '^[0-9a-f]{64}$'),
  window_start timestamptz NOT NULL,
  attempts integer NOT NULL CHECK (attempts BETWEEN 1 AND 1000)
);

-- Least-privilege public projections. Public content logins receive SELECT on
-- these views only, never on base tables, drafts or inquiry records.
CREATE VIEW published_portfolio WITH (security_barrier = true) AS
  SELECT id, slug, kind, sort_order, title_fa, title_en, title_ar,
         summary_fa, summary_en, summary_ar, description_fa, description_en, description_ar,
         links, created_at, updated_at
  FROM portfolio_items WHERE status = 'published';

CREATE VIEW published_portfolio_media WITH (security_barrier = true) AS
  SELECT pm.portfolio_id, pm.media_id, pm.position, m.width, m.height,
         m.alt_fa, m.alt_en, m.alt_ar
  FROM portfolio_media pm
  JOIN portfolio_items p ON p.id = pm.portfolio_id
  JOIN media_assets m ON m.id = pm.media_id
  WHERE p.status = 'published';

CREATE VIEW published_team_members WITH (security_barrier = true) AS
  SELECT id, sort_order, name_fa, name_en, name_ar, role_fa, role_en, role_ar,
         image_media_id, profile_url, created_at, updated_at
  FROM team_members WHERE status = 'published';

CREATE VIEW published_contact_channels WITH (security_barrier = true) AS
  SELECT id, sort_order, kind, value, label_fa, label_en, label_ar, created_at, updated_at
  FROM contact_channels WHERE status = 'published';

CREATE VIEW published_media WITH (security_barrier = true) AS
  SELECT m.id, m.mime_type, m.width, m.height, m.byte_size, m.sha256, m.data,
         m.alt_fa, m.alt_en, m.alt_ar
  FROM media_assets m
  WHERE EXISTS (
    SELECT 1 FROM portfolio_media pm JOIN portfolio_items p ON p.id = pm.portfolio_id
    WHERE pm.media_id = m.id AND p.status = 'published'
  ) OR EXISTS (
    SELECT 1 FROM team_members t WHERE t.image_media_id = m.id AND t.status = 'published'
  );

-- Owner-approved seed: GraphDesk is an internal Echo Devs product under active
-- development. No stack, links, client, metrics or contributions are invented.
INSERT INTO portfolio_items (id, slug, kind, status, sort_order,
  title_fa, title_en, title_ar,
  summary_fa, summary_en, summary_ar,
  description_fa, description_en, description_ar, links)
VALUES (
  '00000000-0000-4000-8000-000000000001', 'graphdesk', 'internal', 'published', 0,
  'GraphDesk', 'GraphDesk', 'GraphDesk',
  'GraphDesk یک محصول داخلی اکو دوز است که در حال توسعه فعال قرار دارد.',
  'GraphDesk is an internal Echo Devs product under active development.',
  'GraphDesk منتج داخلي من إيكو ديفز قيد التطوير النشط.',
  'گراف‌دسک به‌صورت داخلی در اکو دوز در حال ساخت است و هنوز نسخه نهایی یا نتایج مشتری برای انتشار ندارد. جزئیات تأییدشده پس از آماده‌شدن در همین صفحه منتشر می‌شود.',
  'GraphDesk is being developed internally by Echo Devs. It is not a completed or released product, and no client results, screenshots, links or verified capabilities are published yet.',
  'يُطوَّر GraphDesk داخليًا في إيكو ديفز. ليس منتجًا مكتملًا أو مُصدرًا بعد، ولم تُنشر له نتائج عملاء أو لقطات أو روابط أو قدرات موثقة.',
  '[]'::jsonb
);

-- Owner-approved public email channel.
INSERT INTO contact_channels (id, status, sort_order, kind, value, label_fa, label_en, label_ar)
VALUES (
  '00000000-0000-4000-8000-000000000002', 'published', 0, 'email', 'echodevs.team@gmail.com',
  'ایمیل', 'Email', 'البريد الإلكتروني'
);
