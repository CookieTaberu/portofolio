import type { Metadata } from "next";
import { DashboardClient } from "@/components/jp/dashboard/DashboardClient";

export const metadata: Metadata = {
  title: "Dashboard",
  description:
    "Track active course progress, due FSRS reviews, adaptive recommendations, 4-pillar mastery, and recent mistakes.",
};

export default function JpDashboardPage() {
  return <DashboardClient />;
}
