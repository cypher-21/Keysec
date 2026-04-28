import type { MetadataRoute } from "next";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "https://keysec.in";

  // Use a stable date — update this when content actually changes
  const lastModified = new Date('2026-04-28');

  // Import tools to generate routes
  const { allTools } = await import('@/core/registry');

  // Static routes
  const staticRoutes = [
    "",
    "/tools",
    "/recipes",
    "/privacy",
    "/terms",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : path === "/tools" ? 0.9 : 0.7,
  }));

  // Tool routes - using proper SEO-friendly paths
  const toolRoutes = allTools.map((tool) => ({
    url: `${baseUrl}/tools/${tool.id}`,
    lastModified,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  return [...staticRoutes, ...toolRoutes];
}
