import type { Metadata } from "next";
import { StudySettingsProvider } from "@/context/StudySettingsContext";
import { SiteHeader } from "@/components/jp/layout/SiteHeader";

export const metadata: Metadata = {
  title: {
    default: "Maigo JLPT — Written N5 & N4 Study Log",
    template: "%s | Maigo JLPT",
  },
  description:
    "Focused, written-only JLPT N5 and N4 trainer with separated level routes, Kanji traps, Vocab pairs, Grammar contrasts, Reading passages, Star-Order drills, and toggleable Furigana.",
};

export default function JpStudyLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="jp-study-scope min-h-screen w-full overflow-x-clip bg-paper text-ink">
      <StudySettingsProvider>
        <SiteHeader />
        {children}
      </StudySettingsProvider>
    </div>
  );
}
