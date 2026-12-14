/**
 * Natural Indonesian (ID) editorial translations for Bobogeng portfolio content.
 * Merged gracefully as defaults in `lib/content/repository.ts` so existing
 * PostgreSQL rows inherit full bilingual copy while `/admin` edits take precedence.
 */

export const PROFILE_ID_COPY = {
  taglineId:
    "Saya membangun sistem web produksi, aplikasi mobile Flutter, ERP Odoo 19, dan game Unity — mengubah operasional kompleks dan konsep interaktif menjadi perangkat lunak andal yang dipakai tim setiap hari.",
  availabilityLabelId: "Tersedia untuk konsultasi Fullstack, Flutter & Odoo 19",
  availabilityDetailId:
    "Terbuka untuk arsitektur fullstack, rilis mobile Flutter, kustomisasi ERP Odoo 19, pengembangan interaktif Unity, dan technical leadership.",
  availabilityNoteId:
    "Butuh implementasi HRIS/ERP skala perusahaan, aplikasi mobile yang tangguh, platform Next.js/Laravel berkecepatan tinggi, atau pengalaman web/game interaktif? Mari kita rancang ruang lingkupnya bersama.",
  aboutLeadId:
    "Lima tahun merilis aplikasi HRIS untuk ribuan karyawan, 26+ modul kustom ERP Odoo 19, SaaS multi-tenant, dan game Unity peraih penghargaan nasional — sembari memimpin tim di Coding Folks dan OnTable Studio.",
  aboutParagraphsId: [
    "Saya Irsal Fathi Farhat, S. Kom. (Bobogeng), Fullstack Engineer yang bekerja end-to-end dengan Laravel, Next.js/React, NestJS, Flutter, Odoo 19, Tauri, dan Unity 6. Mulai dari operasional spreadsheet yang rumit dan portal pariwisata pemerintah hingga PWA offline-first dan game 3D, saya berfokus pada arsitektur bersih, disiplin CI/CD, dan kode yang tetap mudah dirawat jangka panjang.",
    "Lulusan Cumlaude Teknik Informatika STT Terpadu Nurul Fikri (IPK 3.95 / 4.00) dengan empat penghargaan kompetisi rekayasa & UI/UX tingkat nasional dan kampus — termasuk Juara 2 KMIPN VII Padang (2025) lewat Ketik Mancing dan Juara 1 Astro 2022 Chaos UI Design.",
  ],
  statisticsId: {
    "stat-experience": {
      labelId: "Tahun berkarya",
      detailId: "2021 — 2026 · Web, mobile, ERP & game",
    },
    "stat-odoo": {
      labelId: "Modul Odoo 19",
      detailId: "mflash-erp · 18+ aktif di bengkel",
    },
    "stat-projects": {
      labelId: "Sistem dirilis",
      detailId: "20 publik · 4 enterprise NDA",
    },
    "stat-academic": {
      labelId: "IPK Cumlaude",
      detailId: "S1 Informatika · 4× penghargaan",
    },
  } as Record<string, { labelId: string; detailId: string }>,
  specsId: {
    Focus: {
      labelId: "Fokus",
      valueId: "Web Fullstack, Mobile Flutter, ERP Odoo 19, Game Unity 6 & UI/UX",
    },
    "Core stack": {
      labelId: "Stack inti",
      valueId: "Laravel, Next.js, React, Flutter, Odoo 19, NestJS, Fastify, Hono, Unity 6, Tauri",
    },
    Infrastructure: {
      labelId: "Infrastruktur",
      valueId:
        "PostgreSQL, MySQL, MongoDB, Redis, Docker, GitLab CI, GitHub Actions, Cloudflare R2",
    },
    Education: {
      labelId: "Pendidikan",
      valueId:
        "S1 Teknik Informatika · STT Terpadu Nurul Fikri (IPK 3.95, Cumlaude) · SMK Al Muhajirin (TKJ)",
    },
    Location: {
      labelId: "Lokasi",
      valueId: "Depok, Jawa Barat · Indonesia (WIB / UTC+7)",
    },
  } as Record<string, { labelId: string; valueId: string }>,
} as const;

export interface ProjectIdCopy {
  summaryId: string;
  roleId?: string;
  scopeId?: string;
  architectureNoteId?: string;
}

