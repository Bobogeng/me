import type { StoredMediaObject } from "./r2";

export interface MediaReferenceRecord {
  label: string;
  haystack: string;
}

export interface AuditedMediaObject extends StoredMediaObject {
  usedBy: string[];
  inUse: boolean;
}

export function classifyMediaUsage(
  objects: readonly StoredMediaObject[],
  refs: readonly MediaReferenceRecord[]
): AuditedMediaObject[] {
  return objects.map((obj) => {
    const usedBy = refs
      .filter((ref) => ref.haystack.includes(obj.url) || ref.haystack.includes(obj.key))
      .map((ref) => ref.label);
    return {
      ...obj,
      usedBy,
      inUse: usedBy.length > 0,
    };
  });
}

export function selectOrphanMediaObjects(audited: readonly AuditedMediaObject[]): {
  orphans: AuditedMediaObject[];
  totalBytes: number;
} {
  const orphans = audited.filter((item) => !item.inUse);
  const totalBytes = orphans.reduce((sum, item) => sum + item.bytes, 0);
  return { orphans, totalBytes };
}
