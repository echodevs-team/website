import Image from "next/image";
import { workContent } from "../../content/work";
import { workDetailContent } from "../../content/work-details";
import { localePath, type Locale } from "../../i18n/config";
import { safePortfolioLinks } from "../../lib/content/public";
import type { PublishedContactChannel, PublishedPortfolioItem } from "../../lib/content/types";
import { Container } from "../layout/container";
import { Link } from "../ui/link";
import { SectionHeading } from "../ui/section-heading";
import { MarketingFooter } from "./marketing-footer";

export function WorkDetailPage({ locale, item, contacts = [] }: {
  locale: Locale;
  item: PublishedPortfolioItem;
  contacts?: PublishedContactChannel[];
}) {
  const t = workDetailContent[locale];
  const work = workContent[locale];
  const links = safePortfolioLinks(item.links);
  const kind = item.kind === "client" ? "client" : "internal";
  return <>
    <main id="main" tabIndex={-1} className="homepage work-page work-detail-page" data-work-kind={kind}>
      <section className="home-section" aria-labelledby="work-detail-title"><Container>
        <Link href={localePath(locale, "/work")} appearance="secondary">{t.back}</Link>
        <div className="home-heading work-intro work-detail-intro">
          <p className="home-badge">{work.groups[kind].badge}</p>
          <SectionHeading id="work-detail-title" level={1} description={item.summary}>{item.title}</SectionHeading>
        </div>
        <p className="inquiry-notice">{t.notices}</p>
        <Link href={`${localePath(locale)}#contact`} appearance="primary">{t.cta}</Link>
      </Container></section>

      <section id="work-detail-overview" className="home-section home-band" aria-labelledby="overview-title"><Container>
        <div className="home-heading"><SectionHeading id="overview-title">{t.overviewHeading}</SectionHeading></div>
        <div className="home-glass services-detail-card work-detail-description">
          <p>{item.description}</p>
        </div>
      </Container></section>

      {item.images.length > 0 && <section id="work-detail-media" className="home-section" aria-labelledby="media-title"><Container>
        <div className="home-heading"><SectionHeading id="media-title">{t.imagesHeading}</SectionHeading></div>
        <ul className="home-grid three-columns work-detail-gallery">
          {item.images.map((image) => <li key={image.id} className="home-glass work-detail-figure">
            <Image
              src={`/media/${image.id}`}
              width={image.width}
              height={image.height}
              alt={image.alt}
              loading="lazy"
              decoding="async"
              unoptimized
            />
          </li>)}
        </ul>
      </Container></section>}

      {links.length > 0 && <section id="work-detail-links" className="home-section home-band" aria-labelledby="links-title"><Container>
        <div className="home-heading"><SectionHeading id="links-title" description={t.linksNote}>{t.linksHeading}</SectionHeading></div>
        <ul className="work-jump-links work-detail-links">
          {links.map((link) => <li key={link.url}>
            <a className="ui-button ui-button-secondary" href={link.url} target="_blank" rel="noopener noreferrer">
              {link.label}<span aria-hidden="true">↗</span>
            </a>
          </li>)}
        </ul>
      </Container></section>}

      <section id="work-detail-next" className="home-section" aria-labelledby="next-title"><Container>
        <div className="home-heading"><SectionHeading id="next-title">{t.nextHeading}</SectionHeading></div>
        <div className="work-jump-links work-preview-link">
          <Link href={`${localePath(locale)}#contact`} appearance="primary">{t.cta}</Link>
          <Link href={localePath(locale, "/work")} appearance="secondary">{t.back}</Link>
        </div>
      </Container></section>
    </main>
    <MarketingFooter locale={locale} contacts={contacts} />
  </>;
}
