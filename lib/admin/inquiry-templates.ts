export type ReplyTemplateId =
  | "custom"
  | "discovery"
  | "scope"
  | "estimate"
  | "availability"
  | "politeDecline";

export interface InquiryTemplateContext {
  ticketId: string;
  name: string;
  projectType: string;
  company?: string;
}

export interface BuiltReplyTemplate {
  subject: string;
  body: string;
}

export function buildInquiryReplyTemplate(
  template: ReplyTemplateId,
  locale: "en" | "id",
  inquiry: InquiryTemplateContext
): BuiltReplyTemplate | null {
  if (template === "custom") return null;

  if (locale === "id") {
    switch (template) {
      case "discovery":
        return {
          subject: `Re: [${inquiry.ticketId}] Jadwal Diskusi Singkat — ${inquiry.projectType}`,
          body: [
            `Halo ${inquiry.name},`,
            "",
            `Terima kasih atas brief untuk proyek ${inquiry.projectType}. Saya sudah membaca detail yang Anda kirimkan dan tertarik membahas kebutuhan arsitektur serta target jadwalnya.`,
            "",
            "Apakah Anda berkenan menjadwalkan panggilan diskusi singkat 20–30 menit minggu ini (UTC+7)? Silakan balas beberapa pilihan waktu yang nyaman bagi Anda.",
          ].join("\n"),
        };
      case "scope":
        return {
          subject: `Re: [${inquiry.ticketId}] Klarifikasi Ruang Lingkup — ${inquiry.projectType}`,
          body: [
            `Halo ${inquiry.name},`,
            "",
            `Terima kasih telah menghubungi saya terkait ${inquiry.projectType}. Agar saya bisa menyusun estimasi arsitektur dan waktu pengerjaan yang akurat, boleh dibantu beberapa detail berikut:`,
            "",
            "1. Target tanggal rilis atau milestone prioritas pertama",
            "2. Sistem/API existing yang perlu diintegrasikan (jika ada)",
            "3. Perkiraan jumlah pengguna aktif dan kebutuhan hosting",
            "",
            "Jika sudah ada dokumen spesifikasi, Figma, atau diagram alur, silakan lampirkan langsung di balasan email ini.",
          ].join("\n"),
        };
      case "estimate":
        return {
          subject: `Re: [${inquiry.ticketId}] Estimasi Awal & Tahapan — ${inquiry.projectType}`,
          body: [
            `Halo ${inquiry.name},`,
            "",
            `Berdasarkan brief ${inquiry.projectType} yang Anda kirimkan, berikut gambaran tahapan implementasi yang biasanya paling efektif:`,
            "",
            "- Fase 1 (Minggu 1): Audit kebutuhan, desain skema data & kontrak API",
            "- Fase 2 (Minggu 2–4): Implementasi inti, integrasi layanan & pengujian otomatis",
            "- Fase 3 (Minggu 5): UAT, hardening keamanan & deployment produksi",
            "",
            "Beri tahu saya jika pendekatan bertahap ini sesuai agar kita bisa membahas estimasi finalnya.",
          ].join("\n"),
        };
      case "availability":
        return {
          subject: `Re: [${inquiry.ticketId}] Slot Ketersediaan Pengerjaan — ${inquiry.projectType}`,
          body: [
            `Halo ${inquiry.name},`,
            "",
            `Terima kasih banyak atas ketertarikan Anda untuk berkolaborasi pada ${inquiry.projectType}.`,
            "",
            "Saat ini kapasitas pengerjaan saya sedang terisi penuh hingga akhir bulan, dan slot proyek baru berikutnya tersedia mulai awal bulan depan. Kita tetap bisa menyelesaikan sesi discovery serta mengunci ruang lingkup lebih awal minggu ini agar implementasi langsung berjalan tepat waktu.",
            "",
            "Jika jadwal tersebut sesuai dengan rencana rilis Anda, silakan beri tahu waktu terbaik untuk diskusi singkat.",
          ].join("\n"),
        };
      case "politeDecline":
        return {
          subject: `Re: [${inquiry.ticketId}] Pembaruan Brief — ${inquiry.projectType}`,
          body: [
            `Halo ${inquiry.name},`,
            "",
            `Terima kasih sudah meluangkan waktu mengirimkan brief untuk ${inquiry.projectType}.`,
            "",
            "Setelah meninjau kebutuhan dan jadwal saat ini, saya mohon maaf belum dapat mengambil proyek ini agar kualitas dan fokus pada komitmen yang sedang berjalan tetap terjaga.",
            "",
            "Semoga proyek Anda berjalan lancar — jika ke depannya membutuhkan dukungan arsitektur Next.js, Laravel, Flutter, atau Odoo 19, silakan hubungi saya kembali kapan saja.",
          ].join("\n"),
        };
    }
  }

  switch (template) {
    case "discovery":
      return {
        subject: `Re: [${inquiry.ticketId}] Discovery Call — ${inquiry.projectType}`,
        body: [
          `Hi ${inquiry.name},`,
          "",
          `Thank you for sharing the brief for ${inquiry.projectType}. I've reviewed your notes and would love to walk through the architecture requirements and target timeline together.`,
          "",
          "Would you be open to a 20–30 minute discovery call this week (UTC+7)? Feel free to reply with two or three time slots that work best for you.",
        ].join("\n"),
      };
    case "scope":
      return {
        subject: `Re: [${inquiry.ticketId}] Scope Clarification — ${inquiry.projectType}`,
        body: [
          `Hi ${inquiry.name},`,
          "",
          `Thanks for reaching out regarding ${inquiry.projectType}. To prepare an accurate technical plan and estimate, could you share a few quick details:`,
          "",
          "1. Target launch date or first priority milestone",
          "2. Existing APIs, ERPs, or databases we need to integrate with",
          "3. Expected active users and preferred hosting environment",
          "",
          "If you already have a spec doc, Figma link, or architecture sketch, feel free to reply directly with them.",
        ].join("\n"),
      };
    case "estimate":
      return {
        subject: `Re: [${inquiry.ticketId}] Initial Approach & Timeline — ${inquiry.projectType}`,
        body: [
          `Hi ${inquiry.name},`,
          "",
          `Based on your ${inquiry.projectType} brief, here is how I recommend structuring delivery so you get production checkpoints early:`,
          "",
          "- Phase 1 (Week 1): Technical discovery, data schema & API contract design",
          "- Phase 2 (Weeks 2–4): Core implementation, integrations & automated verification",
          "- Phase 3 (Week 5): Staging UAT, security hardening & production rollout",
          "",
          "Let me know if this phased roadmap aligns with your goals and we can lock in the exact scope.",
        ].join("\n"),
      };
    case "availability":
      return {
        subject: `Re: [${inquiry.ticketId}] Upcoming Availability Window — ${inquiry.projectType}`,
        body: [
          `Hi ${inquiry.name},`,
          "",
          `Thank you for considering me for ${inquiry.projectType}.`,
          "",
          "My active delivery queue is currently booked through the end of the month, with my next full build slot opening early next month. We can still run technical discovery and lock in architecture specs this week so engineering starts smoothly on day one.",
          "",
          "Let me know if that timeline works with your roadmap and I'll share available call slots.",
        ].join("\n"),
      };
    case "politeDecline":
      return {
        subject: `Re: [${inquiry.ticketId}] Follow-up on ${inquiry.projectType}`,
        body: [
          `Hi ${inquiry.name},`,
          "",
          `Thank you for taking the time to send over your brief for ${inquiry.projectType}.`,
          "",
          "After reviewing the scope and my current engineering commitments, I won't be able to take this engagement on right now while maintaining the delivery standard I hold for active clients.",
          "",
          "Wishing you a smooth launch — feel free to reach back out anytime for future Next.js, Laravel, Flutter, or Odoo 19 initiatives.",
        ].join("\n"),
      };
  }
}
