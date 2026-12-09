export interface ArchNode {
  id: string;
  tier: "EDGE / CLIENT" | "CORE ENGINE" | "DATA / INFRA";
  code: string;
  title: string;
  tech: string;
  detailEn: string;
  detailId: string;
  connectsTo: string[];
}

export interface ArchBlueprint {
  code: string;
  titleEn: string;
  titleId: string;
  subtitleEn: string;
  subtitleId: string;
  nodes: ArchNode[];
}

const BLUEPRINTS: Record<string, ArchBlueprint> = {
  "mflash-odoo-19-erp": {
    code: "ARCH-ERP // MFLASH-19",
    titleEn: "Multi-Branch Odoo 19 ERP Topology",
    titleId: "Topologi ERP Odoo 19 Multi-Cabang",
    subtitleEn: "26+ modular addons inside one transactional PostgreSQL 16 boundary",
    subtitleId: "26+ modul addon terpisah dalam satu batas transaksional PostgreSQL 16",
    nodes: [
      {
        id: "edge",
        tier: "EDGE / CLIENT",
        code: "N-01",
        title: "Nginx + Public Tracker",
        tech: "HTTPS · Token Repair URL",
        detailEn:
          "Terminates TLS, routes workshop staff to Odoo web client, and serves login-free token-scoped vehicle repair status to customers.",
        detailId:
          "Menangani TLS, mengarahkan staf bengkel ke Odoo web client, serta menyajikan halaman pelacakan servis publik bertoken tanpa login pelanggan.",
        connectsTo: ["addons", "api"],
      },
      {
        id: "addons",
        tier: "CORE ENGINE",
        code: "N-02",
        title: "26+ Custom mflash_* Addons",
        tech: "Odoo 19 · Python ORM",
        detailEn:
          "Strict domain separation across repair orders, inter-branch spare-part transfers, deterministic SKU barcodes, and branch closing workflows.",
        detailId:
          "Pemisahan domain ketat untuk repair order, transfer suku cadang antar-cabang, barcode SKU deterministik, dan penutupan periode cabang.",
        connectsTo: ["rbac", "pg"],
      },
      {
        id: "rbac",
        tier: "CORE ENGINE",
        code: "N-03",
        title: "Position-Based RBAC",
        tech: "hr.job · ir.rule Domains",
        detailEn:
          "Server-enforced ORM record rules automatically isolate branch data and filter menus by HR job position — zero manual 40-group maintenance.",
        detailId:
          "Aturan record ORM tingkat server otomatis mengisolasi data cabang dan menyaring menu berdasarkan jabatan HR tanpa kelola puluhan grup manual.",
        connectsTo: ["pg"],
      },
      {
        id: "api",
        tier: "CORE ENGINE",
        code: "N-04",
        title: "Loyalty & Android REST API",
        tech: "JWT · Rate-Limited JSON",
        detailEn:
          "Stateless membership points, service history, and voucher redemption endpoints powering the native customer Android app.",
        detailId:
          "Endpoint REST poin keanggotaan, riwayat servis, dan penukaran voucher untuk aplikasi Android pelanggan.",
        connectsTo: ["redis", "pg"],
      },
      {
        id: "pg",
        tier: "DATA / INFRA",
        code: "N-05",
        title: "PostgreSQL 16 Ledger",
        tech: "ACID · Multi-Branch COA",
        detailEn:
          "Single transactional database guaranteeing atomic inventory movements, workshop invoicing, and branch journal entries.",
        detailId:
          "Satu database transaksional ACID yang menjamin mutasi stok atomik, faktur bengkel, dan jurnal akuntansi cabang.",
        connectsTo: [],
      },
      {
        id: "redis",
        tier: "DATA / INFRA",
        code: "N-06",
        title: "Redis Cache & Token Store",
        tech: "Redis · Docker Compose",
        detailEn:
          "Caches hot loyalty payloads, API rate-limit counters, and session state to absorb workshop peak-hour check-ins.",
        detailId:
          "Menyimpan cache payload loyalty, penghitung rate-limit API, dan sesi untuk menyerap lonjakan jam sibuk bengkel.",
        connectsTo: [],
      },
    ],
  },
  "sihris-platform": {
    code: "ARCH-HRIS // SIHRIS",
    titleEn: "SiHRIS Mobile + Web Architecture",
    titleId: "Arsitektur Mobile + Web SiHRIS",
    subtitleEn: "Clean Architecture & BLoC engineered for 08:00 AM attendance spikes",
    subtitleId: "Clean Architecture & BLoC dirancang untuk lonjakan absensi pukul 08:00 pagi",
    nodes: [
      {
        id: "flutter",
        tier: "EDGE / CLIENT",
        code: "N-01",
        title: "SiHRIS Flutter ESS App",
        tech: "Dart · Clean Arch · BLoC",
        detailEn:
          "Solo-built mobile client with deterministic BLoC state machines, mock-GPS rejection, off-isolate selfie compression, and idempotent check-in keys.",
        detailId:
          "Aplikasi mobile Flutter yang dibangun solo dengan state machine BLoC, validasi anti-mock GPS, kompresi foto di isolate terpisah, dan kunci idempoten.",
        connectsTo: ["laravel", "fcm"],
      },
      {
        id: "web",
        tier: "EDGE / CLIENT",
        code: "N-02",
        title: "HR Admin Web Portal",
        tech: "Next.js · React · Laravel",
        detailEn:
          "Web dashboard for HR approvals, shift scheduling, geofence zones, attendance audits, and payroll export pipelines.",
        detailId:
          "Dashboard web HR untuk persetujuan cuti/lembur, pengaturan shift, zona geofence, audit kehadiran, dan ekspor payroll.",
        connectsTo: ["laravel"],
      },
      {
        id: "laravel",
        tier: "CORE ENGINE",
        code: "N-03",
        title: "Laravel REST & Auth Core",
        tech: "PHP · Token Refresh · Queues",
        detailEn:
          "Handles JWT/token rotation, geofence distance validation, approval state transitions, and background notification dispatch.",
        detailId:
          "Mengelola rotasi token, validasi radius geofence, alur persetujuan berjenjang, dan antrean notifikasi latar belakang.",
        connectsTo: ["db", "fcm"],
      },
      {
        id: "fcm",
        tier: "CORE ENGINE",
        code: "N-04",
        title: "Firebase Push & UAT",
        tech: "FCM · App Distribution",
        detailEn:
          "Delivers instant approval and announcement push alerts while automating flavor APK distribution to QA stakeholders.",
        detailId:
          "Mengirim notifikasi push persetujuan dan pengumuman real-time sekaligus mendistribusikan APK flavor otomatis ke tim QA.",
        connectsTo: [],
      },
      {
        id: "db",
        tier: "DATA / INFRA",
        code: "N-05",
        title: "Relational HRIS Storage",
        tech: "MySQL · Indexed Logs",
        detailEn:
          "Stores employee attendance logs, leave balances, reimbursement receipts, and shift histories with composite date/employee indexes.",
        detailId:
          "Menyimpan log kehadiran ribuan karyawan, saldo cuti, bukti reimbursement, dan riwayat shift dengan indeks komposit.",
        connectsTo: [],
      },
      {
        id: "ci",
        tier: "DATA / INFRA",
        code: "N-06",
        title: "GitLab CI/CD Pipeline",
        tech: "flutter analyze · Signed APK",
        detailEn:
          "Runs static analysis, unit tests, and reproducible signed flavor builds on every merge request.",
        detailId:
          "Menjalankan analisis statis, unit test, dan build APK bertanda tangan yang konsisten di setiap merge request.",
        connectsTo: ["flutter", "fcm"],
      },
    ],
  },
  "claude-switcher": {
    code: "ARCH-DESK // CLAUDE-SWITCHER",
    titleEn: "Tauri 2 + Rust Multi-Account Isolation",
    titleId: "Isolasi Multi-Akun Tauri 2 + Rust",
    subtitleEn: "Lightweight native Windows tray utility without Electron RAM bloat",
    subtitleId: "Utilitas tray Windows ringan tanpa beban RAM Electron",
    nodes: [
      {
        id: "tray",
        tier: "EDGE / CLIENT",
        code: "N-01",
        title: "Windows System Tray & UI",
        tech: "WebView2 · React · TypeScript",
        detailEn:
          "Instant profile switcher accessible from the taskbar tray with keyboard shortcuts and live running-state badges.",
        detailId:
          "Pengalih profil instan langsung dari system tray taskbar dengan indikator status aktif tiap akun.",
        connectsTo: ["rust"],
      },
      {
        id: "rust",
        tier: "CORE ENGINE",
        code: "N-02",
        title: "Tauri 2 Rust IPC Core",
        tech: "Rust · Win32 Process Control",
        detailEn:
          "Spawns isolated child processes, tracks PID lifecycles cleanly, and validates paths safely without invoking shell interpolation.",
        detailId:
          "Menjalankan proses anak terisolasi, melacak siklus hidup PID secara bersih, dan memvalidasi path aman tanpa injeksi shell.",
        connectsTo: ["sandbox", "config"],
      },
      {
        id: "sandbox",
        tier: "DATA / INFRA",
        code: "N-03",
        title: "Per-Profile AppData Sandboxes",
        tech: "--user-data-dir Isolation",
        detailEn:
          "Each Claude Desktop account keeps separate cookies, local storage, and Chromium session locks so multiple accounts run side-by-side.",
        detailId:
          "Setiap akun Claude Desktop memiliki direktori cookie, storage, dan lock sesi Chromium terpisah sehingga bisa berjalan bersamaan.",
        connectsTo: [],
      },
      {
        id: "config",
        tier: "DATA / INFRA",
        code: "N-04",
        title: "Local Profile Registry",
        tech: "JSON Store · Zero Telemetry",
        detailEn:
          "Stores profile labels, icons, and workspace flags 100% locally on disk — zero cloud sync, zero external network calls.",
        detailId:
          "Menyimpan label profil dan konfigurasi 100% lokal di disk tanpa sinkronisasi cloud atau panggilan jaringan luar.",
        connectsTo: [],
      },
    ],
  },
  "craftboard-heroes": {
    code: "ARCH-GAME // CRAFTBOARD-URP",
    titleEn: "Unity 6 URP Action-Roguelike Pipeline",
    titleId: "Pipeline Action-Roguelike Unity 6 URP",
    subtitleEn: "60 FPS WebGL & Desktop architecture with Quick Draw time-dilation",
    subtitleId: "Arsitektur 60 FPS WebGL & Desktop dengan dilatasi waktu Quick Draw",
    nodes: [
      {
        id: "input",
        tier: "EDGE / CLIENT",
        code: "N-01",
        title: "Unified Input & Quick Draw UI",
        tech: "Unity Input System · Canvas",
        detailEn:
          "Handles WASD arena movement and seamless transition into the Quick Draw blueprint sketching overlay on mouse/touch.",
        detailId:
          "Mengatur gerak arena WASD dan transisi mulus ke mode menggambar blueprint senjata Quick Draw pada mouse/layar sentuh.",
        connectsTo: ["time", "loop"],
      },
      {
        id: "time",
        tier: "CORE ENGINE",
        code: "N-02",
        title: "Decoupled Time-Scale Engine",
        tech: "fixedDeltaTime · unscaledDeltaTime",
        detailEn:
          "Slows world physics and enemy AI smoothly during Quick Draw while keeping drawing responsiveness and UI animations at full 60 FPS.",
        detailId:
          "Melambatkan fisika dunia dan AI musuh saat Quick Draw sambil menjaga respons gambar dan UI tetap mulus 60 FPS.",
        connectsTo: ["loop"],
      },
      {
        id: "loop",
        tier: "CORE ENGINE",
        code: "N-03",
        title: "Wave Spawner & Object Pools",
        tech: "C# · Zero-GC Pooling",
        detailEn:
          "Recycles projectiles, cardboard enemies, and hit VFX through pre-warmed pools to eliminate WebGL garbage-collection stutters.",
        detailId:
          "Mendaur ulang proyektil, musuh kardus, dan efek partikel lewat pool pra-alokasi agar bebas stutter GC di WebGL.",
        connectsTo: ["urp", "build"],
      },
      {
        id: "urp",
        tier: "DATA / INFRA",
        code: "N-04",
        title: "Trimmed URP Render Pipeline",
        tech: "Unity 6 URP · Stripped Shaders",
        detailEn:
          "Strips unused lighting variants and bakes stylized cardboard materials for compact browser downloads and crisp WebGL frame pacing.",
        detailId:
          "Memangkas varian shader tak terpakai dan mengoptimalkan material kardus agar ukuran unduhan WebGL ramping dan stabil.",
        connectsTo: [],
      },
      {
        id: "build",
        tier: "DATA / INFRA",
        code: "N-05",
        title: "Brotli WebGL & Desktop Build",
        tech: "WASM · itch.io Delivery",
        detailEn:
          "Compiles dual-target builds (Brotli-compressed WebGL + Windows Desktop) from one clean C# gameplay core.",
        detailId:
          "Menghasilkan build dual-target (WebGL terkompresi Brotli + Desktop Windows) dari satu inti gameplay C# yang sama.",
        connectsTo: [],
      },
    ],
  },
  "bobogeng-platform": {
    code: "ARCH-VPS // BOBOGENG.COM",
    titleEn: "Self-Hosted Next.js 16 + Postgres 16 + R2 Stack",
    titleId: "Stack Self-Hosted Next.js 16 + Postgres 16 + R2",
    subtitleEn: "Zero-PaaS single-VPS architecture powering bobogeng.com",
    subtitleId: "Arsitektur single-VPS mandiri yang menjalankan bobogeng.com",
    nodes: [
      {
        id: "cf",
        tier: "EDGE / CLIENT",
        code: "N-01",
        title: "Cloudflare Edge & R2 CDN",
        tech: "SSL · Bot Fight · media.bobogeng.com",
        detailEn:
          "Caches static ISR pages globally, enforces Bot Fight Mode, and serves Sharp-optimized WebP media straight from Cloudflare R2.",
        detailId:
          "Menyimpan cache ISR secara global, mengaktifkan Bot Fight Mode, dan menyajikan gambar WebP langsung dari Cloudflare R2.",
        connectsTo: ["next"],
      },
      {
        id: "next",
        tier: "CORE ENGINE",
        code: "N-02",
        title: "Next.js 16 Standalone",
        tech: "Node 22 · 512MB Cap · ISR",
        detailEn:
          "Serves static ISR pages, live ATS PDF CV (/api/cv), RSS feed (/rss.xml), TOTP 2FA Admin CMS, and privacy-first telemetry.",
        detailId:
          "Menyajikan halaman ISR statis, CV PDF live (/api/cv), feed RSS (/rss.xml), Admin CMS 2FA TOTP, dan telemetri tanpa cookie.",
        connectsTo: ["pg", "r2"],
      },
      {
        id: "pg",
        tier: "DATA / INFRA",
        code: "N-03",
        title: "Internal PostgreSQL 16",
        tech: "256MB Cap · Port 5432 Closed",
        detailEn:
          "Isolated on a private Docker bridge network storing CMS content, inquiries, audit logs, TOTP secrets, and daily analytics counters.",
        detailId:
          "Terisolasi di jaringan bridge internal Docker menyimpan konten CMS, inquiry, audit log, 2FA TOTP, dan statistik harian.",
        connectsTo: ["backup"],
      },
      {
        id: "r2",
        tier: "DATA / INFRA",
        code: "N-04",
        title: "R2 Buckets + Telegram Ops",
        tech: "bobogeng-media · bobogeng-backup",
        detailEn:
          "Separates public WebP media from private encrypted database dumps while routing inquiry & failure alerts to Telegram.",
        detailId:
          "Memisahkan bucket media publik dari dump database privat sambil mengirim notifikasi inquiry dan kegagalan ke Telegram.",
        connectsTo: [],
      },
      {
        id: "backup",
        tier: "DATA / INFRA",
        code: "N-05",
        title: "Daily Dump + Restore Drill",
        tech: "pg_dump -Fc · Weekly Verify",
        detailEn:
          "Dumps PostgreSQL daily, syncs snapshots to R2 with 30-day retention, and runs weekly automated scratch-DB restore verification.",
        detailId:
          "Menjalankan pg_dump harian, sinkronisasi ke R2 dengan retensi 30 hari, dan uji restore otomatis ke DB sementara tiap minggu.",
        connectsTo: ["r2"],
      },
    ],
  },
};

const NOTE_TO_BLUEPRINT: Record<string, string> = {
  "odoo-19-multi-branch-automotive-erp": "mflash-odoo-19-erp",
  "flutter-clean-architecture-bloc-offline-hris": "sihris-platform",
  "self-hosted-nextjs-16-docker-postgres-vps": "bobogeng-platform",
  "tauri-2-rust-multi-account-desktop-switcher": "claude-switcher",
  "unity-6-urp-webgl-action-roguelike-optimization": "craftboard-heroes",
};

export function getArchitectureBlueprint(slug: string): ArchBlueprint | null {
  return BLUEPRINTS[slug] ?? BLUEPRINTS[NOTE_TO_BLUEPRINT[slug] ?? ""] ?? null;
}

export function hasArchitectureBlueprint(slug: string): boolean {
  return getArchitectureBlueprint(slug) !== null;
}