export const PROJECT_ID_COPY: Record<string, ProjectIdCopy> = {
  "sihris-platform": {
    summaryId:
      "Aplikasi employee self-service Flutter yang saya bangun secara solo (Clean Architecture & BLoC) melayani ribuan karyawan untuk absensi GPS/kamera real-time, cuti, reimbursement, dan notifikasi — terintegrasi dengan modul web HRIS Laravel, React, dan Next.js.",
    roleId: "Solo Mobile Engineer & Fullstack Contributor",
    scopeId: "Flutter ESS · Clean Architecture + BLoC · Modul Web HRIS",
    architectureNoteId: "Flutter Clean Architecture + BLoC · REST API Laravel",
  },
  "craftboard-heroes": {
    summaryId:
      "Game survival arena 3D action-roguelike top-down di Unity 6 URP untuk WebGL & Desktop: hadapi gelombang monster dunia kardus dan aktifkan Quick Draw untuk melambatkan waktu sambil menggambar blueprint senjata.",
    roleId: "Lead Game Programmer",
    scopeId: "Unity 6 URP · WebGL & Desktop · Mekanik Quick Draw",
    architectureNoteId: "Unity 6 URP · Object Pooling Tanpa GC · Build WebGL Brotli",
  },
  "ketik-mancing": {
    summaryId:
      "Game edukasi mengetik & memancing berbahasa Indonesia peraih Juara 2 Nasional KMIPN VII (Unity URP): kumpulkan umpan dengan mengetik kata, tarik ikan lewat tantangan cepat, dan lengkapi ensiklopedia spesies lintas lokasi.",
    roleId: "Lead Game Programmer",
    scopeId: "Juara 2 Nasional KMIPN VII · Game Edukasi Unity URP",
    architectureNoteId: "Unity URP · Sistem Mengetik Real-Time · Ensiklopedia Lokal",
  },
  "mflash-odoo-19-erp": {
    summaryId:
      "Suite ERP Odoo 19 self-hosted untuk operasional bengkel & ritel otomotif multi-cabang (26+ addon kustom, 18+ aktif di produksi harian): repair order, transfer cabang, invoice, dashboard penjualan, RBAC jabatan, SKU/barcode otomatis, API loyalty, pelacak servis publik, dan integrasi Android.",
    roleId: "Lead Odoo 19 ERP Engineer",
    scopeId: "26+ Addon Kustom · Multi-Cabang · RBAC Jabatan & REST API",
    architectureNoteId: "Odoo 19 Self-Hosted · PostgreSQL 16 · Isolasi Multi-Cabang",
  },
  "rakit-ai-platform": {
    summaryId:
      "Platform operasional AI modular (Self-Hosted & Cloud SaaS) yang dikembangkan di Coding Folks (Fase 1–3 selesai): inti RBAC multi-workspace, AI gateway, workflow agen, serta Social Studio lintas Meta, LinkedIn, X, Threads, Pinterest, TikTok & YouTube.",
    roleId: "Founder & Principal Architect",
    scopeId: "Next.js 16 · NestJS 12 · BullMQ · Social AI Studio",
    architectureNoteId: "Monorepo Open-Core · NestJS + Next.js + BullMQ + S3 Vault",
  },
  "teskra-studio": {
    summaryId:
      "Studio desain PWA offline-first (< 156 kB gzip JS awal) untuk Fuse Beads (Perler/Hama/Artkal), Seed Beads, Cross-Stitch (.oxs), Tapestry Crochet & Pixel Art — didukung backend komunitas di Hono, PostgreSQL 16 & Cloudflare R2.",
    roleId: "Lead Fullstack & PWA Architect",
    scopeId: "PWA Offline-First · Canvas 2D · Backend Hono & R2",
    architectureNoteId: "PWA Offline-First (<156 kB) · Hono + Postgres 16 + Cloudflare R2",
  },
  "claude-switcher": {
    summaryId:
      "Aplikasi desktop Windows system-tray open-source berbasis Tauri 2 & Rust untuk menjalankan beberapa akun Claude Desktop berdampingan — lengkap dengan telemetri RAM langsung, antarmuka bilingual ID/EN, tema gelap/terang, dan rilis otomatis GitHub.",
    roleId: "Creator & Rust/Tauri Engineer",
    scopeId: "Desktop Windows Open-Source · Tauri 2 + Rust · Multi-Akun",
    architectureNoteId: "Tauri 2 + Rust Win32 IPC · Isolasi Direktori AppData",
  },
  sakinahplan: {
    summaryId:
      "Pendamping persiapan pernikahan & keuangan pasangan berbasis Flutter (Android, iOS, Web PWA), Fastify 5, dan Prisma 7 — didukung sistem desain 58 layar yang terinspirasi warna hijau/marun Buku Nikah Indonesia.",
    roleId: "Tech Lead & Fullstack Flutter Engineer",
    scopeId: "Flutter Android/iOS/PWA · Fastify 5 + Prisma 7 · 58 Layar",
    architectureNoteId: "Flutter Multi-Platform · Fastify 5 + Prisma 7 + PostgreSQL",
  },
  "kasaba-kspps-saas": {
    summaryId:
      "Add-on koperasi syariah (KSPPS) multi-tenant untuk SaaS akuntansi UKM Kasaba (CoA PSAK, e-Faktur DJP): akad pembiayaan, jadwal bagi hasil, portal anggota ber-OTP, pengingat WhatsApp/email, laporan PDF, dan pengujian otomatis.",
    roleId: "Fullstack Engineer",
    scopeId: "Add-On SaaS Multi-Tenant · Pembiayaan Syariah · Portal OTP",
    architectureNoteId: "SaaS Multi-Tenant · CoA PSAK & e-Faktur · Pengingat WA/Email",
  },
  "kompetisiku-platform": {
    summaryId:
      "Ekosistem lomba & acara end-to-end tempat penyelenggara menerbitkan lini masa dan hadiah, peserta mendaftar & membayar, serta papan peringkat mendorong partisipasi — dibangun dengan Next.js, Express, MongoDB, Turborepo, dan klien Android Kotlin.",
    roleId: "Fullstack Engineer & Desainer UI/UX",
    scopeId: "Turborepo Web + Admin + API · Android Kotlin · UI/UX",
    architectureNoteId: "Next.js · Express · MongoDB · Turborepo · Kotlin Android",
  },
  oxshiftgen: {
    summaryId:
      "Game puzzle-platformer 3D co-op lokal 2 pemain di Unity 6 untuk Global Game Jam 2026: berkoordinasi membawa satu Cursed Mask yang memberi boost kecepatan sebelum memicu efek samping berwaktu (licin, stun, invert) sambil mengangkut tabung oksigen.",
    roleId: "Tech Lead & Developer Game Unity",
    scopeId: "Unity 6 URP · Co-op Lokal 2 Pemain · Global Game Jam '26",
    architectureNoteId: "Unity 6 URP · C# · Co-op Lokal 2 Pemain · Global Game Jam '26",
  },
  "colgate-vitamin-c-blast": {
    summaryId:
      "Game arcade layar sentuh portrait offline-first untuk booth Android TV vertikal 43 inci Colgate Optic White Vitamin C: sentuh molekul Vitamin C selama 30 detik hingga meteran sikat gigi mencapai 95%, lengkap dengan panduan instalasi venue.",
    roleId: "Tech Lead & Fullstack Game Developer",
    scopeId: 'PWA Portrait Offline-First · Kiosk TV 43" · Panduan Venue',
    architectureNoteId: 'React · TypeScript · PWA Offline · Booth TV Portrait 43"',
  },
  "ontable-studio-platform": {
    summaryId:
      "Situs portofolio studio bertema retro CRT bilingual (ID/EN) berpasangan dengan Admin Dashboard CMS 9 modul mandiri yang dilengkapi tema ganda, RBAC, Audit Log, Revision History, Social Share Preview, Media Crop, dan Command Palette.",
    roleId: "Tech Lead & Fullstack Developer",
    scopeId: "Web Studio CRT Bilingual · Admin CMS 9 Modul",
    architectureNoteId: "Vite 8 · React 19 · TypeScript 6 · CRT Bilingual · CMS 9 Modul",
  },
  "coding-folks-platform": {
    summaryId:
      "Landing page agensi bilingual (EN/ID) codingfolks.dev dengan Vite 8, React 19, TypeScript 6, Tailwind v4, dan header keamanan CSP ketat — terhubung ke Coding Folks Hub berbasis Payload CMS 3, Next.js, dan PostgreSQL.",
    roleId: "Founder & Lead Developer",
    scopeId: "Situs Agensi Bilingual · Hub Internal Payload CMS 3",
    architectureNoteId: "Vite 8 · React 19 · Payload CMS 3 · Next.js · PostgreSQL · Docker",
  },
  "jakarta-tourism-portal": {
    summaryId:
      "Portal pariwisata resmi multibahasa Provinsi DKI Jakarta (enjoy.jakarta.go.id) yang menyatukan destinasi kota, kalender acara, direktori hotel, artikel wisata, dan tur virtual 360° — dirancang di Figma dan dibangun dengan Nuxt, Vue.js, dan GSAP.",
    roleId: "Desainer UI & Frontend Developer",
    scopeId: "Portal Pariwisata Pemerintah · Multibahasa · Tur 360°",
    architectureNoteId: "Nuxt · Vue.js · GSAP · Portal Multibahasa · Figma",
  },
  "disparekraf-jakarta": {
    summaryId:
      "Portal resmi Dinas Pariwisata dan Ekonomi Kreatif DKI Jakarta (disparekraf.jakarta.go.id) yang memuat kebijakan dinas, pengumuman publik, berita, kalender kegiatan, PPID, serta tema acara musiman Jakcation.",
    roleId: "Desainer UI & Frontend Developer",
    scopeId: "Portal Resmi Pemprov · Tema Jakcation · Iklan Motion",
    architectureNoteId: "Nuxt · Vue.js · Tailwind CSS · Portal Pemprov · Figma",
  },
  "casavarya-residences": {
    summaryId:
      "Situs properti hunian editorial untuk Casa Varya Residences oleh Mudaya Land di Jakarta Barat (casavarya.com): showcase master plan, denah tipe rumah interaktif, keunggulan kawasan, dan form prospek penjualan dengan Next.js & TypeScript.",
    roleId: "Desainer UI/UX & Frontend Developer",
    scopeId: "Showcase Properti Next.js · Denah Unit · Funnel Prospek",
    architectureNoteId: "Next.js · React · TypeScript · Tailwind CSS · Swiper",
  },
  "expilon-mobile-ui": {
    summaryId:
      "Desain aplikasi mobile Juara 1 Divisi Chaos UI Design Astro 2022: platform sosial & portofolio kode mode gelap bagi developer untuk berbagi feed proyek, menjelajahi potongan kode, dan terhubung dengan sesama engineer.",
    roleId: "Desainer UI/UX",
    scopeId: "Desain UI Aplikasi Mobile Juara Nasional · Identitas Merek",
    architectureNoteId: "Figma · Adobe Illustrator · Juara 1 UI Design Astro 2022",
  },
  "covid-guide-ui": {
    summaryId:
      "Desain platform web kesehatan publik Juara 2 Divisi IPTEK UI/UX Astro 2021: dashboard statistik pandemi langsung, berita terverifikasi Indonesia & global, edukasi kebersihan 8 langkah berilustrasi, dan jadwal vaksinasi regional.",
    roleId: "Desainer UI/UX",
    scopeId: "Desain UI/UX Web Kesehatan Publik · Visualisasi Data",
    architectureNoteId: "Figma · UI Data Kesehatan Publik · Juara 2 UI/UX Astro 2021",
  },
  "3d-product-concepts": {
    summaryId:
      "Showcase Figma Coding Folks berisi tiga konsep landing page & e-commerce produk 3D berkontras tinggi: Axen (speaker Bluetooth ringkas), Boffax (suntikan medis isi ulang), dan GiBo (toko skuter listrik sporty).",
    roleId: "Desainer UI/UX & Visual Produk",
    scopeId: "3 Konsep Lengkap Landing Page & Toko Produk di Figma",
    architectureNoteId: "Figma · Callout Produk 3D · Konsep E-Commerce & Brand",
  },
};

