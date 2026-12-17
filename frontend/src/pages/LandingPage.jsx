import { useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Navbar from '../components/landing/Navbar';
import Hero from '../components/landing/Hero';
import LogoMarquee from '../components/landing/LogoMarquee';
import BentoGrid from '../components/landing/BentoGrid';
import PinnedStory from '../components/landing/PinnedStory';
import Footer from '../components/landing/Footer';

gsap.registerPlugin(ScrollTrigger);

export default function LandingPage() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return (
    <div className="relative min-h-screen bg-[#0A0A0C] text-[#F4F4F5] antialiased selection:bg-[#0AE448] selection:text-[#0A0A0C]">
      {/* Tactile Grain Overlay */}
      <div className="obsidian-noise fixed inset-0 z-50" aria-hidden="true" />

      <Navbar />
      <main>
        <Hero />
        <LogoMarquee />
        <BentoGrid />
        <PinnedStory />
      </main>
      <Footer />
    </div>
  );
}
