import type { ReactNode } from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import FooterReveal from "@/components/layout/FooterReveal";
import Preloader from "@/components/layout/Preloader";
import WhatsAppFab from "@/components/layout/WhatsAppFab";

/** Header, footer and extras around every public page. The login area has its own, plainer layout. */
export default function SiteShell({ children }: { children: ReactNode }) {
  return (
    <>
      <Preloader />
      <Navbar />
      {/* The page is a white sheet (z-10) lying over the footer; see FooterReveal */}
      <main className="relative z-10 flex-1 bg-white shadow-[0_30px_60px_-20px_rgba(0,0,0,0.45)] lg:rounded-b-[2rem]">
        {children}
      </main>
      <FooterReveal>
        <Footer />
      </FooterReveal>
      <WhatsAppFab />
    </>
  );
}
