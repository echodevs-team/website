import { workContent, workDisplayOrder, type WorkKind } from "../../content/work";
import { localePath, type Locale } from "../../i18n/config";
import type { PublishedContactChannel, PublishedPortfolioItem } from "../../lib/content/types";
import { Container } from "../layout/container";
import { Link } from "../ui/link";
import { SectionHeading } from "../ui/section-heading";
import { MarketingFooter } from "./marketing-footer";

export function WorkPage({ locale, items = [], contacts = [] }: {
  locale: Locale;
  items?: PublishedPortfolioItem[];
  contacts?: PublishedContactChannel[];
}) {
  const t = workContent[locale];
  return <>
    <main id="main" tabIndex={-1} className="homepage work-page">
      <section className="home-section" aria-labelledby="work-title">
        <Container>
          <div className="home-heading work-intro"><SectionHeading id="work-title" level={1} description={t.description}>{t.title}</SectionHeading></div>
          <nav className="work-jump-links" aria-label={t.navigation}>
            {workDisplayOrder.map((kind) => <Link key={kind} href={`#${kind}`} appearance="secondary">{t.groups[kind].title}</Link>)}
          </nav>
          <p className="inquiry-notice">{t.notice}</p>
        </Container>
      </section>
      {workDisplayOrder.map((kind: WorkKind) => {
        const group = t.groups[kind];
        const records = items.filter((item) => item.kind === kind);
        const populated = records.length > 0;
        return <section key={kind} id={kind} className={`home-section${populated ? " home-band" : " work-empty"}`} aria-labelledby={`${kind}-title`}>
          <Container>
            <div className={populated ? "home-heading" : "home-heading work-empty-heading"}><SectionHeading id={`${kind}-title`} description={group.description}>{group.title}</SectionHeading></div>
            {populated && <ul className="home-grid three-columns work-list">{records.map((item) => <li key={item.id}>
              <article className="home-glass work-card" aria-labelledby={`work-${item.id}`} data-work-kind={item.kind}>
                <p className="home-badge">{group.badge}</p>
                <h3 id={`work-${item.id}`}>{item.title}</h3><p>{item.summary}</p>
                <div className="work-card-action"><Link href={localePath(locale, `/work/${item.slug}`)} appearance="secondary" aria-label={`${t.details} — ${item.title}`}>{t.details}</Link></div>
                <div className="work-card-action"><Link href={`${localePath(locale)}#contact`} appearance="primary" aria-label={`${t.cta} — ${item.title}`}>{t.cta}</Link></div>
              </article>
            </li>)}</ul>}
          </Container>
        </section>;
      })}
    </main>
    <MarketingFooter locale={locale} contacts={contacts} />
  </>;
}
