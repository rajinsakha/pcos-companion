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
  "/profile",
  "/profile/records",
  "/profile/settings",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((route) => ({
    url: `${BRAND.url}${route}`,
    changeFrequency: "monthly",
    priority: route === "" ? 1 : 0.7,
  }));
}