export const NDA_ID_COPY: Record<string, { summaryId: string }> = {
  "conf-marketplace-events": {
    summaryId:
      "Platform perdagangan digital & operasional acara multi-produk mencakup marketplace online, check-in acara berbasis QR dengan dashboard scan admin real-time, serta halaman link-in-bio yang dapat dikustomisasi.",
  },
  "conf-recruitment": {
    summaryId:
      "Portal rekrutmen bilingual yang menghubungkan perusahaan dan pencari kerja lintas tiga peran (Superadmin, Perusahaan, Pelamar), termasuk fitur lamaran tamu tanpa wajib registrasi akun.",
  },
  "conf-manufacturing": {
    summaryId:
      "Website pemasaran animatif (ID/EN) untuk perusahaan manufaktur kemasan yang dipasangkan dengan CMS & CRM penangkap prospek berbasis Next.js + Prisma + PostgreSQL buatan sendiri tanpa ketergantungan CMS pihak ketiga.",
  },
  "conf-payroll": {
    summaryId:
      "Produk HR & payroll multi-platform (CV Karejo Indonesia) yang menggabungkan desain UI/UX web & mobile Figma dengan portal admin HR Next.js, API Express/MongoDB, dan aplikasi karyawan React Native.",
  },
};

export interface CareerIdCopy {
  roleId?: string;
  employmentTypeId?: string;
  summaryId: string;
  highlightsId?: readonly string[];
}

