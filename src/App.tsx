import { MotionConfig, motion, useScroll, useSpring } from 'framer-motion';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { Hero } from './components/sections/Hero';
import { LiveDemo } from './components/sections/LiveDemo';
import { Features } from './components/sections/Features';
import { HowItWorks } from './components/sections/HowItWorks';
import { ResultsDashboard } from './components/sections/ResultsDashboard';
import { Pricing } from './components/sections/Pricing';
import { WhyChoose } from './components/sections/WhyChoose';
import { Developers } from './components/sections/Developers';
import { UseCases } from './components/sections/UseCases';
import { ResultGuide } from './components/sections/ResultGuide';
import { AccessTiers } from './components/sections/AccessTiers';
import { AccessDialog } from './components/ui/AccessDialog';
import { Faq } from './components/sections/Faq';
import { FinalCta } from './components/sections/FinalCta';
import { ClickSpark } from './components/fx/ClickSpark';
import { useTheme } from './hooks/useTheme';
import { SectionBoundary } from './components/ui/SectionBoundary';

function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });
  return (
    <motion.div
      aria-hidden
      style={{ scaleX }}
      className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-gradient-to-r from-brand-500 via-accent-500 to-cyan-400"
    />
  );
}

function App() {
  const { dark, toggle } = useTheme();

  return (
    // reducedMotion="user": every framer-motion animation honours the OS setting
    <MotionConfig reducedMotion="user">
      <div className="grain min-h-screen bg-white dark:bg-ink-950">
        <ScrollProgress />
        <SectionBoundary name="ClickSpark">
          <ClickSpark />
        </SectionBoundary>
        <Navbar dark={dark} onToggleTheme={toggle} />
        <main>
          <SectionBoundary name="Hero">
            <Hero />
          </SectionBoundary>
          <SectionBoundary name="LiveDemo">
            <LiveDemo />
          </SectionBoundary>
          <SectionBoundary name="ResultGuide">
            <ResultGuide />
          </SectionBoundary>
          <SectionBoundary name="Features">
            <Features />
          </SectionBoundary>
          <SectionBoundary name="HowItWorks">
            <HowItWorks />
          </SectionBoundary>
          <div className="hidden md:block">
            <SectionBoundary name="ResultsDashboard">
              <ResultsDashboard />
            </SectionBoundary>
          </div>
          <div className="hidden md:block">
            <SectionBoundary name="AccessTiers">
              <AccessTiers />
            </SectionBoundary>
          </div>
          <SectionBoundary name="Pricing">
            <Pricing />
          </SectionBoundary>
          <SectionBoundary name="Developers">
            <Developers />
          </SectionBoundary>
          <div className="hidden md:block">
            <SectionBoundary name="WhyChoose">
              <WhyChoose />
            </SectionBoundary>
          </div>
          <SectionBoundary name="UseCases">
            <UseCases />
          </SectionBoundary>
          <SectionBoundary name="Faq">
            <Faq />
          </SectionBoundary>
          <SectionBoundary name="FinalCta">
            <FinalCta />
          </SectionBoundary>
        </main>
        <Footer />
        <SectionBoundary name="AccessDialog">
          <AccessDialog />
        </SectionBoundary>
      </div>
    </MotionConfig>
  );
}

export default App;
