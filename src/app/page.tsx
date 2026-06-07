import Navbar from "@/components/layout/Navbar";
import HeroSection from "@/components/landing/HeroSection";
import { Analytics } from "@vercel/analytics/next";

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        <HeroSection />
      </main>
      <Analytics />
    </>
  );
}
