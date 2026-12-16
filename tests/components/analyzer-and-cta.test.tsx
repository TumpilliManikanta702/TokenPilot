import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import AnalyzerPage from "@/app/analyzer/page";
import { LeadCaptureCard } from "@/components/report/lead-capture-card";
import { calculateOptimizationReport } from "@/lib/cost-engine";
import { ReportView } from "@/components/report/report-view";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

describe("Results Report & Conditional Business CTA Rendering", () => {
  it("17. renders high-savings Meterline CTA when savings exceed $1,000/month", () => {
    render(
      <LeadCaptureCard
        publicReportId="tp_demo_high"
        monthlySavingsUsd={1450}
        totalCurrentMonthlyUsd={2200}
      />,
    );

    expect(
      screen.getByText(/Capture \$1,450\.00\/mo with Meterline committed capacity/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: /Send report & explore Meterline capacity/i,
      }),
    ).toBeInTheDocument();
  });

  it("18. renders honest lean-stack message and price-alert CTA when savings are under $50/month", () => {
    render(
      <LeadCaptureCard
        publicReportId="tp_demo_low"
        monthlySavingsUsd={18.5}
        totalCurrentMonthlyUsd={42}
      />,
    );

    expect(
      screen.getByText(/Your current configuration appears relatively efficient/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: /Get notified when prices change for your stack/i,
      }),
    ).toBeInTheDocument();
  });

  it("19. public report view omits private PII and renders headline metrics + top-3 comparisons", () => {
    const report = calculateOptimizationReport([
      {
        id: "line-1",
        label: "Production RAG Pipeline",
        provider: "openai",
        modelId: "gpt-6.2-astra",
        monthlyRequests: 50_000,
        avgInputTokens: 3_000,
        avgOutputTokens: 400,
        taskType: "rag_qa",
        qualityRequirement: "good_enough",
        repeatedPrefixPct: 40,
        batchEligiblePct: 20,
        inferredFields: [],
      },
    ]);

    render(<ReportView publicId="tp_test_public" report={report} />);

    expect(screen.getByText("Production RAG Pipeline")).toBeInTheDocument();
    expect(
      screen.getByText(/Top 3 Quality-Eligible Models/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Public report excludes email & company PII/i),
    ).toBeInTheDocument();
  });

  it("24. preserves AI review confirmation gate after reload and stores zero PII in localStorage", () => {
    window.localStorage.clear();
    window.localStorage.setItem(
      "tokenpilot:analyzer:v1",
      JSON.stringify({
        mode: "ai",
        routingSplitPct: 30,
        includeCommittedCapacity: true,
        requiresReviewConfirmation: true,
        userConfirmedReview: false,
        lines: [
          {
            id: "ai-reload-1",
            label: "Nightly Ticket Classifier",
            provider: "openai",
            modelId: "gpt-6.2-astra",
            monthlyRequests: 200000,
            avgInputTokens: null,
            avgOutputTokens: 150,
            taskType: "classification_extraction",
            qualityRequirement: "cheapest_that_works",
            repeatedPrefixPct: 40,
            batchEligiblePct: 100,
            inferredFields: ["modelId"],
            missingFields: ["avgInputTokens"],
          },
        ],
      }),
    );

    render(<AnalyzerPage />);

    expect(
      screen.getByText(/Review AI-extracted fields before calculating/i),
    ).toBeInTheDocument();

    const calcButton = screen.getByRole("button", {
      name: /Calculate optimization report/i,
    });
    fireEvent.click(calcButton);

    expect(
      screen.getByText(/Please review all AI-extracted and amber-flagged fields/i),
    ).toBeInTheDocument();

    const stored = window.localStorage.getItem("tokenpilot:analyzer:v1") ?? "";
    expect(stored).not.toContain("email");
    expect(stored).not.toContain("companyName");
  });
});
