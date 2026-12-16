import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { getAppBaseUrl } from "@/lib/utils";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

const appUrl = getAppBaseUrl();

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "TokenPilot — Stop Overpaying for AI. Optimize Every Token.",
    template: "%s | TokenPilot",
  },
  description:
    "Analyze your LLM workload, discover defensible model downgrades, prompt caching, batch pricing, and routing savings with deterministic calculations and verified provider rate cards.",
  openGraph: {
    type: "website",
    siteName: "TokenPilot",
    title: "TokenPilot — LLM Cost Intelligence & Optimization Platform",
    description:
      "Enter your AI workload and get a deterministic cost optimization breakdown before any login or email prompt.",
  },
  twitter: {
    card: "summary_large_image",
    title: "TokenPilot — Stop Overpaying for AI. Optimize Every Token.",
    description:
      "Deterministic LLM cost intelligence across OpenAI, Anthropic, Gemini, Mistral, DeepSeek, and Groq.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-[#060913] font-sans text-slate-100 antialiased">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
