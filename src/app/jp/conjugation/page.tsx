import type { Metadata } from "next";
import { ConjugationClient } from "@/components/jp/tools";

export const metadata: Metadata = {
  title: "Conjugation Explorer & Trainer",
  description:
    "Explore all 16 Japanese verb and adjective forms with rule chains and practice strict conjugation drills.",
};

export default function ConjugationPage() {
  return <ConjugationClient />;
}
