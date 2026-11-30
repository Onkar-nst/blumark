import Hero from "@/components/home/Hero";
import WhatWeDo from "@/components/home/WhatWeDo";
import CategoryShowcase from "@/components/home/CategoryShowcase";
import Network from "@/components/home/Network";
import Faq from "@/components/home/Faq";
import CtaBand from "@/components/ui/CtaBand";

// A first-time visitor should get it in one scroll:
// what we are → what we do → what we sell (categories only; products live on /services)
// → where we serve → other brands we look after → common questions → get in touch.
export default function HomePage() {
  return (
    <>
      <Hero />
      <WhatWeDo />
      <CategoryShowcase />
      <Network />
      <Faq />
      <CtaBand />
    </>
  );
}
