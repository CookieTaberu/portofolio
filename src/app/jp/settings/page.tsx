import type { Metadata } from "next";
import { SettingsClient } from "@/components/jp/tools";

export const metadata: Metadata = {
  title: "Settings & Backup",
  description:
    "Configure furigana, romaji, font size, theme, daily review goal, dual-mode sync status, and portable JSON backups.",
};

export default function SettingsPage() {
  return <SettingsClient />;
}
