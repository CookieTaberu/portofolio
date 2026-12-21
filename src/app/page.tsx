import { Header } from "@/components/sections/Header";
import { PortalLanding } from "@/components/sections/PortalLanding";

export default function PortalPage() {
  return (
    <div
      id="top"
      className="min-h-screen w-full overflow-x-clip bg-paper text-ink"
    >
      <Header />
      <main>
        <PortalLanding />
      </main>
    </div>
  );
}
