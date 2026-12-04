import type { MetadataRoute } from "next";
import { BRAND } from "@/config/brand";

const ROUTES = [
  "",
  "/cycle",
  "/log",
  "/log/symptoms",
  "/log/nutrition",
  "/log/activity",
  "/log/sleep",
  "/insights",
  "/insights/report",
  "/learn",
  "/profile",
  "/profile/records",
  "/profile/settings",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return ROUTES.map((route) => ({
    url: `${BRAND.url}${route}`,
    lastModified,
    changeFrequency: "monthly",
    priority: route === "" ? 1 : 0.7,
  }));
}
