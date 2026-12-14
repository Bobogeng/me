import type { RetroSelectOption } from "@/components/retro/retro-form-controls";
import type { UploadedMediaResult } from "@/components/retro/retro-media-dropzone";

export type AdminTab =
  | "inquiries"
  | "analytics"
  | "projects"
  | "nda"
  | "careers"
  | "notes"
  | "profile"
  | "security";

export const VALID_ADMIN_TABS: readonly AdminTab[] = [
  "inquiries",
  "analytics",
  "projects",
  "nda",
  "careers",
  "notes",
  "profile",
  "security",
];

export interface AdminInquiryItem {
  id: string;
  ticketId: string;
  name: string;
  email: string;
  company: string;
  projectType: string;
  budgetRange: string;
  message: string;
  status: "new" | "replied" | "archived";
  createdAt: string;
}

export interface AdminInquiryReplyItem {
  id: string;
  inquiryId: string;
  actorEmail: string;
  recipientEmail: string;
  subject: string;
  body: string;
  provider: string;
  providerMessageId: string;
  sentAt: string;
}

export interface AdminSubscriberItem {
  id: string;
  email: string;
  locale: "en" | "id";
  status: "pending" | "confirmed" | "unsubscribed";
  subscribedAt: string;
  confirmedAt: string | null;
  unsubscribedAt: string | null;
  updatedAt: string;
}

export interface AdminAuditLogItem {
  id: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
}

export type ShowToastFn = (kind: "ok" | "err", text: string) => void;

export const CATEGORY_OPTIONS: readonly RetroSelectOption[] = [
  { value: "Web", label: "Web" },
  { value: "Mobile", label: "Mobile" },
  { value: "ERP", label: "ERP" },
  { value: "Game", label: "Game" },
  { value: "Tools", label: "Tools" },
  { value: "UI/UX", label: "UI/UX" },
];

export const WORK_STATUS_OPTIONS: readonly RetroSelectOption[] = [
  { value: "Production", label: "Production" },
  { value: "Shipped", label: "Shipped" },
  { value: "In development", label: "In development" },
];

export const PUBLISH_STATUS_OPTIONS: readonly RetroSelectOption[] = [
  { value: "published", label: "Published", meta: "LIVE" },
  { value: "draft", label: "Draft", meta: "HIDDEN" },
];

export const NOTE_CATEGORY_OPTIONS: readonly RetroSelectOption[] = [
  { value: "ERP", label: "ERP" },
  { value: "Mobile", label: "Mobile" },
  { value: "Infrastructure", label: "Infrastructure" },
  { value: "Web", label: "Web" },
  { value: "Game", label: "Game" },
];

export const SHOT_LAYOUT_OPTIONS: readonly RetroSelectOption[] = [
  { value: "landscape", label: "Landscape (16:10)" },
  { value: "portrait", label: "Portrait (Mobile)" },
];

export const LINK_KIND_OPTIONS: readonly RetroSelectOption[] = [
  { value: "live", label: "Live URL" },
  { value: "source", label: "Source / Repo" },
  { value: "case-study", label: "Case Study" },
];

export const EMPLOYMENT_TYPE_OPTIONS: readonly RetroSelectOption[] = [
  { value: "Full-time", label: "Full-time" },
  { value: "Founder / Lead", label: "Founder / Lead" },
  { value: "Contract", label: "Contract" },
  { value: "Part-time", label: "Part-time" },
  { value: "Internship", label: "Internship" },
  { value: "Freelance", label: "Freelance" },
];

export const CORE_TECH_VOCABULARY: readonly string[] = [
  "Next.js",
  "React",
  "TypeScript",
  "Tailwind CSS",
  "PostgreSQL",
  "Odoo 19",
  "Python",
  "Flutter",
  "Dart",
  "Unity 6",
  "C#",
  "Docker",
  "Cloudflare R2",
  "Redis",
  "Node.js",
  "Laravel",
  "PHP",
  "Kotlin",
  "Go",
  "Figma",
];

export function buildUniqueOptions(
  collections: readonly (readonly string[])[],
  extra: readonly string[] = []
): RetroSelectOption[] {
  const seen = new Map<string, string>();
  for (const list of [...collections, extra]) {
    for (const raw of list) {
      const clean = raw.trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (!seen.has(key)) seen.set(key, clean);
    }
  }
  return Array.from(seen.values())
    .sort((a, b) => a.localeCompare(b))
    .map((val) => ({ value: val, label: val }));
}

export async function uploadAdminMedia(
  file: File,
  slug: string,
  slot: "front" | "back" | "inline" | "gallery" | "portrait"
): Promise<UploadedMediaResult> {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("slug", slug || "general");
  fd.append("slot", slot);

  const res = await fetch("/api/admin/media", { method: "POST", body: fd });
  const data = (await res.json()) as {
    ok?: boolean;
    url?: string;
    ogUrl?: string | null;
    storage?: "r2" | "local";
    bytes?: number;
    width?: number | null;
    height?: number | null;
    error?: string;
  };

  if (!res.ok || !data.url) {
    throw new Error(data.error ?? "Media upload failed.");
  }

  return {
    url: data.url,
    ogUrl: data.ogUrl ?? null,
    storage: data.storage === "r2" ? "r2" : "local",
    bytes: data.bytes ?? file.size,
    width: data.width ?? null,
    height: data.height ?? null,
  };
}