export const CAREER_ID_COPY: Record<string, CareerIdCopy> = {
  "career-coding-folks": {
    roleId: "Founder & Lead Developer",
    employmentTypeId: "Pendiri",
    summaryId:
      "Mendirikan dan memimpin studio rekayasa perangkat lunak yang menangani arsitektur sistem, tooling open-source, produk AI SaaS, sistem desain, dan standar CI/CD.",
    highlightsId: [
      "Merancang Rakit (`modular-ai-platform`), menuntaskan Fase 1–3 platform bisnis AI modular (self-hosted & Cloud SaaS) dan Social Studio lintas jejaring (Next.js 16, NestJS 12, BullMQ, PostgreSQL 17, Prisma 7, Redis 8).",
      "Merilis Teskra v3.5, studio pola kerajinan & pixel-art PWA offline-first (< 156 kB gzip) yang didukung API komunitas Hono + PostgreSQL 16 + Cloudflare R2.",
      "Merilis Claude Switcher (aplikasi tray Windows open-source MIT berbasis Tauri 2 & Rust) dan memimpin pengembangan SakinahPlan (Flutter + Fastify 5 + Prisma 7 + sistem desain 58 layar FigCraft).",
      "Membangun codingfolks.dev (Vite 8, React 19, TS 6, Nginx CSP) dan CMS internal Coding Folks Hub (Payload CMS 3, Next.js, PostgreSQL).",
    ],
  },
  "career-ontable-studio": {
    roleId: "Tech Lead, Full Stack & Game Developer",
    employmentTypeId: "Tech Lead",
    summaryId:
      "Memimpin arsitektur teknis, pemrograman gameplay, kualitas rilis, serta infrastruktur web & CMS studio untuk aktivasi brand komersial dan rilis game indie.",
    highlightsId: [
      "Merekayasa tiga judul Unity 6 URP: Craftboard Heroes (action-roguelike 3D dengan mekanik slow-motion Quick Draw, tayang di itch.io), Ketik Mancing (Juara 2 Nasional KMIPN VII Padang 2025), dan OxShiftGen (puzzle-platformer co-op lokal 2 pemain Global Game Jam '26).",
      "Mengirimkan Colgate '95% Vitamin C Blast', game booth layar sentuh portrait PWA offline-first untuk layar Android TV vertikal 43 inci lengkap dengan panduan instalasi venue.",
      "Membangun situs portofolio CRT bilingual (ID/EN) OnTable Studio beserta Admin Dashboard CMS 9 modul mandiri (RBAC, Audit Log, Revision History, Image Crop, Command Palette).",
    ],
  },
  "career-amanah-fullstack": {
    roleId: "Fullstack Developer",
    employmentTypeId: "Lepas / Freelance",
    summaryId:
      "Mengembangkan platform mobile/web HRIS produksi, 26+ modul kustom ERP Odoo 19, SaaS akuntansi koperasi multi-tenant, serta platform web/CRM klien NDA.",
    highlightsId: [
      "Membangun secara solo SiHRIS Mobile (Flutter, Clean Architecture, BLoC) melayani ribuan karyawan untuk absensi GPS/wajah real-time, cuti, reimbursement, dan notifikasi — terotomasi lewat GitLab CI/CD dan Firebase App Distribution.",
      "Mengembangkan modul web HRIS dengan Laravel, React.js, dan Next.js mencakup absensi langsung, penggajian, alur persetujuan, RBAC, serta landing page SiHRIS berbasis API.",
      "Mengembangkan dan merawat 26+ modul kustom Odoo 19 (`mflash-erp`, 18+ aktif di produksi harian) untuk operasional bengkel otomotif multi-cabang — lengkap dengan REST API loyalty, pelacakan servis publik, integrasi Android native, buku panduan bilingual, dan skrip deploy.",
      "Membangun add-on koperasi syariah (KSPPS) pada SaaS akuntansi UKM multi-tenant Kasaba beserta platform rekrutmen NDA dan CMS/CRM manufaktur bilingual.",
    ],
  },
  "career-amanah-intern": {
    roleId: "Web Developer",
    employmentTypeId: "Magang",
    summaryId:
      "Membangun modul operasional web internal, fitur marketplace/tiketing acara, dan dashboard check-in QR real-time menggunakan Laravel dan React.",
    highlightsId: [
      "Mengembangkan fitur inti aplikasi meliputi pengumuman internal, kebijakan reimbursement, serta alur manajemen tiket.",
      "Mengimplementasikan sistem check-in acara berbasis kode QR dengan dashboard scan admin real-time (React + Redux Toolkit) serta ekspor laporan spreadsheet lewat Laravel Excel.",
      "Mendukung pipeline acara marketplace dan link-in-bio bertrafik tinggi yang terintegrasi dengan Xendit dan antrean Redis/Horizon.",
    ],
  },
  "career-sttnf-lecturer": {
    roleId: "Asisten Dosen — Pemrograman Web & UI/UX",
    employmentTypeId: "Paruh Waktu",
    summaryId:
      "Mengajar kelas praktikum mahasiswa S1 pada mata kuliah Pemrograman Web Fullstack (PHP & Laravel) serta rekayasa dasar UI/UX.",
    highlightsId: [
      "Mengajar praktikum Pemrograman Web (PHP & Laravel) serta fondasi UI/UX melalui sesi kelas langsung dan forum diskusi terbuka.",
      "Menyusun modul pembelajaran terstruktur, contoh walkthrough kode, serta video tutorial rekaman bagi mahasiswa sarjana.",
    ],
  },
  "career-medarya-disparekraf": {
    roleId: "Frontend Developer / Desainer UI",
    employmentTypeId: "Kontrak Pemerintah",
    summaryId:
      "Merancang dan membangun portal web publik responsif, tema acara musiman, dan aset kampanye untuk platform pariwisata & ekonomi kreatif DKI Jakarta.",
    highlightsId: [
      "Merancang dan membangun antarmuka frontend untuk Enjoy Jakarta (`enjoy.jakarta.go.id`) dan Disparekraf DKI Jakarta (`disparekraf.jakarta.go.id`) dengan Nuxt/Vue, React, Angular, dan Alpine.js.",
      "Merawat tema musiman situs Jakcation yang selaras dengan agenda budaya Indonesia & Jakarta beserta buku panduan operator.",
      "Memproduksi peta vektor kustom, ikonografi, paket media sosial, dan iklan kampanye motion-graphic menggunakan Figma, Illustrator, Photoshop, Premiere Pro, dan After Effects.",
    ],
  },
  "career-karejo": {
    roleId: "Lead Desainer UI/UX",
    employmentTypeId: "Kontrak",
    summaryId:
      "Memimpin arah desain UI/UX end-to-end serta kolaborasi frontend untuk produk HR & payroll terpadu lintas web Next.js dan aplikasi mobile React Native.",
    highlightsId: [
      "Memimpin desain UI/UX platform HR & payroll terpadu Karejo untuk web dan mobile di Figma, termasuk set ikon merek kustom.",
      "Berkolaborasi langsung bersama tim engineer Next.js, Express/MongoDB, dan React Native untuk memastikan akurasi handoff komponen serta state interaksi.",
    ],
  },
  "career-cipta-teknologi": {
    roleId: "Desainer UI",
    employmentTypeId: "Kontrak",
    summaryId:
      "Menyusun identitas web korporat terstruktur serta tata letak halaman responsif mode gelap/terang yang selaras dengan panduan merek klien.",
    highlightsId: [
      "Merancang situs profil perusahaan korporat di Figma untuk varian tema gelap dan terang dengan hierarki informasi rapi sesuai panduan merek pemangku kepentingan.",
    ],
  },
  "career-jarvis-integrasi": {
    roleId: "Implementation Engineer",
    employmentTypeId: "Lepas / Freelance",
    summaryId:
      "Mendukung implementasi sistem jaringan kritikal, validasi topologi perangkat keras, dokumentasi teknis, dan deliverable visual untuk proyek pertahanan nasional.",
    highlightsId: [
      "Mendukung deliverable implementasi jaringan enterprise bagi Tentara Nasional Indonesia (topologi perangkat keras Cisco/Nokia).",
      "Melaksanakan validasi FATP dan SPE, peninjauan dokumentasi teknis, dukungan backup lapangan, serta deliverable visual.",
    ],
  },
};

