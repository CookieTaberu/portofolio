import type { Metadata } from "next";
import { JpPlatformProvider } from "@/context/JpPlatformContext";
import { JpAppShell } from "@/components/jp/shell";

export const metadata: Metadata = {
  title: {
    default: "道標 Michishirube — Text-Focused Japanese Learning (Foundations to N1)",
    template: "%s | 道標 Michishirube",
  },
  description:
    "Text-focused Japanese learning and partial JLPT preparation platform guiding learners from Foundations (Hiragana, Katakana, Radicals) through N5, N4, N3, N2, and N1 with OpenJLPT, JMdict, KANJIDIC2, and KanjiVG.",
};

export default function JpStudyLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <JpPlatformProvider>
      <JpAppShell>{children}</JpAppShell>
    </JpPlatformProvider>
  );
}
