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
} as const;

export const PROJECT_ID_COPY: Record<string, { summaryId: string }> = {
  "sihris-platform": {
    summaryId:
      "Aplikasi employee self-service Flutter yang saya bangun secara solo (Clean Architecture & BLoC) melayani ribuan karyawan untuk absensi GPS/kamera real-time, cuti, reimbursement, dan notifikasi — terintegrasi dengan modul web HRIS Laravel, React, dan Next.js.",
  },
  "craftboard-heroes": {
    summaryId:
      "Game survival arena 3D action-roguelike top-down di Unity 6 URP untuk WebGL & Desktop: hadapi gelombang monster dunia kardus dan aktifkan Quick Draw untuk melambatkan waktu sambil menggambar blueprint senjata.",
  },
  "ketik-mancing": {
    summaryId:
      "Game edukasi mengetik & memancing berbahasa Indonesia peraih Juara 2 Nasional KMIPN VII (Unity URP): kumpulkan umpan dengan mengetik kata, tarik ikan lewat tantangan cepat, dan lengkapi ensiklopedia spesies lintas lokasi.",
  },
  "mflash-odoo-19-erp": {
    summaryId:
      "Suite ERP Odoo 19 self-hosted untuk operasional bengkel & ritel otomotif multi-cabang (26+ addon kustom, 18+ aktif di produksi harian): repair order, transfer cabang, invoice, dashboard penjualan, RBAC jabatan, SKU/barcode otomatis, API loyalty, pelacak servis publik, dan integrasi Android.",
  },
  "rakit-ai-platform": {
    summaryId:
      "Platform operasional AI modular (Self-Hosted & Cloud SaaS) yang dikembangkan di Coding Folks (Fase 1–3 selesai): inti RBAC multi-workspace, AI gateway, workflow agen, serta Social Studio lintas Meta, LinkedIn, X, Threads, Pinterest, TikTok & YouTube.",
  },
  "teskra-studio": {
    summaryId:
      "Studio desain PWA offline-first (< 156 kB gzip JS awal) untuk Fuse Beads (Perler/Hama/Artkal), Seed Beads, Cross-Stitch (.oxs), Tapestry Crochet & Pixel Art — didukung backend komunitas di Hono, PostgreSQL 16 & Cloudflare R2.",
  },
  "claude-switcher": {
    summaryId:
      "Aplikasi desktop Windows system-tray open-source berbasis Tauri 2 & Rust untuk menjalankan beberapa akun Claude Desktop berdampingan — lengkap dengan telemetri RAM langsung, antarmuka bilingual ID/EN, tema gelap/terang, dan rilis otomatis GitHub.",
  },
  sakinahplan: {
    summaryId:
      "Pendamping persiapan pernikahan & keuangan pasangan berbasis Flutter (Android, iOS, Web PWA), Fastify 5, dan Prisma 7 — didukung sistem desain 58 layar yang terinspirasi warna hijau/marun Buku Nikah Indonesia.",
  },
  "kasaba-kspps-saas": {
    summaryId:
      "Add-on koperasi syariah (KSPPS) multi-tenant untuk SaaS akuntansi UKM Kasaba (CoA PSAK, e-Faktur DJP): akad pembiayaan, jadwal bagi hasil, portal anggota ber-OTP, pengingat WhatsApp/email, laporan PDF, dan pengujian otomatis.",
  },
  "kompetisiku-platform": {
    summaryId:
      "Ekosistem lomba & acara end-to-end tempat penyelenggara menerbitkan lini masa dan hadiah, peserta mendaftar & membayar, serta papan peringkat mendorong partisipasi — dibangun dengan Next.js, Express, MongoDB, Turborepo, dan klien Android Kotlin.",
  },
  oxshiftgen: {
    summaryId:
      "Game puzzle-platformer 3D co-op lokal 2 pemain di Unity 6 untuk Global Game Jam 2026: berkoordinasi membawa satu Cursed Mask yang memberi boost kecepatan sebelum memicu efek samping berwaktu (licin, stun, invert) sambil mengangkut tabung oksigen.",
  },
  "colgate-vitamin-c-blast": {
    summaryId:
      "Game arcade layar sentuh portrait offline-first untuk booth Android TV vertikal 43 inci Colgate Optic White Vitamin C: sentuh molekul Vitamin C selama 30 detik hingga meteran sikat gigi mencapai 95%, lengkap dengan panduan instalasi venue.",
  },
  "ontable-studio-platform": {
    summaryId:
      "Situs portofolio studio bertema retro CRT bilingual (ID/EN) berpasangan dengan Admin Dashboard CMS 9 modul mandiri yang dilengkapi tema ganda, RBAC, Audit Log, Revision History, Social Share Preview, Media Crop, dan Command Palette.",
  },
  "coding-folks-platform": {
    summaryId:
      "Landing page agensi bilingual (EN/ID) codingfolks.dev dengan Vite 8, React 19, TypeScript 6, Tailwind v4, dan header keamanan CSP ketat — terhubung ke Coding Folks Hub berbasis Payload CMS 3, Next.js, dan PostgreSQL.",
  },
  "jakarta-tourism-portal": {
    summaryId:
      "Portal pariwisata resmi multibahasa Provinsi DKI Jakarta (enjoy.jakarta.go.id) yang menyatukan destinasi kota, kalender acara, direktori hotel, artikel wisata, dan tur virtual 360° — dirancang di Figma dan dibangun dengan Nuxt, Vue.js, dan GSAP.",
  },
  "disparekraf-jakarta": {
    summaryId:
      "Portal resmi Dinas Pariwisata dan Ekonomi Kreatif DKI Jakarta (disparekraf.jakarta.go.id) yang memuat kebijakan dinas, pengumuman publik, berita, kalender kegiatan, PPID, serta tema acara musiman Jakcation.",
  },
  "casavarya-residences": {
    summaryId:
      "Situs properti hunian editorial untuk Casa Varya Residences oleh Mudaya Land di Jakarta Barat (casavarya.com): showcase master plan, denah tipe rumah interaktif, keunggulan kawasan, dan form prospek penjualan dengan Next.js & TypeScript.",
  },
  "expilon-mobile-ui": {
    summaryId:
      "Desain aplikasi mobile Juara 1 Divisi Chaos UI Design Astro 2022: platform sosial & portofolio kode mode gelap bagi developer untuk berbagi feed proyek, menjelajahi potongan kode, dan terhubung dengan sesama engineer.",
  },
  "covid-guide-ui": {
    summaryId:
      "Desain platform web kesehatan publik Juara 2 Divisi IPTEK UI/UX Astro 2021: dashboard statistik pandemi langsung, berita terverifikasi Indonesia & global, edukasi kebersihan 8 langkah berilustrasi, dan jadwal vaksinasi regional.",
  },
  "3d-product-concepts": {
    summaryId:
      "Showcase Figma Coding Folks berisi tiga konsep landing page & e-commerce produk 3D berkontras tinggi: Axen (speaker Bluetooth ringkas), Boffax (suntikan medis isi ulang), dan GiBo (toko skuter listrik sporty).",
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

export const CAREER_ID_COPY: Record<string, { summaryId: string }> = {
  "career-coding-folks": {
    summaryId:
      "Mendirikan dan memimpin studio rekayasa perangkat lunak yang menangani arsitektur sistem, tooling open-source, produk AI SaaS, sistem desain, dan standar CI/CD.",
  },
  "career-ontable-studio": {
    summaryId:
      "Memimpin arsitektur teknis, pemrograman gameplay, kualitas rilis, serta infrastruktur web & CMS studio untuk aktivasi brand komersial dan rilis game indie.",
  },
  "career-amanah-fullstack": {
    summaryId:
      "Mengembangkan platform mobile/web HRIS produksi, 26+ modul kustom ERP Odoo 19, SaaS akuntansi koperasi multi-tenant, serta platform web/CRM klien NDA.",
  },
  "career-amanah-intern": {
    summaryId:
      "Membangun modul operasional web internal, fitur marketplace/tiketing acara, dan dashboard check-in QR real-time menggunakan Laravel dan React.",
  },
  "career-sttnf-lecturer": {
    summaryId:
      "Mengajar kelas praktikum mahasiswa S1 pada mata kuliah Pemrograman Web Fullstack (PHP & Laravel) serta rekayasa dasar UI/UX.",
  },
  "career-medarya-disparekraf": {
    summaryId:
      "Merancang dan membangun portal web publik responsif, tema acara musiman, dan aset kampanye untuk platform pariwisata & ekonomi kreatif DKI Jakarta.",
  },
  "career-karejo": {
    summaryId:
      "Memimpin arah desain UI/UX end-to-end serta kolaborasi frontend untuk produk HR & payroll terpadu lintas web Next.js dan aplikasi mobile React Native.",
  },
  "career-cipta-teknologi": {
    summaryId:
      "Menyusun identitas web korporat terstruktur serta tata letak halaman responsif mode gelap/terang yang selaras dengan panduan merek klien.",
  },
  "career-jarvis-integrasi": {
    summaryId:
      "Mendukung implementasi sistem jaringan kritikal, validasi topologi perangkat keras, dokumentasi teknis, dan deliverable visual untuk proyek pertahanan nasional.",
  },
};
