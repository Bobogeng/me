import fs from "node:fs";
import path from "node:path";
import { getPortfolioContent, getPublishedNotes } from "@/lib/content/repository";
import { ensureDbReady } from "@/lib/db/bootstrap";
import { getDbPool, isDatabaseConfigured } from "@/lib/db/pool";
import { isTelegramConfigured } from "@/lib/notifications/telegram";
import { isR2Configured } from "@/lib/storage/r2";

export interface RestoreDrillReport {
  ok: boolean;
  checkedAt: string;
  snapshotFile: string;
  snapshotBytes: number;
  verifiedRows?: {
    projects?: number;
    careers?: number;
    notes?: number;
    siteProfile?: number;
  };
}

export interface SystemStatusReport {
  ok: boolean;
  checkedAt: string;
  runtime: {
    nodeVersion: string;
    uptimeSeconds: number;
    environment: string;
  };
  services: {
    database: {
      status: "operational" | "fallback" | "degraded";
      latencyMs: number | null;
      engine: string;
    };
    r2Media: {
      status: "operational" | "fallback";
      publicHost: string;
    };
    offSiteBackup: {
      status: "operational" | "unverified";
      latestSnapshot: string | null;
      latestSnapshotAt: string | null;
      latestSnapshotBytes: number | null;
      restoreDrill: RestoreDrillReport | null;
    };
    alerting: {
      status: "operational" | "unconfigured";
      channel: string;
    };
  };
  catalog: {
    projects: number;
    ndaSystems: number;
    careers: number;
    notes: number;
  };
}

const BACKUP_META_DIR = process.env.BACKUP_META_DIR || "/app/backup-meta";

function readBackupTelemetry(): SystemStatusReport["services"]["offSiteBackup"] {
  try {
    const metaDir = /* turbopackIgnore: true */ BACKUP_META_DIR;
    if (!fs.existsSync(metaDir)) {
      return {
        status: "unverified",
        latestSnapshot: null,
        latestSnapshotAt: null,
        latestSnapshotBytes: null,
        restoreDrill: null,
      };
    }

    const files = fs
      .readdirSync(metaDir)
      .filter((f) => /^bobogeng-cms-.*\.dump\.gz$/.test(f))
      .sort();
    const latestFile = files[files.length - 1] ?? null;
    let latestAt: string | null = null;
    let latestBytes: number | null = null;
    if (latestFile) {
      const fullPath = path.join(/* turbopackIgnore: true */ metaDir, latestFile);
      const stat = fs.statSync(fullPath);
      latestAt = stat.mtime.toISOString();
      latestBytes = stat.size;
    }

    let restoreDrill: RestoreDrillReport | null = null;
    const drillPath = path.join(/* turbopackIgnore: true */ metaDir, "last-restore-check.json");
    if (fs.existsSync(drillPath)) {
      const raw = JSON.parse(fs.readFileSync(drillPath, "utf8")) as RestoreDrillReport;
      if (raw && typeof raw.checkedAt === "string") {
        restoreDrill = raw;
      }
    }

    const isFresh =
      latestAt !== null && Date.now() - new Date(latestAt).getTime() < 48 * 60 * 60 * 1000;

    return {
      status: isFresh || restoreDrill?.ok ? "operational" : "unverified",
      latestSnapshot: latestFile,
      latestSnapshotAt: latestAt,
      latestSnapshotBytes: latestBytes,
      restoreDrill,
    };
  } catch {
    return {
      status: "unverified",
      latestSnapshot: null,
      latestSnapshotAt: null,
      latestSnapshotBytes: null,
      restoreDrill: null,
    };
  }
}

export async function collectSystemStatus(): Promise<SystemStatusReport> {
  const checkedAt = new Date().toISOString();
  let dbStatus: "operational" | "fallback" | "degraded" = "fallback";
  let dbLatencyMs: number | null = null;

  if (isDatabaseConfigured()) {
    const t0 = performance.now();
    try {
      await ensureDbReady();
      const pool = getDbPool();
      await pool.query("SELECT 1");
      dbLatencyMs = Math.max(1, Math.round(performance.now() - t0));
      dbStatus = "operational";
    } catch {
      dbStatus = "degraded";
    }
  }

  const [{ projects, confidentialProjects, careers }, notes] = await Promise.all([
    getPortfolioContent(),
    getPublishedNotes(),
  ]);

  const r2Active = isR2Configured();
  const r2Host = (() => {
    const raw = process.env.R2_MEDIA_PUBLIC_URL?.trim();
    if (!raw) return "local-volume";
    try {
      return new URL(raw).host;
    } catch {
      return "media.bobogeng.com";
    }
  })();

  const backupTelemetry = readBackupTelemetry();
  const telegramActive = isTelegramConfigured();

  return {
    ok: dbStatus !== "degraded",
    checkedAt,
    runtime: {
      nodeVersion: process.version,
      uptimeSeconds: Math.floor(process.uptime()),
      environment: process.env.NODE_ENV ?? "production",
    },
    services: {
      database: {
        status: dbStatus,
        latencyMs: dbLatencyMs,
        engine: "PostgreSQL 16 (Internal Bridge)",
      },
      r2Media: {
        status: r2Active ? "operational" : "fallback",
        publicHost: r2Host,
      },
      offSiteBackup: backupTelemetry,
      alerting: {
        status: telegramActive ? "operational" : "unconfigured",
        channel: "Telegram Bot Ops",
      },
    },
    catalog: {
      projects: projects.length,
      ndaSystems: confidentialProjects.length,
      careers: careers.length,
      notes: notes.length,
    },
  };
}
