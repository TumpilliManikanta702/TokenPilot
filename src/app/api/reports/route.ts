import { NextResponse } from "next/server";
import { calculateOptimizationReport } from "@/lib/cost-engine";
import { saveReportToDatabase } from "@/lib/db/reports";
import { analyzeWorkloadPayloadSchema } from "@/lib/validation/workload";

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const parsed = analyzeWorkloadPayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Invalid workload specification.",
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 },
    );
  }

  const result = calculateOptimizationReport(parsed.data.lines, {
    routingSplitPct: parsed.data.routingSplitPct,
    includeCommittedCapacity: parsed.data.includeCommittedCapacity,
  });

  try {
    const saved = await saveReportToDatabase({
      inputMode: parsed.data.inputMode,
      lines: parsed.data.lines,
      result,
    });

    if (saved) {
      return NextResponse.json(
        {
          ok: true,
          persisted: true,
          publicId: saved.publicId,
          publicUrl: `/report/${saved.publicId}`,
          result,
        },
        { status: 201 },
      );
    }

    return NextResponse.json(
      {
        ok: true,
        persisted: false,
        publicId: null,
        publicUrl: "/report/local",
        warning:
          "PostgreSQL database (DATABASE_URL) is not configured. Showing deterministic ephemeral calculation; configure Neon PostgreSQL to generate persistent shareable URLs.",
        result,
      },
      { status: 200 },
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Calculation succeeded, but persisting the report to PostgreSQL failed. Verify DATABASE_URL and migrations.",
      },
      { status: 500 },
    );
  }
}
