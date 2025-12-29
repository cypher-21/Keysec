import type { MetadataRoute } from "next";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "https://keyora.vercel.app";



  const now = new Date();

  // Import tools to generate routes
  const { allTools } = await import('@/core/registry');

  // Static routes
  const staticRoutes = [
    "",
    "/recipes",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.7,
  }));

  // Tool routes (using query params, but listed in sitemap)
  // Note: Google treats query params as the same page unless we treat them as distinct.
  // Ideally, these would be distinct paths /tool/[id].
  // However, listing them helps discovery.
  const toolRoutes = allTools.map((tool) => ({
    url: `${baseUrl}/?toolId=${tool.id}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  return [...staticRoutes, ...toolRoutes];
}
