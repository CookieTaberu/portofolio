import type { Metadata } from "next";
import { SourcesClient } from "@/components/jp/tools";

export const metadata: Metadata = {
  title: "Sources & Licenses",
  description:
    "Dataset versions, SHA-256 manifest, live SQLite table counts, import issues, licenses, and reproducible ingestion instructions.",
};

export default function SourcesPage() {
  return <SourcesClient />;
}