export const NOTES_ID_COPY: Record<
  string,
  { titleId: string; excerptId: string; contentMdId: string }
> = {
  "odoo-19-multi-branch-automotive-erp": {
    titleId: "Merancang 26+ Modul Kustom Odoo 19 untuk Operasional Bengkel Otomotif Multi-Cabang",
    excerptId:
      "Bagaimana saya memisahkan batas ORM Python, RBAC berbasis jabatan, SKU/barcode otomatis, dan pelacak servis tanpa login di 4 cabang bengkel aktif.",
    contentMdId: `## Mengapa Kustomisasi ERP Monolitik Rapuh di Skala Multi-Cabang

Saat bengkel otomotif satu lokasi berkembang menjadi operasional servis dan ritel suku cadang multi-cabang, konfigurasi ERP standar cepat mengalami friksi. Mekanik butuh tampilan terfilter per shift, gudang butuh aturan SKU/barcode deterministik, finance butuh pemetaan COA ketat dengan gerbang persetujuan, dan pelanggan ingin memantau progres servis tanpa harus membuat akun baru.

Pada **mflash-erp**, ketimbang menumpuk seluruh logika bisnis ke satu modul raksasa, saya membagi sistem menjadi **26+ addon \`mflash_*\` Odoo 19 terfokus** (dengan 18+ modul inti aktif harian di produksi).

## 1. Batas Domain yang Tegas Antar Addon

Setiap modul memiliki kontrak operasional tunggal sehingga pembaruan maupun rollout cabang baru tidak saling mengganggu antar departemen:

- \`mflash_repair_order\` — penerimaan kendaraan, rincian jasa/suku cadang, filter shift teknisi, dan penerbitan invoice terpadu
- \`mflash_branch_transfer\` — persetujuan transfer stok antar cabang lengkap dengan penguncian reservasi stok
- \`mflash_sku_barcode\` — pembangkitan prefix SKU deterministik, barcode, serta validasi impor/ekspor Excel massal
- \`mflash_rbac_position\` — visibilitas menu dinamis dan alur approval yang langsung mengikuti jabatan HR
- \`mflash_repair_tracking\` — halaman pelacakan progres perbaikan publik berbasis token tanpa login pelanggan
- \`mflash_membership_api\` — REST API loyalitas ber-JWT dengan backing Redis untuk aplikasi Android native

## 2. RBAC Berbasis Jabatan Tanpa Mengelola 40 Grup Manual

Grup keamanan bawaan Odoo efektif hingga rotasi kepala cabang sering terjadi. Dengan mengikat hak akses dan visibilitas menu langsung ke jabatan \`hr.job\` serta domain \`ir.rule\` di sisi server, onboarding service advisor atau kasir baru cukup menetapkan **satu jabatan**, bukan mencentang 30 grup secara manual.

\`\`\`python
# Isolasi record per cabang ditegakkan langsung pada layer ORM
domain = [
    "|",
    ("branch_id", "=", False),
    ("branch_id", "in", user.allowed_branch_ids.ids),
]
\`\`\`

## 3. Deployment Berulang & Kesiapan Operator

Perangkat lunak enterprise paling sering tersendat saat serah terima, bukan saat penulisan kode. Setiap rilis dipasangkan dengan skrip deployment Docker + PostgreSQL + Redis + Nginx yang terversi serta buku panduan operator bilingual (ID/EN) agar kepala bengkel dapat menjalankan tutup buku dan stok opname secara mandiri.

> **Intisari:** Perlakukan addon ERP kustom layaknya microservice komposabel di dalam satu batas transaksi PostgreSQL — kepemilikan modul jelas, isolasi cabang dijaga server, dan endpoint pelanggan bebas friksi.`,
  },
  "flutter-clean-architecture-bloc-offline-hris": {
    titleId:
      "Membangun Aplikasi HRIS Flutter Enterprise secara Solo dengan Clean Architecture, BLoC & GitLab CI",
    excerptId:
      "Pelajaran merilis SiHRIS Mobile untuk ribuan karyawan harian: absensi GPS/kamera real-time, persetujuan cuti, push notification, dan rilis CI/CD tanpa drama.",
    contentMdId: `## Merancang Aplikasi untuk Lonjakan Absensi Pukul 08:00 Pagi

Aplikasi Employee Self-Service (ESS) memiliki pola trafik yang ekstrem: ribuan karyawan membuka aplikasi dalam jendela 5 menit yang sama pada jam masuk pagi, sering kali di area parkir basement atau jaringan seluler yang tidak stabil.

Saat membangun **SiHRIS Mobile** secara solo untuk PT. Amanah Karya Indonesia, saya menyusun kode dengan **Clean Architecture + BLoC** agar penyempurnaan UI, akses perangkat GPS/kamera, dan kontrak REST Laravel dapat berkembang secara independen.

## 1. Clean Architecture Berbasis Fitur yang Pragmatis

Abstraksi berlebihan mudah menenggelamkan engineer solo dalam boilerplate. Keseimbangan yang menjaga kecepatan rilis lintas modul Absensi, Cuti, Reimbursement, Lembur, dan Pengumuman:

- **Domain Layer**: entitas Dart murni, sealed class kegagalan, dan kontrak repository
- **Data Layer**: interceptor Dio (refresh token + retry terstruktur), mapper DTO, dan cache lokal
- **Presentation Layer**: state machine \`Bloc\` / \`Cubit\` terfokus dengan state UI yang immutable

\`\`\`dart
sealed class AttendanceState extends Equatable {
  const AttendanceState();
}

final class AttendanceReady extends AttendanceState {
  const AttendanceReady({
    required this.withinGeofence,
    required this.distanceMeters,
    required this.shiftWindow,
  });

  final bool withinGeofence;
  final double distanceMeters;
  final ShiftWindow shiftWindow;

  @override
  List<Object?> get props => [withinGeofence, distanceMeters, shiftWindow];
}
\`\`\`

## 2. Memperkuat Absensi GPS & Kamera di Perangkat Nyata

Perangkat Android di lapangan punya waktu lock GPS dan orientasi kamera yang beragam. Pengaman utama yang memangkas tiket kendala pengguna:

- **Validasi akurasi & mock-location**: menolak koordinat cache usang serta menampilkan panduan jelas bila akurasi GPS melampaui radius geofence.
- **Payload absensi idempoten**: request key buatan klien mencegah duplikasi clock-in saat karyawan menekan tombol dua kali di koneksi 4G lambat.
- **Umpan balik instan**: kompresi foto selfie dijalankan di luar main isolate sebelum upload multipart agar rana kamera terasa responsif.

## 3. GitLab CI Otomatis + Firebase App Distribution

Build APK manual dari laptop developer rentan salah flavor atau memakai URL API staging. Dengan menghubungkan GitLab CI untuk menjalankan \`flutter analyze\`, unit test, signed build, dan upload otomatis ke Firebase App Distribution, sesi UAT stakeholder berubah menjadi alur 1-klik per commit.

> **Intisari:** Arsitektur mobile terbaik tidak terasa oleh karyawan — mereka cukup menekan absen pukul 07:59, melihat konfirmasi instan, dan langsung mulai bekerja.`,
  },
  "self-hosted-nextjs-16-docker-postgres-vps": {
    titleId:
      "Menjalankan Next.js 16 Standalone + PostgreSQL 16 Self-Hosted + Cloudflare di Satu VPS",
    excerptId:
      "Catatan arsitektur di balik bobogeng.com: Docker multi-stage, batas RAM ketat, Postgres internal tanpa port publik, ISR on-demand, dan backup otomatis ke R2.",
    contentMdId: `## Mengapa Self-Host Next.js Modern di Satu VPS?

Platform PaaS memang praktis di awal, tetapi menjalankan container **Next.js 16 standalone** berdampingan dengan **PostgreSQL 16 Alpine** di balik Traefik + Cloudflare memberi biaya tetap yang terprediksi, kontrol SQL penuh, latensi DB lokal sub-milidetik, serta bebas cold-start.

Berikut arsitektur produksi nyata yang menjalankan **bobogeng.com**.

## 1. Build Docker Standalone Multi-Stage yang Ramping

Mode \`output: "standalone"\` di Next.js memangkas container runtime hanya berisi bundle server terpakai dan chunk statis — berjalan nyaman di dalam **batas 512 MB RAM** pada \`node:22-slim\`:

- **Stage 1 (\`deps\`)**: \`pnpm install --frozen-lockfile\` ter-cache terpisah dari perubahan kode sumber.
- **Stage 2 (\`builder\`)**: menjalankan \`pnpm build\` dengan fallback aman ke seed statis bila \`DATABASE_URL\` tidak diset di CI.
- **Stage 3 (\`runner\`)**: user non-root \`nextjs\`, healthcheck ke \`/robots.txt\`, dan nol devDependencies di image akhir.

## 2. PostgreSQL 16 Internal + Backup Off-Site R2 Otomatis

Container database (\`bobogeng-db\`, \`postgres:16-alpine\`, batas **256 MB RAM**) hanya tergabung pada bridge network privat Docker (\`bobogeng-internal\`) — **port 5432 tidak pernah dibuka ke host maupun internet**.

Container pendamping \`bobogeng-backup\` menjalankan snapshot harian terkompresi \`pg_dump -Fc | gzip\` dengan rotasi lokal sekaligus unggahan off-site ke **Cloudflare R2**, sehingga pemulihan tetap aman bahkan bila VPS bermasalah total.

## 3. Caching ISR + Revalidasi Admin Instan

Halaman publik (\`/\`, \`/resume\`, \`/notes\`, \`/projects/[slug]\`) memakai \`unstable_cache\` bertag per domain (\`portfolio:profile\`, \`portfolio:projects\`, \`portfolio:careers\`, \`portfolio:notes\`). Begitu perubahan disimpan di \`/admin\`, API menulis ke PostgreSQL dengan optimistic locking (\`expectedUpdatedAt\`), mencatat ke \`admin_audit_logs\`, dan langsung memicu \`revalidateTag\` + \`revalidatePath\` tanpa mengorbankan TTFB statis.

> **Intisari:** Anda tidak butuh Kubernetes atau tagihan cloud membengkak untuk menjalankan platform fullstack yang cepat, aman, dan terpantau — batas container disiplin, backup otomatis, dan edge caching Cloudflare sudah sangat mumpuni.`,
  },
  "tauri-2-rust-multi-account-desktop-switcher": {
    titleId:
      "Membangun Aplikasi System-Tray Windows Tanpa Bloat dengan Tauri 2 & Rust untuk Isolasi Multi-Akun",
    excerptId:
      "Cara saya membangun Claude Switcher berbasis Tauri 2 + Rust untuk menjalankan banyak akun Claude Desktop berdampingan via sandbox AppData tanpa beban RAM Electron.",
    contentMdId: `## Mengapa Aplikasi Desktop Multi-Akun Bentrok di Satu Session Lock

Banyak aplikasi desktop berbasis Chromium/Electron memberlakukan single-instance mutex pada satu direktori \`%APPDATA%\` global. Berpindah antara akun pribadi, workspace studio, dan akun klien memaksa logout, hapus token, dan kehilangan tab aktif berkali-kali sehari.

Untuk **Claude Switcher**, saya merancang utilitas Windows system-tray yang hampir tidak memakan RAM saat idle namun sanggup membuka instansi profil terisolasi dalam satu klik.

## 1. Memilih Tauri 2 + Rust Dibanding Electron untuk Utilitas Tray

Utilitas tray berjalan sepanjang hari kerja. Membundel runtime Chromium 180 MB terpisah hanya untuk switcher profil terasa boros. **Tauri 2** menghubungkan biner Rust ringan langsung ke WebView2 bawaan Windows:

- **Ukuran biner di bawah 15 MB** dengan jejak memori minimal saat diminimalkan ke system tray.
- **Perintah IPC Rust bertipe aman** (\`#[tauri::command]\`) meniadakan interpolasi string shell rawan bug saat meluncurkan executable.
- **Siklus tray native** menjaga pergantian profil tetap instan meski jendela pengaturan ditutup.

## 2. Sandbox Profil Deterministik Tanpa Meretas Registry

Ketimbang menukar berkas di folder instalasi utama (yang rawan merusak store SQLite/LevelDB saat masih ditulis), setiap profil memiliki direktori data tersendiri yang diteruskan lewat argumen proses:

\`\`\`rust
use std::process::Command;

pub fn spawn_isolated_profile(exe: &str, profile_dir: &str) -> std::io::Result<u32> {
    let child = Command::new(exe)
        .arg(format!("--user-data-dir={}", profile_dir))
        .spawn()?;
    Ok(child.id())
}
\`\`\`

Karena Chromium mengunci mutex single-instance pada path \`--user-data-dir\`, dua akun berbeda dapat berjalan berdampingan dengan cookie, local storage, dan crash recovery terpisah.

## 3. Pelacakan Proses Aman & Penutupan Bersih

Setiap profil mencatat child PID pada state Rust agar menu tray menampilkan status aktif secara akurat tanpa polling WMI agresif. Saat pengguna menutup instansi, aplikasi memverifikasi handle proses secara bersih.

> **Intisari:** Gunakan Tauri 2 + Rust untuk utilitas desktop yang hidup di system tray — keamanan proses lebih ketat, integrasi OS native, dan konsumsi RAM jauh di bawah Electron.`,
  },
  "unity-6-urp-webgl-action-roguelike-optimization": {
    titleId: "Merilis Game Action-Roguelike Unity 6 URP 60 FPS Mulus ke WebGL & Desktop",
    excerptId:
      "Pelajaran dari Craftboard Heroes di OnTable Studio: pemisahan time-dilation Quick Draw, object pooling bebas GC, pemangkasan shader URP, dan optimasi Brotli WebGL.",
    contentMdId: `## Mengapa WebGL Langsung Membongkar Setiap Kesalahan Alokasi di Unity

Game 3D action-roguelike top-down yang terasa ringan di GPU desktop bisa mudah patah-patah di Chrome WebGL. Eksekusi WASM single-threaded, batas heap ketat, dan jeda kompilasi shader langsung menghukum loop \`Instantiate()\` / \`Destroy()\` yang naif.

Saat mengembangkan **Craftboard Heroes** di **Unity 6 URP** bersama OnTable Studio, menjaga build browser dan desktop tetap stabil di 60 FPS bertumpu pada tiga kebiasaan arsitektur.

## 1. Memisahkan Time-Dilation Quick Draw dari Responsivitas UI

Mekanik utama Craftboard Heroes adalah **Quick Draw**: pemain memperlambat waktu di tengah pertempuran untuk menggambar blueprint senjata di atas gelombang monster kardus. Menurunkan \`Time.timeScale\` ke \`0.12f\` merusak animasi UI dan fisika bila jam simulasi tidak dipisahkan:

\`\`\`csharp
// Jaga langkah fisika tetap presisi saat slow-motion sementara UI memakai unscaled time
public void SetQuickDrawSlowMo(bool active)
{
    Time.timeScale = active ? 0.12f : 1.0f;
    Time.fixedDeltaTime = 0.02f * Time.timeScale;
}
\`\`\`

Seluruh input kanvas blueprint, jejak kursor, dan transisi HUD DOTween membaca \`Time.unscaledDeltaTime\`, sehingga menggambar terasa tajam meski musuh bergerak lambat di arena.

## 2. Object Pool Pre-Warmed untuk Wave, Proyektil & VFX

Pada wave tingkat lanjut, memunculkan puluhan musuh, angka damage, dan serpihan kardus tiap detik memicu jeda garbage collection di WebGL. Memindahkan seluruh entitas sementara ke registri \`ObjectPool<T>\` yang dipanaskan saat scene load menghilangkan frame drop di tengah pertempuran.

## 3. Memangkas Varian Shader URP & Kompresi Brotli

Build URP default mengompilasi ribuan varian fog, lightmap, dan reflection probe tak terpakai yang memperbesar durasi build dan ukuran WASM:

- **Pangkas fitur URP tak terpakai** (decal, shadow cascade berlebih, mode fog lama) pada aset Graphics/URP sebelum rilis.
- **Kompresi WebGL dengan Brotli** dan selaraskan ukuran tekstur ke cakupan kamera top-down nyata ketimbang ekspor 4K mentah.
- **Bagikan satu inti gameplay C# bersih** untuk WebGL dan Desktop dengan guard kompilasi khusus hanya di batas input dan penyimpanan.

> **Intisari:** Jadikan WebGL sebagai anggaran performa utama sejak hari pertama — ketika game Unity 6 URP Anda berjalan mulus tanpa stutter di tab browser, versi desktopnya akan terasa sangat kokoh.`,
  },
};
