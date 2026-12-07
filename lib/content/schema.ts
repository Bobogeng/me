/**
 * CMS-ready content contracts for Bobogeng Portfolio.
 *
 * Field names (id, slug, status, sortOrder, featured, updatedAt) are aligned
 * with a future Supabase + Admin Dashboard CMS so swapping the repository
 * data source requires zero UI component edits.
 */

export type ContentStatus = "published" | "draft" | "archived";

export const PROJECT_CATEGORIES = ["Web", "Mobile", "ERP", "Game", "UI/UX", "Tools"] as const;
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export type ProjectWorkStatus = "Production" | "Shipped" | "In development";

export type SocialPlatform = "email" | "github" | "linkedin" | "youtube";

export interface SocialLink {
  id: string;
  platform: SocialPlatform;
  label: string;
  handle: string;
  href: string;
  iconSrc?: string;
}

export interface SpecLedgerItem {
  label: string;
  value: string;
}

export interface ProfileStatistic {
  id: string;
  index: string;
  value: string;
  accentSuffix?: string;
  label: string;
  detail: string;
}

export interface CredentialItem {
  id: string;
  year: string;
  title: string;
  issuer: string;
}

export interface SiteProfile {
  id: string;
  brandName: string;
  fullName: string;
  degreeSuffix: string;
  role: string;
  tagline: string;
  availabilityLabel: string;
  availabilityDetail: string;
  availabilityNote: string;
  location: string;
  timezone: string;
  email: string;
  domain: string;
  portraitSrc: string;
  portraitCaption: string;
  aboutLead: string;
  aboutParagraphs: readonly string[];
  specs: readonly SpecLedgerItem[];
  statistics: readonly ProfileStatistic[];
  credentials: readonly CredentialItem[];
  socials: readonly SocialLink[];
  updatedAt: string;
}

export interface ProjectLink {
  label: string;
  href: string;
  kind: "live" | "source" | "case-study";
}

export interface ProjectCredit {
  label: string;
  value: string;
}

export interface ProjectGalleryItem {
  src: string;
  alt: string;
  caption?: string;
}

export interface ProjectShots {
  front: string;
  back: string;
  /** Portrait framing for mobile apps & vertical tray panels (defaults to landscape). */
  layout?: "landscape" | "portrait";
}

export interface ProjectHighlight {
  title: string;
  detail: string;
}

export interface ProjectArchitectureLayer {
  layer: string;
  detail: string;
}

export interface PortfolioProject {
  id: string;
  slug: string;
  title: string;
  category: ProjectCategory;
  status: ContentStatus;
  workStatus: ProjectWorkStatus;
  year: number;
  featured: boolean;
  sortOrder: number;
  summary: string;
  /** Extended case-study narrative paragraphs shown on /projects/[slug] */
  overview?: readonly string[];
  /** Primary engineering role on this project */
  role?: string;
  /** Delivery scope summary for the detail facts strip */
  scope?: string;
  /** Key shipped features & engineering deliverables */
  highlights?: readonly ProjectHighlight[];
  /** Factual delivery outcomes & operational impact */
  outcomes?: readonly string[];
  /** Layered technical architecture breakdown */
  architectureStack?: readonly ProjectArchitectureLayer[];
  architectureNote: string;
  techStack: readonly string[];
  /** Primary cover thumbnail for the card media bay */
  previewImage?: string;
  previewImageAlt?: string;
  /** Optional Coding Folks-style twin overlapping UI window screenshots */
  shots?: ProjectShots;
  credits: readonly ProjectCredit[];
  links: readonly ProjectLink[];
  /** Multi-screenshot gallery for inline filmstrip & RetroImageViewer lightbox */
  gallery: readonly ProjectGalleryItem[];
  updatedAt: string;
}

export interface CareerEntry {
  id: string;
  slug: string;
  company: string;
  role: string;
  employmentType: string;
  location: string;
  period: string;
  durationMonths: number;
  isCurrent: boolean;
  status: ContentStatus;
  sortOrder: number;
  summary: string;
  highlights: readonly string[];
  projects: readonly string[];
  techStack: readonly string[];
  updatedAt: string;
}

export interface ConfidentialProject {
  id: string;
  slug: string;
  sector: string;
  title: string;
  year: string;
  summary: string;
  points: readonly string[];
  techStack: readonly string[];
  status: ContentStatus;
  sortOrder: number;
}

export interface PortfolioContent {
  profile: SiteProfile;
  projects: readonly PortfolioProject[];
  confidentialProjects: readonly ConfidentialProject[];
  careers: readonly CareerEntry[];
}
