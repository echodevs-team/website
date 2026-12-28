import { safeContactLinks } from "../../lib/content/public";
import type { PublishedContactChannel } from "../../lib/content/types";

/** Render only published contact records that pass the rendering-boundary
 * validation in safeContactLinks (email, E.164 phone, verified HTTPS). */
export function ContactChannels({ channels = [], emptyText, className }: {
  channels?: PublishedContactChannel[];
  emptyText: string;
  className?: string;
}) {
  const links = safeContactLinks(channels);
  if (!links.length) return <p className={className}>{emptyText}</p>;
  return <ul className="contact-channel-list">
    {links.map((link) => <li key={link.id} className="contact-channel-item">
      <span className="contact-channel-label">{link.label}</span>
      <a
        className="contact-channel-link"
        href={link.href}
        {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      ><bdi dir="ltr">{link.value}</bdi></a>
    </li>)}
  </ul>;
}
