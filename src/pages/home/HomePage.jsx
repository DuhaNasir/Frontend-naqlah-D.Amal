import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useNaqlah } from "../../shared/context/NaqlahContext.jsx";

import HomeReturnBanner from "./components/HomeReturnBanner.jsx";
import HeroSection from "./components/HeroSection.jsx";
import LandingStrip from "./components/LandingStrip.jsx";
import AboutSection from "./components/AboutSection.jsx";
import BenefitsSection from "./components/BenefitsSection.jsx";
import CareerPathsSection from "./components/CareerPathsSection.jsx";
import HowItWorksSection from "./components/HowItWorksSection.jsx";
import FaqSection from "./components/FaqSection.jsx";
import FinalCtaSection from "./components/FinalCtaSection.jsx";
import "./home-mobile.css";

// Home page content
import { benefits, steps, faqs } from "./homeContent.js";

export default function HomePage() {
  const { state: { logged } } = useNaqlah();
  const { key, search } = useLocation();
  const section = new URLSearchParams(search).get("section");

  useEffect(() => {
    if (!section) {
      window.scrollTo({ top: 0 });
      return;
    }

    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(section);
      if (!target?.matches(".landing-page section")) return;

      const heading = target.querySelector("h1, h2");
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
      target.scrollIntoView({ block: "start" });
    });

    return () => cancelAnimationFrame(frame);
  }, [key, section]);

  return (
    <div className="landing-page">
      {logged && <HomeReturnBanner />}

      <HeroSection logged={logged} />

      <LandingStrip />

      <AboutSection />

      <BenefitsSection benefits={benefits} />

      <CareerPathsSection logged={logged} />

      <HowItWorksSection steps={steps} />

      <FaqSection faqs={faqs} />

      <FinalCtaSection logged={logged} />
    </div>
  );
}
