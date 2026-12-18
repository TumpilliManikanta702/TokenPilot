import type { MetadataRoute } from "next";
import { getAppBaseUrl } from "@/lib/utils";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getAppBaseUrl();

  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/analyzer", "/pricing", "/docs", "/report/"],
      disallow: ["/api/", "/report/local"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
