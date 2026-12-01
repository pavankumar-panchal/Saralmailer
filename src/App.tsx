import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { Hero } from './components/sections/Hero';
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
import { useTheme } from './hooks/useTheme';

function App() {
  const { dark, toggle } = useTheme();

  return (
    <div className="min-h-screen bg-white dark:bg-ink-950">
      <Navbar dark={dark} onToggleTheme={toggle} />
      <main>
        <Hero />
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
  );
}

export default App;
