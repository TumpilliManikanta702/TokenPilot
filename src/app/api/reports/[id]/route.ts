import { NextResponse } from "next/server";
import { getPublicReportById } from "@/lib/db/reports";
import { isDatabaseConfigured } from "@/lib/env";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error: "Database is not configured (DATABASE_URL missing).",
      },
      { status: 503 },
    );
  }

  const { id } = await context.params;
  const record = await getPublicReportById(id);

  if (!record) {
    return NextResponse.json(
      { ok: false, error: "Report not found." },
      { status: 404 },
    );
  }

  // Strictly returns non-sensitive report data; leads table is never queried here
  return NextResponse.json({
    ok: true,
    report: record,
  });
}
