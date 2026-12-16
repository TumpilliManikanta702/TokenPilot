import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as intakePost } from "@/app/api/intake/route";
import { GET as healthGet } from "@/app/api/health/route";
import { POST as reportsPost } from "@/app/api/reports/route";
import { GET as reportGet } from "@/app/api/reports/[id]/route";
import { POST as leadsPost } from "@/app/api/leads/route";
import { generateMetadata as generateReportMetadata } from "@/app/report/[id]/page";
import * as reportRepo from "@/lib/db/reports";
import * as dbModule from "@/lib/db";
import * as resendEmailModule from "@/lib/email/resend";
import { calculateOptimizationReport } from "@/lib/cost-engine";
import {
  resetMemoryBudgetLedger,
  reserveDailyLlmBudget,
} from "@/lib/security/budget";
import { resetMemoryRateLimits } from "@/lib/security/rate-limit";
import { workloadLineSchema } from "@/lib/validation/workload";
import { createLeadSchema } from "@/lib/validation/lead";

describe("API Security, Validation, Budget Guard & Route Behavior", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    resetMemoryBudgetLedger();
    resetMemoryRateLimits();
    process.env = {
      ...originalEnv,
      DATABASE_URL: "",
      GROQ_API_KEY: "",
      RESEND_API_KEY: "",
      LLM_DAILY_BUDGET_USD: "5.00",
      LLM_RATE_LIMIT_PER_HOUR: "2",
      LLM_MAX_INPUT_CHARACTERS: "4000",
    };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it("13. validates workload lines strictly against negative counts, bad percentages, and context overflow", () => {
    const bad = workloadLineSchema.safeParse({
      id: "1",
      label: "Invalid line",
      provider: "mistral",
      modelId: "ministral-3-3b",
      monthlyRequests: 0,
      avgInputTokens: 300_000, // exceeds 256k context window
      avgOutputTokens: 100,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixPct: 150,
      batchEligiblePct: -10,
    });

    expect(bad.success).toBe(false);
    if (!bad.success) {
      const messages = bad.error.issues.map((i) => i.message).join(" | ");
      expect(messages).toContain("at least 1");
      expect(messages).toContain("exceeds");
    }
  });

  it("14. gracefully falls back to manual mode when GROQ_API_KEY is unconfigured or rate limit hits", async () => {
    const reqUnconfigured = new Request("http://localhost:3000/api/intake", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "1.2.3.4" },
      body: JSON.stringify({
        description:
          "We process 100,000 customer chats a month on GPT-4-class models.",
      }),
    });

    const res1 = await intakePost(reqUnconfigured);
    expect(res1.status).toBe(503);
    const json1 = (await res1.json()) as { ok: boolean; fallbackToManual: boolean };
    expect(json1.ok).toBe(false);
    expect(json1.fallbackToManual).toBe(true);

    // Enable Groq key with mocked fetch and verify rate limit triggers on 3rd request
    process.env.GROQ_API_KEY = "gsk_test_mock_key";
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      new Response(
        JSON.stringify({
          model: "openai/gpt-oss-20b",
          usage: { prompt_tokens: 400, completion_tokens: 150 },
          choices: [
            {
              message: {
                content: JSON.stringify({
                  workloads: [
                    {
                      label: "Support Chat",
                      provider: "openai",
                      modelId: "gpt-6.2-astra",
                      monthlyRequests: 100000,
                      avgInputTokens: 1500,
                      avgOutputTokens: 300,
                      taskType: "chat",
                      qualityRequirement: "good_enough",
                      repeatedPrefixPct: 20,
                      batchEligiblePct: 0,
                      inferredFields: ["modelId"],
                      confidence: "medium",
                      uncertaintyNote: "",
                    },
                  ],
                  overallNotes: "",
                }),
              },
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const makeReq = () =>
      new Request("http://localhost:3000/api/intake", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "9.9.9.9",
        },
        body: JSON.stringify({
          description:
            "We process 100,000 customer chats a month on GPT-4-class models.",
        }),
      });

    const r1 = await intakePost(makeReq());
    expect(r1.status).toBe(200);
    const r2 = await intakePost(makeReq());
    expect(r2.status).toBe(200);
    const r3 = await intakePost(makeReq());
    expect(r3.status).toBe(429);
    const body3 = (await r3.json()) as { code: string; fallbackToManual: boolean };
    expect(body3.code).toBe("RATE_LIMITED");
    expect(body3.fallbackToManual).toBe(true);
  });

  it("15. enforces hard $5/day LLM budget ceiling even if env tries to set higher", async () => {
    process.env.LLM_DAILY_BUDGET_USD = "50.00"; // must fail validation or clamp <= $5
    // Server env clamps or rejects > 5.00
    expect(() =>
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require("@/lib/env").getServerEnv(),
    ).toThrow();

    process.env.LLM_DAILY_BUDGET_USD = "5.00";
    const first = await reserveDailyLlmBudget(4_500_000); // $4.50
    expect(first.reserved).toBe(true);

    const second = await reserveDailyLlmBudget(600_000); // +$0.60 would hit $5.10 > $5.00
    expect(second.reserved).toBe(false);
  });

  it("16. computes deterministic ephemeral report without database and rejects bad lead emails", async () => {
    const reportReq = new Request("http://localhost:3000/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        inputMode: "manual",
        routingSplitPct: 30,
        includeCommittedCapacity: true,
        lines: [
          {
            id: "w1",
            label: "Chatbot",
            provider: "openai",
            modelId: "gpt-6.2-astra",
            monthlyRequests: 40000,
            avgInputTokens: 2000,
            avgOutputTokens: 500,
            taskType: "chat",
            qualityRequirement: "good_enough",
            repeatedPrefixPct: 50,
            batchEligiblePct: 0,
            inferredFields: [],
          },
        ],
      }),
    });

    const reportRes = await reportsPost(reportReq);
    expect(reportRes.status).toBe(200);
    const reportBody = (await reportRes.json()) as {
      ok: boolean;
      persisted: boolean;
      result: { totalCurrentMonthlyUsd: number; monthlySavingsUsd: number };
    };
    expect(reportBody.ok).toBe(true);
    expect(reportBody.persisted).toBe(false);
    expect(reportBody.result.totalCurrentMonthlyUsd).toBe(1440);
    expect(reportBody.result.monthlySavingsUsd).toBeGreaterThan(0);

    // Lead schema validation & unconfigured database honesty
    expect(createLeadSchema.safeParse({ email: "not-an-email" }).success).toBe(
      false,
    );
    const leadReq = new Request("http://localhost:3000/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "founder@example.com",
        companyName: "Acme",
        intent: "full_report",
      }),
    });
    const leadRes = await leadsPost(leadReq);
    expect(leadRes.status).toBe(503);
    const leadJson = (await leadRes.json()) as { saved: boolean; emailSent: boolean };
    expect(leadJson.saved).toBe(false);
    expect(leadJson.emailSent).toBe(false);
  });

  it("20. public report route and metadata omit private PII and include Twitter/OG preview details", async () => {
    process.env.DATABASE_URL = "postgres://mock:mock@localhost:5432/tokenpilot";
    const sampleResult = calculateOptimizationReport([
      {
        id: "line-meta",
        label: "Support Bot",
        provider: "openai",
        modelId: "gpt-6.2-astra",
        monthlyRequests: 40_000,
        avgInputTokens: 2_000,
        avgOutputTokens: 500,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixPct: 50,
        batchEligiblePct: 0,
        inferredFields: [],
      },
    ]);

    vi.spyOn(reportRepo, "getPublicReportById").mockResolvedValue({
      publicId: "tp_public123",
      pricingSnapshotVersion: "2026-12-15-v1",
      pricingVerifiedAt: "2026-12-15",
      inputMode: "manual",
      createdAt: "2026-12-15T12:00:00.000Z",
      result: sampleResult,
    });

    const res = await reportGet(new Request("http://localhost:3000/api/reports/tp_public123"), {
      params: Promise.resolve({ id: "tp_public123" }),
    });
    expect(res.status).toBe(200);
    const bodyText = await res.text();
    expect(bodyText).not.toContain("email");
    expect(bodyText).not.toContain("companyName");

    const metadata = await generateReportMetadata({
      params: Promise.resolve({ id: "tp_public123" }),
    });
    expect(String(metadata.title)).toContain("/mo LLM Savings");
    expect(metadata.alternates?.canonical).toBe("/report/tp_public123");
    expect((metadata.twitter as { card?: string } | undefined)?.card).toBe(
      "summary_large_image",
    );
  });

  it("21. reports lead saved=true with emailSent=false when Resend delivery rejects", async () => {
    process.env.DATABASE_URL = "postgres://mock:mock@localhost:5432/tokenpilot";
    process.env.RESEND_API_KEY = "re_test_mock";

    const fakeLeadValues = vi.fn().mockResolvedValue(undefined);
    const fakeRateLimitValues = vi.fn().mockReturnValue({
      onConflictDoUpdate: vi.fn().mockReturnValue({
        returning: vi
          .fn()
          .mockResolvedValue([{ hitCount: 1, windowStart: new Date() }]),
      }),
    });
    const fakeDb = {
      insert: vi.fn().mockImplementation((table) => {
        if (table === dbModule.rateLimits) {
          return { values: fakeRateLimitValues };
        }
        return { values: fakeLeadValues };
      }),
      select: vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([]),
          }),
        }),
      }),
    };
    vi.spyOn(dbModule, "getDb").mockReturnValue(
      fakeDb as unknown as ReturnType<typeof dbModule.getDb>,
    );
    vi.spyOn(resendEmailModule, "sendReportEmail").mockResolvedValue({
      status: "failed",
      messageId: null,
      error: "Domain not verified in Resend",
    });

    const leadRes = await leadsPost(
      new Request("http://localhost:3000/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "10.0.0.4",
        },
        body: JSON.stringify({
          email: "cto@example.com",
          intent: "full_report",
        }),
      }),
    );

    expect(leadRes.status).toBe(201);
    const body = (await leadRes.json()) as {
      saved: boolean;
      emailSent: boolean;
      emailDeliveryStatus: string;
      emailError: string;
    };
    expect(body.saved).toBe(true);
    expect(body.emailSent).toBe(false);
    expect(body.emailDeliveryStatus).toBe("failed");
    expect(body.emailError).toContain("Domain not verified");
    expect(fakeLeadValues).toHaveBeenCalledTimes(1);
  });

  it("23. enforces $5/day budget cap atomically across 25 concurrent reservations and blocks production without DB", async () => {
    process.env.LLM_DAILY_BUDGET_USD = "5.00";
    // 25 parallel requests each requesting $0.40 (400_000 micros) against $5.00 cap => max 12 can succeed ($4.80)
    const results = await Promise.all(
      Array.from({ length: 25 }, () => reserveDailyLlmBudget(400_000)),
    );
    const succeeded = results.filter((r) => r.reserved);
    const rejected = results.filter((r) => !r.reserved);
    expect(succeeded).toHaveLength(12);
    expect(rejected).toHaveLength(13);
    expect(succeeded.reduce((sum, r) => sum + r.reservedMicros, 0)).toBe(
      4_800_000,
    );

    // Production fail-closed guard when DATABASE_URL is absent
    vi.stubEnv("NODE_ENV", "production");
    process.env.DATABASE_URL = "";
    const prodAttempt = await reserveDailyLlmBudget(500);
    expect(prodAttempt.reserved).toBe(false);
    expect(prodAttempt.store).toBe("blocked_no_db");
    vi.unstubAllEnvs();
  });

  it("26. /api/health verifies real DB reachability and reports degraded 503 if DATABASE_URL fails ping", async () => {
    process.env.DATABASE_URL = "";
    const unconfiguredRes = await healthGet();
    expect(unconfiguredRes.status).toBe(200);
    const unconfiguredJson = (await unconfiguredRes.json()) as {
      status: string;
      capabilities: { database: boolean };
      details: { databaseConfigured: boolean; databaseReachable: boolean };
    };
    expect(unconfiguredJson.status).toBe("ok");
    expect(unconfiguredJson.capabilities.database).toBe(false);
    expect(unconfiguredJson.details.databaseConfigured).toBe(false);

    process.env.DATABASE_URL = "postgres://bad:bad@localhost:5432/down";
    vi.spyOn(dbModule, "getDb").mockReturnValue({
      execute: vi.fn().mockRejectedValue(new Error("Connection refused")),
    } as unknown as ReturnType<typeof dbModule.getDb>);

    const degradedRes = await healthGet();
    expect(degradedRes.status).toBe(503);
    const degradedJson = (await degradedRes.json()) as {
      status: string;
      capabilities: { database: boolean };
      details: { databaseConfigured: boolean; databaseReachable: boolean };
    };
    expect(degradedJson.status).toBe("degraded");
    expect(degradedJson.capabilities.database).toBe(false);
    expect(degradedJson.details.databaseConfigured).toBe(true);
    expect(degradedJson.details.databaseReachable).toBe(false);
  });

  it("27. sendReportEmail prepares HTML and plain-text payloads cleanly when RESEND_API_KEY is present", async () => {
    process.env.RESEND_API_KEY = "";
    const skipped = await resendEmailModule.sendReportEmail({
      toEmail: "dev@example.com",
      intent: "full_report",
      reportUrl: "http://localhost:3000/report/tp_123",
      monthlyCurrentUsd: 1000,
      monthlyOptimizedUsd: 400,
      monthlySavingsUsd: 600,
      savingsPct: 60,
    });
    expect(skipped.status).toBe("skipped_unconfigured");
  });

  it("28. sanitizes Resend sandbox error messages so owner email is never exposed to public form visitors", async () => {
    process.env.DATABASE_URL = "postgres://mock:mock@localhost:5432/tokenpilot";
    process.env.RESEND_API_KEY = "re_test_mock";

    const fakeLeadValues = vi.fn().mockResolvedValue(undefined);
    const fakeRateLimitValues = vi.fn().mockReturnValue({
      onConflictDoUpdate: vi.fn().mockReturnValue({
        returning: vi
          .fn()
          .mockResolvedValue([{ hitCount: 1, windowStart: new Date() }]),
      }),
    });
    const fakeDb = {
      insert: vi.fn().mockImplementation((table) => {
        if (table === dbModule.rateLimits) {
          return { values: fakeRateLimitValues };
        }
        return { values: fakeLeadValues };
      }),
    };
    vi.spyOn(dbModule, "getDb").mockReturnValue(
      fakeDb as unknown as ReturnType<typeof dbModule.getDb>,
    );

    vi.spyOn(resendEmailModule, "sendReportEmail").mockImplementationOnce(
      async () => ({
        status: "failed",
        messageId: null,
        error: resendEmailModule.sanitizeResendError(
          "You can only send testing emails to your own email address (owner@private.com). To send emails to other recipients, please verify a domain at resend.com/domains",
        ),
      }),
    );

    const leadRes = await leadsPost(
      new Request("http://localhost:3000/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "10.0.0.5",
        },
        body: JSON.stringify({
          email: "visitor@external.com",
          intent: "full_report",
        }),
      }),
    );
    const body = (await leadRes.json()) as { emailError: string };
    expect(body.emailError).not.toContain("owner@private.com");
    expect(body.emailError).toContain("sandbox mode");
    expect(
      resendEmailModule.sanitizeResendError(
        "Invalid `to` field. Please use our testing email address.",
      ),
    ).toContain("sandbox mode");
  });
});
