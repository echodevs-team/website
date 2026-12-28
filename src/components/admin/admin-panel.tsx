"use client";

import { useId, useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type {
  AdminContactChannel, AdminPortfolioItem, AdminTeamMember, ContactInput, ContactKind,
  LocalizedString, PortfolioInput, PortfolioKind, PortfolioLink, TeamInput,
} from "@/lib/content/types";

const localeOrder = ["fa", "en", "ar"] as const;
const localeLabel: Record<(typeof localeOrder)[number], string> = {
  fa: "Persian (FA)", en: "English (EN)", ar: "Arabic (AR)",
};
const emptyLocalized = (): LocalizedString => ({ fa: "", en: "", ar: "" });
const emptyPortfolio = (): PortfolioInput => ({
  status: "draft", slug: "", kind: "internal", title: emptyLocalized(),
  summary: emptyLocalized(), description: emptyLocalized(), links: [], mediaIds: [],
});
const emptyTeam = (): TeamInput => ({
  status: "draft", name: emptyLocalized(), role: emptyLocalized(), imageMediaId: null, profileUrl: null,
});
const emptyContact = (): ContactInput => ({
  status: "draft", kind: "email", value: "", label: emptyLocalized(),
});

function toPortfolioInput(item: AdminPortfolioItem): PortfolioInput {
  return {
    status: item.status, slug: item.slug, kind: item.kind,
    title: { ...item.title }, summary: { ...item.summary }, description: { ...item.description },
    links: item.links.map((link) => ({ label: { ...link.label }, url: link.url })),
    mediaIds: [...item.mediaIds],
  };
}
function toTeamInput(item: AdminTeamMember): TeamInput {
  return {
    status: item.status, name: { ...item.name }, role: { ...item.role },
    imageMediaId: item.imageMediaId, profileUrl: item.profileUrl,
  };
}
function toContactInput(item: AdminContactChannel): ContactInput {
  return { status: item.status, kind: item.kind, value: item.value, label: { ...item.label } };
}

function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Request failed";
}

function LocalizedField({ label, value, onChange, multiline = false }: {
  label: string; value: LocalizedString;
  onChange: (value: LocalizedString) => void; multiline?: boolean;
}) {
  const id = useId();
  return (
    <fieldset className="admin-fieldset">
      <legend>{label}</legend>
      <div className="admin-locale-grid">
        {localeOrder.map((locale) => (
          <div className="admin-field" key={locale}>
            <label htmlFor={`${id}-${locale}`}>{localeLabel[locale]}</label>
            {multiline ? <textarea id={`${id}-${locale}`} dir={locale === "en" ? "ltr" : "rtl"}
              rows={4} value={value[locale]} onChange={(event) => onChange({ ...value, [locale]: event.target.value })} />
              : <input id={`${id}-${locale}`} dir={locale === "en" ? "ltr" : "rtl"}
                value={value[locale]} onChange={(event) => onChange({ ...value, [locale]: event.target.value })} />}
          </div>
        ))}
      </div>
    </fieldset>
  );
}

function MediaUploader({ csrfToken, onUploaded }: { csrfToken: string; onUploaded: (id: string) => void }) {
  const id = useId();
  const [file, setFile] = useState<File | null>(null);
  const [alt, setAlt] = useState<LocalizedString>(emptyLocalized());
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [fileKey, setFileKey] = useState(0);

  async function upload() {
    if (!file) { setError("Choose an image file first"); return; }
    setError(null); setPending(true);
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("alt_fa", alt.fa); form.set("alt_en", alt.en); form.set("alt_ar", alt.ar);
      const response = await fetch("/admin/api/media", {
        method: "POST", credentials: "same-origin",
        headers: { "X-CSRF-Token": csrfToken }, body: form,
      });
      const data = await response.json().catch(() => null) as { asset?: { id: string }; error?: { message?: string } } | null;
      if (!response.ok || !data?.asset) throw new Error(data?.error?.message ?? "Upload failed");
      onUploaded(data.asset.id);
      setFile(null); setAlt(emptyLocalized()); setFileKey((key) => key + 1);
    } catch (uploadError) {
      setError(errorText(uploadError));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="admin-upload">
      <h3>Upload image</h3>
      <p className="admin-muted">JPEG, PNG or WebP. Re-encoded to WebP, max 4096px and 2 MiB, metadata removed.</p>
      <div className="admin-field">
        <label htmlFor={`${id}-file`}>Image file</label>
        <input key={fileKey} id={`${id}-file`} type="file" accept="image/jpeg,image/png,image/webp"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
      </div>
      <LocalizedField label="Image alt text" value={alt} onChange={setAlt} />
      {error && <p className="admin-error" role="alert">{error}</p>}
      <button className="admin-button" type="button" onClick={upload} disabled={pending}>{pending ? "Uploading…" : "Upload image"}</button>
    </div>
  );
}

