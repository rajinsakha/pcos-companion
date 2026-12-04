import type { Metadata } from "next";
import { ProfileHubView } from "@/features/settings/profile-hub-view";

export const metadata: Metadata = {
  title: "Profile",
  description: "Access your health records, doctor visit reports, and privacy settings.",
  alternates: { canonical: "/profile" },
};

export default function ProfilePage() {
  return <ProfileHubView />;
}
