import { MotionConfig, motion, useScroll, useSpring } from 'framer-motion';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { Hero } from './components/sections/Hero';
import { VerificationPipeline } from './components/sections/VerificationPipeline';
import { VerificationDemo } from './components/sections/VerificationDemo';
import { Features } from './components/sections/Features';
import { HowItWorks } from './components/sections/HowItWorks';
import { ResultsDashboard } from './components/sections/ResultsDashboard';
import { Pricing } from './components/sections/Pricing';
import { WhyChoose } from './components/sections/WhyChoose';
import { Developers } from './components/sections/Developers';
import { UseCases } from './components/sections/UseCases';
import { Testimonials } from './components/sections/Testimonials';
import { Faq } from './components/sections/Faq';
import { FinalCta } from './components/sections/FinalCta';
import { ClickSpark } from './components/fx/ClickSpark';
import { useTheme } from './hooks/useTheme';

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
        <ClickSpark />
        <Navbar dark={dark} onToggleTheme={toggle} />
        <main>
          <Hero />
          <VerificationPipeline />
          <VerificationDemo />
          <Features />
          <HowItWorks />
          <ResultsDashboard />
          <Pricing />
          <WhyChoose />
          <Developers />
          <UseCases />
          <Testimonials />
          <Faq />
          <FinalCta />
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
}

export default App;
