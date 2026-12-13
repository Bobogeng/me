import fs from "node:fs";
import { getPortfolioContent, getPublishedNotes } from "@/lib/content/repository";
import { ensureDbReady } from "@/lib/db/bootstrap";
import { getDbPool, isDatabaseConfigured } from "@/lib/db/pool";
import { getEmailAutoReplyStatus } from "@/lib/notifications/email";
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
    emailAutoReply: {
      status: "operational" | "standby";
      provider: string;
    };
  };
  catalog: {
    projects: number;
    ndaSystems: number;
    careers: number;
    notes: number;
  };
}

const BACKUP_META_DIR = "/app/backup-meta";
const RESTORE_DRILL_FILE = "/app/backup-meta/last-restore-check.json";

function readBackupTelemetry(): SystemStatusReport["services"]["offSiteBackup"] {
  try {
    if (!fs.existsSync(BACKUP_META_DIR)) {
      return {
        status: "unverified",
        latestSnapshot: null,
        latestSnapshotAt: null,
        latestSnapshotBytes: null,
        restoreDrill: null,
      };
    }

    const files = fs
      .readdirSync(BACKUP_META_DIR)
      .filter((f) => /^bobogeng-cms-.*\.dump\.gz$/.test(f))
      .sort();
    const latestFile = files[files.length - 1] ?? null;
    let latestAt: string | null = null;
    let latestBytes: number | null = null;
    if (latestFile) {
      const fullPath = `${BACKUP_META_DIR}/${latestFile}`;
      const stat = fs.statSync(fullPath);
      latestAt = stat.mtime.toISOString();
      latestBytes = stat.size;
    }

    let restoreDrill: RestoreDrillReport | null = null;
    if (fs.existsSync(RESTORE_DRILL_FILE)) {
      const raw = JSON.parse(fs.readFileSync(RESTORE_DRILL_FILE, "utf8")) as RestoreDrillReport;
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
  const emailStatus = getEmailAutoReplyStatus();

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
      emailAutoReply: {
        status: emailStatus.status,
        provider: emailStatus.provider,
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
