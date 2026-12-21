import type { Metadata } from "next";
import { LandingClient } from "@/components/jp/dashboard/LandingClient";

export const metadata: Metadata = {
  title: "道標 Michishirube — Text-Focused Japanese Learning (Foundations → N1)",
  description:
    "Calm, editorial Japanese learning and partial JLPT preparation platform covering Foundations, N5, N4, N3, N2, and N1 with OpenJLPT, JMdict, KANJIDIC2, and KanjiVG.",
};

export default function JpLandingPage() {
  return <LandingClient />;
}
