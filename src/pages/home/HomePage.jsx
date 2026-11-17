
import { useEffect } from "react";
import { useSearchParams } from "react-router-dom"; //allows us to read the query params from the URL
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

// Home page content
import { benefits, steps, faqs } from "./homeContent.js";

export default function HomePage() {
  const { state } = useNaqlah();
  const [search] = useSearchParams();
  const section = search.get("section");

  useEffect(() => {
    if (!section) return;

    const frame = requestAnimationFrame(() =>
      document
        .getElementById(section)
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        }),
    );

    return () => cancelAnimationFrame(frame);
  }, [section]);

  return (
    <div className="landing-page">
      {state.logged && (
        <HomeReturnBanner
          name={state.name}
          avatar={state.avatar}
        />
      )}

      <HeroSection logged={state.logged} />

      <LandingStrip />

      <AboutSection />

      <BenefitsSection benefits={benefits} />

      <CareerPathsSection logged={state.logged} />

      <HowItWorksSection steps={steps} />

      <FaqSection faqs={faqs} />

      <FinalCtaSection logged={state.logged} />
    </div>
  );
}