function MediaPreview({ id, onRemove }: { id: string; onRemove?: () => void }) {
  return (
    <li className="admin-media-item">
      <Image src={`/admin/api/media/${id}`} alt="" width={160} height={110} unoptimized className="admin-media-preview" />
      <code>{id.slice(0, 8)}…</code>
      {onRemove && <button type="button" className="admin-button admin-button-small" onClick={onRemove}>Remove</button>}
    </li>
  );
}

function PortfolioEditor({ form, setForm, csrfToken, busy, onSubmit, onCancel }: {
  form: { id: string | null; value: PortfolioInput };
  setForm: (form: { id: string | null; value: PortfolioInput }) => void;
  csrfToken: string; busy: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void; onCancel: () => void;
}) {
  const { value } = form;
  const update = (patch: Partial<PortfolioInput>) => setForm({ ...form, value: { ...value, ...patch } });
  const updateLink = (index: number, patch: Partial<PortfolioLink>) => update({
    links: value.links.map((link, i) => i === index ? { ...link, ...patch } : link),
  });
  return (
    <form className="admin-card admin-editor" onSubmit={onSubmit}>
      <h2>{form.id ? "Edit portfolio item" : "New portfolio item"}</h2>
      <div className="admin-row">
        <div className="admin-field">
          <label htmlFor="portfolio-slug">Slug (lowercase kebab-case)</label>
          <input id="portfolio-slug" dir="ltr" required value={value.slug}
            onChange={(event) => update({ slug: event.target.value })} />
        </div>
        <div className="admin-field">
          <label htmlFor="portfolio-kind">Type</label>
          <select id="portfolio-kind" value={value.kind} onChange={(event) => update({ kind: event.target.value as PortfolioKind })}>
            <option value="internal">Internal project</option>
            <option value="client">Client project</option>
          </select>
        </div>
        <div className="admin-field">
          <label htmlFor="portfolio-status">Publication status</label>
          <select id="portfolio-status" value={value.status}
            onChange={(event) => update({ status: event.target.value as PortfolioInput["status"] })}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </div>
      </div>
      <LocalizedField label="Title" value={value.title} onChange={(title) => update({ title })} />
      <LocalizedField label="Summary" value={value.summary} onChange={(summary) => update({ summary })} />
      <LocalizedField label="Description" value={value.description} onChange={(description) => update({ description })} multiline />
      <section className="admin-subsection" aria-label="Portfolio images">
        <h3>Images</h3>
        {value.mediaIds.length === 0 ? <p className="admin-muted">No images attached.</p> : (
          <ul className="admin-media-list">
            {value.mediaIds.map((mediaId, index) => <MediaPreview key={mediaId} id={mediaId}
              onRemove={() => update({ mediaIds: value.mediaIds.filter((_, i) => i !== index) })} />)}
          </ul>
        )}
        <MediaUploader csrfToken={csrfToken} onUploaded={(id) => update({ mediaIds: [...value.mediaIds, id].slice(0, 12) })} />
      </section>
      <section className="admin-subsection" aria-label="Verified links">
        <h3>Verified links</h3>
        {value.links.length === 0 && <p className="admin-muted">No links. Only add links that are verified and approved for publication.</p>}
        {value.links.map((link, index) => (
          <div className="admin-link-editor" key={index}>
            <div className="admin-row">
              <div className="admin-field">
                <label htmlFor={`link-url-${index}`}>HTTPS URL</label>
                <input id={`link-url-${index}`} dir="ltr" type="url" required value={link.url}
                  onChange={(event) => updateLink(index, { url: event.target.value })} />
              </div>
              <button type="button" className="admin-button admin-button-small"
                onClick={() => update({ links: value.links.filter((_, i) => i !== index) })}>Remove link</button>
            </div>
            <LocalizedField label={`Link ${index + 1} label`} value={link.label}
              onChange={(label) => updateLink(index, { label })} />
          </div>
        ))}
        <button type="button" className="admin-button admin-button-small" disabled={value.links.length >= 8}
          onClick={() => update({ links: [...value.links, { label: emptyLocalized(), url: "" }] })}>Add link</button>
      </section>
      <p className="admin-muted">Publishing requires complete Persian, English and Arabic title, summary and description fields.</p>
      <div className="admin-actions">
        <button type="submit" className="admin-button admin-button-primary" disabled={busy}>{busy ? "Saving…" : "Save item"}</button>
        <button type="button" className="admin-button" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}

function TeamEditor({ form, setForm, csrfToken, busy, onSubmit, onCancel }: {
  form: { id: string | null; value: TeamInput };
  setForm: (form: { id: string | null; value: TeamInput }) => void;
  csrfToken: string; busy: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void; onCancel: () => void;
}) {
  const { value } = form;
  const update = (patch: Partial<TeamInput>) => setForm({ ...form, value: { ...value, ...patch } });
  return (
    <form className="admin-card admin-editor" onSubmit={onSubmit}>
      <h2>{form.id ? "Edit team member" : "New team member"}</h2>
      <div className="admin-row">
        <div className="admin-field">
          <label htmlFor="team-status">Publication status</label>
          <select id="team-status" value={value.status} onChange={(event) => update({ status: event.target.value as TeamInput["status"] })}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </div>
        <div className="admin-field">
          <label htmlFor="team-profile">Public profile URL (optional HTTPS)</label>
          <input id="team-profile" dir="ltr" type="url" value={value.profileUrl ?? ""}
            onChange={(event) => update({ profileUrl: event.target.value.trim() ? event.target.value : null })} />
        </div>
      </div>
      <LocalizedField label="Full name" value={value.name} onChange={(name) => update({ name })} />
      <LocalizedField label="Role / specialty" value={value.role} onChange={(role) => update({ role })} />
      <section className="admin-subsection" aria-label="Team member image">
        <h3>Profile image</h3>
        {value.imageMediaId ? (
          <ul className="admin-media-list">
            <MediaPreview id={value.imageMediaId} onRemove={() => update({ imageMediaId: null })} />
          </ul>
        ) : <p className="admin-muted">No profile image attached.</p>}
        <MediaUploader csrfToken={csrfToken} onUploaded={(id) => update({ imageMediaId: id })} />
      </section>
      <p className="admin-muted">Publishing requires complete Persian, English and Arabic name and role fields. Do not invent people or credentials.</p>
      <div className="admin-actions">
        <button type="submit" className="admin-button admin-button-primary" disabled={busy}>{busy ? "Saving…" : "Save member"}</button>
        <button type="button" className="admin-button" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}

function ContactEditor({ form, setForm, busy, onSubmit, onCancel }: {
  form: { id: string | null; value: ContactInput };
  setForm: (form: { id: string | null; value: ContactInput }) => void;
  busy: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void; onCancel: () => void;
}) {
  const { value } = form;
  const update = (patch: Partial<ContactInput>) => setForm({ ...form, value: { ...value, ...patch } });
  return (
    <form className="admin-card admin-editor" onSubmit={onSubmit}>
      <h2>{form.id ? "Edit contact channel" : "New contact channel"}</h2>
      <div className="admin-row">
        <div className="admin-field">
          <label htmlFor="contact-kind">Channel type</label>
          <select id="contact-kind" value={value.kind} onChange={(event) => update({ kind: event.target.value as ContactKind })}>
            <option value="email">Email</option>
            <option value="phone">Phone</option>
            <option value="link">Link</option>
          </select>
        </div>
        <div className="admin-field">
          <label htmlFor="contact-value">Value</label>
          <input id="contact-value" dir="ltr" required value={value.value}
            onChange={(event) => update({ value: event.target.value })} />
        </div>
        <div className="admin-field">
          <label htmlFor="contact-status">Publication status</label>
          <select id="contact-status" value={value.status} onChange={(event) => update({ status: event.target.value as ContactInput["status"] })}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </div>
      </div>
      <LocalizedField label="Display label" value={value.label} onChange={(label) => update({ label })} />
      <p className="admin-muted">Email must be valid, phone must use international E.164 format, and links must be verified HTTPS URLs. Publishing requires all three display labels.</p>
      <div className="admin-actions">
        <button type="submit" className="admin-button admin-button-primary" disabled={busy}>{busy ? "Saving…" : "Save channel"}</button>
        <button type="button" className="admin-button" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}

type Tab = "portfolio" | "team" | "contacts";
type Notice = { tone: "ok" | "error"; message: string } | null;

export function AdminPanel({ email, csrfToken, initialTeam, initialPortfolio, initialContacts }: {
  email: string; csrfToken: string;
  initialTeam: AdminTeamMember[]; initialPortfolio: AdminPortfolioItem[]; initialContacts: AdminContactChannel[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("portfolio");
  const [team, setTeam] = useState(initialTeam);
  const [portfolio, setPortfolio] = useState(initialPortfolio);
  const [contacts, setContacts] = useState(initialContacts);
  const [portfolioForm, setPortfolioForm] = useState<{ id: string | null; value: PortfolioInput } | null>(null);
  const [teamForm, setTeamForm] = useState<{ id: string | null; value: TeamInput } | null>(null);
  const [contactForm, setContactForm] = useState<{ id: string | null; value: ContactInput } | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  async function mutate<T>(path: string, options: { method: string; json?: unknown }): Promise<T> {
    const headers: Record<string, string> = { "X-CSRF-Token": csrfToken };
    let body: string | undefined;
    if (options.json !== undefined) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(options.json);
    }
    const response = await fetch(path, { method: options.method, headers, body, credentials: "same-origin" });
    const data = await response.json().catch(() => null) as { error?: { message?: string } } | null;
    if (!response.ok) throw new Error(data?.error?.message ?? "Request failed");
    return data as T;
  }

  async function refresh(entity: Tab) {
    const response = await fetch(`/admin/api/${entity}`, { credentials: "same-origin" });
    const data = await response.json().catch(() => null) as { items?: unknown; error?: { message?: string } } | null;
    if (!response.ok || !data) throw new Error(data?.error?.message ?? "Could not reload content");
    if (entity === "team") setTeam(data.items as AdminTeamMember[]);
    if (entity === "portfolio") setPortfolio(data.items as AdminPortfolioItem[]);
    if (entity === "contacts") setContacts(data.items as AdminContactChannel[]);
  }

  async function perform(action: () => Promise<void>, success: string) {
    setBusy(true); setNotice(null);
    try {
      await action();
      setNotice({ tone: "ok", message: success });
    } catch (error) {
      setNotice({ tone: "error", message: errorText(error) });
    } finally {
      setBusy(false);
    }
  }

  async function savePortfolio(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!portfolioForm) return;
    await perform(async () => {
      if (portfolioForm.id) {
        await mutate(`/admin/api/portfolio/${portfolioForm.id}`, { method: "PATCH", json: portfolioForm.value });
      } else {
        await mutate("/admin/api/portfolio", { method: "POST", json: portfolioForm.value });
      }
      await refresh("portfolio"); setPortfolioForm(null);
    }, "Portfolio item saved.");
  }
  async function saveTeam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!teamForm) return;
    await perform(async () => {
      if (teamForm.id) await mutate(`/admin/api/team/${teamForm.id}`, { method: "PATCH", json: teamForm.value });
      else await mutate("/admin/api/team", { method: "POST", json: teamForm.value });
      await refresh("team"); setTeamForm(null);
    }, "Team member saved.");
  }
  async function saveContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!contactForm) return;
    await perform(async () => {
      if (contactForm.id) await mutate(`/admin/api/contacts/${contactForm.id}`, { method: "PATCH", json: contactForm.value });
      else await mutate("/admin/api/contacts", { method: "POST", json: contactForm.value });
      await refresh("contacts"); setContactForm(null);
    }, "Contact channel saved.");
  }

  async function removeItem(entity: Tab, id: string, label: string) {
    if (!window.confirm(`Delete "${label}"? This removes it from the public site if published.`)) return;
    await perform(async () => {
      await mutate(`/admin/api/${entity}/${id}`, { method: "DELETE" });
      await refresh(entity);
    }, "Item deleted.");
  }

  async function toggleStatus(entity: Tab, id: string, input: { status: "draft" | "published" }, label: string) {
    const nextStatus = input.status === "published" ? "draft" : "published";
    await perform(async () => {
      const urlPath = entity === "team" ? "team" : entity === "portfolio" ? "portfolio" : "contacts";
      await mutate(`/admin/api/${urlPath}/${id}`, { method: "PATCH", json: { ...input, status: nextStatus } });
      await refresh(entity);
    }, nextStatus === "published" ? `Published: ${label}` : `Unpublished: ${label}`);
  }

  async function moveItem(entity: Tab, ids: string[], index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= ids.length) return;
    const next = [...ids];
    [next[index], next[target]] = [next[target], next[index]];
    await perform(async () => {
      await mutate("/admin/api/reorder", { method: "POST", json: { entity, ids: next } });
      await refresh(entity);
    }, "Order updated.");
  }

  async function logout() {
    setBusy(true); setNotice(null);
    try {
      await mutate("/admin/api/logout", { method: "POST" });
      router.replace("/admin/login");
      router.refresh();
    } catch (error) {
      setNotice({ tone: "error", message: errorText(error) });
      setBusy(false);
    }
  }

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <div>
          <p className="admin-eyebrow">Echo Devs Admin</p>
          <h1>Content management</h1>
          <p className="admin-muted">Signed in as {email}. Drafts are private; only published items appear on public pages.</p>
        </div>
        <div className="admin-actions">
          <a className="admin-button" href="/fa" target="_blank" rel="noreferrer">View site</a>
          <button type="button" className="admin-button" onClick={logout} disabled={busy}>Sign out</button>
        </div>
      </header>

      {notice && <p className={notice.tone === "error" ? "admin-error" : "admin-success"}
        role={notice.tone === "error" ? "alert" : "status"}>{notice.message}</p>}

      <nav className="admin-tabs" aria-label="Content sections">
        {(["portfolio", "team", "contacts"] as const).map((item) => (
          <button key={item} type="button" className="admin-tab" aria-pressed={tab === item}
            onClick={() => { setTab(item); setNotice(null); }}>
            {item === "portfolio" ? "Portfolio" : item === "team" ? "Team" : "Contact details"}
          </button>
        ))}
      </nav>

      {tab === "portfolio" && <section className="admin-section" aria-labelledby="admin-portfolio-title">
        <div className="admin-section-head">
          <div><h2 id="admin-portfolio-title">Portfolio</h2>
            <p className="admin-muted">Case studies and internal projects. The seeded GraphDesk entry is marked under active development.</p></div>
          <button type="button" className="admin-button admin-button-primary" disabled={busy}
            onClick={() => setPortfolioForm({ id: null, value: emptyPortfolio() })}>New portfolio item</button>
        </div>
        {portfolioForm && <PortfolioEditor form={portfolioForm} setForm={setPortfolioForm} csrfToken={csrfToken}
          busy={busy} onSubmit={savePortfolio} onCancel={() => setPortfolioForm(null)} />}
        {portfolio.length === 0 ? <p className="admin-muted">No portfolio items yet.</p> : (
          <ul className="admin-list">
            {portfolio.map((item, index) => {
              const name = item.title.en || item.title.fa || item.slug;
              return <li className="admin-card admin-item" key={item.id}>
                <div>
                  <p className="admin-item-title">{name} <span className="admin-chip">{item.kind === "internal" ? "Internal project" : "Client project"}</span>
                    <span className={`admin-chip ${item.status === "published" ? "admin-chip-ok" : ""}`}>{item.status}</span></p>
                  <p className="admin-muted">/{item.slug} · {item.mediaIds.length} image(s) · {item.links.length} link(s)</p>
                </div>
                <div className="admin-actions">
                  <button type="button" className="admin-button admin-button-small" disabled={busy || index === 0}
                    onClick={() => moveItem("portfolio", portfolio.map((entry) => entry.id), index, -1)} aria-label={`Move ${name} up`}>↑</button>
                  <button type="button" className="admin-button admin-button-small" disabled={busy || index === portfolio.length - 1}
                    onClick={() => moveItem("portfolio", portfolio.map((entry) => entry.id), index, 1)} aria-label={`Move ${name} down`}>↓</button>
                  <button type="button" className="admin-button admin-button-small" disabled={busy}
                    onClick={() => setPortfolioForm({ id: item.id, value: toPortfolioInput(item) })}>Edit</button>
                  <button type="button" className="admin-button admin-button-small" disabled={busy}
                    onClick={() => toggleStatus("portfolio", item.id, toPortfolioInput(item), name)}>
                    {item.status === "published" ? "Unpublish" : "Publish"}
                  </button>
                  <button type="button" className="admin-button admin-button-small admin-button-danger" disabled={busy}
                    onClick={() => removeItem("portfolio", item.id, name)}>Delete</button>
                </div>
              </li>;
            })}
          </ul>
        )}
      </section>}

      {tab === "team" && <section className="admin-section" aria-labelledby="admin-team-title">
        <div className="admin-section-head">
          <div><h2 id="admin-team-title">Team members</h2>
            <p className="admin-muted">Add only real, owner-verified people and specialties. Entries stay private until published.</p></div>
          <button type="button" className="admin-button admin-button-primary" disabled={busy}
            onClick={() => setTeamForm({ id: null, value: emptyTeam() })}>New team member</button>
        </div>
        {teamForm && <TeamEditor form={teamForm} setForm={setTeamForm} csrfToken={csrfToken}
          busy={busy} onSubmit={saveTeam} onCancel={() => setTeamForm(null)} />}
        {team.length === 0 ? <p className="admin-muted">No team members yet. The public About page shows an honest empty state until a verified member is published.</p> : (
          <ul className="admin-list">
            {team.map((item, index) => {
              const name = item.name.en || item.name.fa || item.id;
              return <li className="admin-card admin-item" key={item.id}>
                <div>
                  <p className="admin-item-title">{name} <span className={`admin-chip ${item.status === "published" ? "admin-chip-ok" : ""}`}>{item.status}</span></p>
                  <p className="admin-muted">{item.role.en || item.role.fa || "Role not set"}{item.imageMediaId ? " · image attached" : ""}</p>
                </div>
                <div className="admin-actions">
                  <button type="button" className="admin-button admin-button-small" disabled={busy || index === 0}
                    onClick={() => moveItem("team", team.map((entry) => entry.id), index, -1)} aria-label={`Move ${name} up`}>↑</button>
                  <button type="button" className="admin-button admin-button-small" disabled={busy || index === team.length - 1}
                    onClick={() => moveItem("team", team.map((entry) => entry.id), index, 1)} aria-label={`Move ${name} down`}>↓</button>
                  <button type="button" className="admin-button admin-button-small" disabled={busy}
                    onClick={() => setTeamForm({ id: item.id, value: toTeamInput(item) })}>Edit</button>
                  <button type="button" className="admin-button admin-button-small" disabled={busy}
                    onClick={() => toggleStatus("team", item.id, toTeamInput(item), name)}>
                    {item.status === "published" ? "Unpublish" : "Publish"}
                  </button>
                  <button type="button" className="admin-button admin-button-small admin-button-danger" disabled={busy}
                    onClick={() => removeItem("team", item.id, name)}>Delete</button>
                </div>
              </li>;
            })}
          </ul>
        )}
      </section>}

      {tab === "contacts" && <section className="admin-section" aria-labelledby="admin-contacts-title">
        <div className="admin-section-head">
          <div><h2 id="admin-contacts-title">Contact details</h2>
            <p className="admin-muted">Published channels appear on the homepage, contact page and footer. The inquiry form remains separate and unchanged.</p></div>
          <button type="button" className="admin-button admin-button-primary" disabled={busy}
            onClick={() => setContactForm({ id: null, value: emptyContact() })}>New contact channel</button>
        </div>
        {contactForm && <ContactEditor form={contactForm} setForm={setContactForm}
          busy={busy} onSubmit={saveContact} onCancel={() => setContactForm(null)} />}
        {contacts.length === 0 ? <p className="admin-muted">No contact channels yet.</p> : (
          <ul className="admin-list">
            {contacts.map((item, index) => {
              const label = item.label.en || item.value;
              return <li className="admin-card admin-item" key={item.id}>
                <div>
                  <p className="admin-item-title">{label} <span className="admin-chip">{item.kind}</span>
                    <span className={`admin-chip ${item.status === "published" ? "admin-chip-ok" : ""}`}>{item.status}</span></p>
                  <p className="admin-muted" dir="ltr">{item.value}</p>
                </div>
                <div className="admin-actions">
                  <button type="button" className="admin-button admin-button-small" disabled={busy || index === 0}
                    onClick={() => moveItem("contacts", contacts.map((entry) => entry.id), index, -1)} aria-label={`Move ${label} up`}>↑</button>
                  <button type="button" className="admin-button admin-button-small" disabled={busy || index === contacts.length - 1}
                    onClick={() => moveItem("contacts", contacts.map((entry) => entry.id), index, 1)} aria-label={`Move ${label} down`}>↓</button>
                  <button type="button" className="admin-button admin-button-small" disabled={busy}
                    onClick={() => setContactForm({ id: item.id, value: toContactInput(item) })}>Edit</button>
                  <button type="button" className="admin-button admin-button-small" disabled={busy}
                    onClick={() => toggleStatus("contacts", item.id, toContactInput(item), label)}>
                    {item.status === "published" ? "Unpublish" : "Publish"}
                  </button>
                  <button type="button" className="admin-button admin-button-small admin-button-danger" disabled={busy}
                    onClick={() => removeItem("contacts", item.id, label)}>Delete</button>
                </div>
              </li>;
            })}
          </ul>
        )}
      </section>}
    </main>
  );
}
