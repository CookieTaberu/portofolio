import { ExperienceSection } from "@/components/sections/ExperienceSection";
import { FieldNotesSection } from "@/components/sections/FieldNotesSection";
import { FooterContact } from "@/components/sections/FooterContact";
import { Header } from "@/components/sections/Header";
import { Hero } from "@/components/sections/Hero";
import { ProjectsSection } from "@/components/sections/ProjectsSection";

export default function HomePage() {
  return (
    <div
      id="top"
      className="min-h-screen w-full overflow-x-clip bg-paper text-ink"
    >
      <Header />
      <main>
        <Hero />
        <ProjectsSection />
        <ExperienceSection />
        <FieldNotesSection />
      </main>
      <FooterContact />
    </div>
  );
}
