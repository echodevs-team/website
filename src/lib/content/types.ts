import type { Locale } from "../../i18n/config";

export type LocalizedString = Record<Locale, string>;
export type ContentStatus = "draft" | "published";
export type PortfolioKind = "client" | "internal";
export type ContactKind = "email" | "phone" | "link";

export type PortfolioLink = { label: LocalizedString; url: string };

export type PublishedMedia = {
  id: string;
  width: number;
  height: number;
  alt: string;
};

export type PublishedLink = { label: string; url: string };

export type PublishedPortfolioItem = {
  id: string;
  slug: string;
  kind: PortfolioKind;
  title: string;
  summary: string;
  description: string;
  links: PublishedLink[];
  images: PublishedMedia[];
};

export type PublishedTeamMember = {
  id: string;
  name: string;
  role: string;
  image: PublishedMedia | null;
  profileUrl: string | null;
};

export type PublishedContactChannel = {
  id: string;
  kind: ContactKind;
  value: string;
  label: string;
};

export type AdminPortfolioItem = {
  id: string;
  slug: string;
  kind: PortfolioKind;
  status: ContentStatus;
  sortOrder: number;
  title: LocalizedString;
  summary: LocalizedString;
  description: LocalizedString;
  links: PortfolioLink[];
  mediaIds: string[];
  createdAt: string;
  updatedAt: string;
};

export type AdminTeamMember = {
  id: string;
  status: ContentStatus;
  sortOrder: number;
  name: LocalizedString;
  role: LocalizedString;
  imageMediaId: string | null;
  profileUrl: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminContactChannel = {
  id: string;
  status: ContentStatus;
  sortOrder: number;
  kind: ContactKind;
  value: string;
  label: LocalizedString;
  createdAt: string;
  updatedAt: string;
};

export type AdminMediaAsset = {
  id: string;
  mimeType: string;
  width: number;
  height: number;
  byteSize: number;
  alt: LocalizedString;
};

export type TeamInput = {
  status: ContentStatus;
  name: LocalizedString;
  role: LocalizedString;
  imageMediaId: string | null;
  profileUrl: string | null;
};

export type PortfolioInput = {
  status: ContentStatus;
  slug: string;
  kind: PortfolioKind;
  title: LocalizedString;
  summary: LocalizedString;
  description: LocalizedString;
  links: PortfolioLink[];
  mediaIds: string[];
};

export type ContactInput = {
  status: ContentStatus;
  kind: ContactKind;
  value: string;
  label: LocalizedString;
};

export type ReorderEntity = "team" | "portfolio" | "contacts";
