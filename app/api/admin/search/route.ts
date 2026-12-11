import { NextResponse } from "next/server";
import {
  listAdminCareers,
  listAdminInquiries,
  listAdminNda,
  listAdminNotes,
  listAdminProjects,
} from "@/lib/admin/queries";
import { getCurrentAdminSession } from "@/lib/auth/session";

export async function GET(): Promise<NextResponse> {
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [projects, notes, nda, careers, inquiries] = await Promise.all([
    listAdminProjects(),
    listAdminNotes(),
    listAdminNda(),
    listAdminCareers(),
    listAdminInquiries(50),
  ]);

  return NextResponse.json({
    projects: projects.map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      category: p.category,
      status: p.status,
    })),
    notes: notes.map((n) => ({
      id: n.id,
      slug: n.slug,
      title: n.title,
      category: n.category,
      status: n.status,
    })),
    nda: nda.map((d) => ({
      id: d.id,
      title: d.title,
      sector: d.sector,
      status: d.status,
    })),
    careers: careers.map((c) => ({
      id: c.id,
      role: c.role,
      company: c.company,
      period: c.period,
    })),
    inquiries: inquiries.map((inq) => ({
      id: inq.id,
      ticketId: inq.ticketId,
      name: inq.name,
      projectType: inq.projectType,
      status: inq.status,
    })),
  });
}
