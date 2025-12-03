import { type FC } from "react";
import Hero from "../components/sections/Hero";
import Features from "../components/sections/Features";
import WhyChooseUs from "../components/sections/WhyChooseUs";
import ContactUsFloating from "../components/sections/ContactUs";

const LandingPage: FC = () => {
  return (
    <div className="bg-white dark:bg-theme-dark text-theme-text-dark dark:text-theme-text-light min-h-screen relative overflow-hidden">
      {/* Video Background */}
      <video
        autoPlay
        loop
        muted
        playsInline
        className="fixed inset-0 w-full h-full object-cover z-0"
        src="/nature4edit - Copy.mp4"
      />
      <div className="relative z-10">
        {/* Hero */}
        <section className="">
          <Hero />
        </section>

        {/* Features */}
        <section className="">
          <Features />
        </section>

        {/* Why Choose Us */}
        <section className="py-16">
          <WhyChooseUs />
        </section>
        <ContactUsFloating />
      </div>
    </div>
  );
};

export default LandingPage;
