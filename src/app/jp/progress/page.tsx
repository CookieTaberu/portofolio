import type { Metadata } from "next";
import { ProgressClient } from "@/components/jp/tools";

export const metadata: Metadata = {
  title: "Global Progress",
  description:
    "Canonical deduplicated Japanese learning analytics across Foundations and JLPT N5–N1.",
};

export default function ProgressPage() {
  return <ProgressClient />;
}
