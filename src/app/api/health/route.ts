import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  isDatabaseConfigured,
  isGroqConfigured,
  isResendConfigured,
} from "@/lib/env";
import {
  PRICING_LAST_VERIFIED_DATE,
  PRICING_SNAPSHOT_VERSION,
} from "@/lib/models/registry";

export const dynamic = "force-dynamic";

export async function GET() {
  const databaseConfigured = isDatabaseConfigured();
  let databaseReachable = false;

  if (databaseConfigured) {
    try {
      const db = getDb();
      if (db) {
        await db.execute(sql`SELECT 1`);
        databaseReachable = true;
      }
    } catch {
      databaseReachable = false;
    }
  }

  const aiIntake = isGroqConfigured();
  const emailDelivery = isResendConfigured();
  const isDegraded = databaseConfigured && !databaseReachable;

  return NextResponse.json(
    {
      status: isDegraded ? "degraded" : "ok",
      pricingSnapshotVersion: PRICING_SNAPSHOT_VERSION,
      pricingVerifiedAt: PRICING_LAST_VERIFIED_DATE,
      capabilities: {
        database: databaseReachable,
        aiIntake,
        emailDelivery,
      },
      details: {
        databaseConfigured,
        databaseReachable,
        aiIntakeConfigured: aiIntake,
        emailConfigured: emailDelivery,
      },
    },
    { status: isDegraded ? 503 : 200 },
  );
}
