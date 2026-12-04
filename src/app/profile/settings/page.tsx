import type { Metadata } from "next";
import { SettingsView } from "@/features/settings/settings-view";

export const metadata: Metadata = {
  title: "Settings",
  description: "Customize tracking modules, theme, local JSON backups, and data controls.",
  alternates: { canonical: "/profile/settings" },
};

export default function SettingsPage() {
  return <SettingsView />;
}
