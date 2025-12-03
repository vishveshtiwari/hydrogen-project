import { type FC } from 'react';
import { motion } from 'framer-motion';

// Note: Add these fonts via Google Fonts or local files in your index.html or CSS:
// <link href="https://fonts.googleapis.com/css2?family=Florencesans:wght@400;700&family=Proxima+Nova:wght@400;700&display=swap" rel="stylesheet">
// Or import in index.css: @import url('https://fonts.googleapis.com/css2?family=Florencesans:wght@400;700&family=Proxima+Nova:wght@400;700&display=swap');

const Hero: FC = () => {
  return (
  <section className="w-full overflow-hidden relative pt-32 pb-32 text-[#02353C] dark:text-theme-text-light">
      <div className="relative w-full px-6 text-center mx-auto max-w-5xl rounded-xl bg-white/40 dark:bg-white/10 backdrop-blur-sm border-transparent-200 dark:border-transparent shadow-lg hover:shadow-[0_0_30px_rgba(46,175,125,0.5)] transition-transform pt-10 pb-10">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-4xl font-bold md:text-5xl text-[#02353C] dark:text-white drop-shadow-lg"
          style={{ fontFamily: 'Florencesans, sans-serif' }}
        >
          Hydrogen LCA: Driving Sustainable Decisions
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mx-auto mt-4 max-w-2xl text-lg text-[#222] dark:text-gray-100 drop-shadow-md"
          style={{ fontFamily: 'Proxima Nova, sans-serif' }}
        >
          Automate LCA and Cost Analysis, optimize your processes, and meet Indian standards with precision and ease.
          Transform complex environmental and financial data into actionable insights with our comprehensive Life Cycle Assessment and Cost Analysis platform.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="mt-8 flex justify-center gap-4"
        >
          <a
            href="signup"
            className="inline-block transform rounded-full bg-[#2EAF7D] px-8 py-3 font-semibold text-white transition-transform duration-300 hover:scale-105 hover:bg-[#25A06A] dark:bg-theme-primary dark:text-theme-text-light dark:hover:bg-theme-primary-hover"
            style={{ fontFamily: 'Florencesans, sans-serif', fontWeight: 700 }}
          >
            Get Started 
          </a>
          <button
            type="button"
            className="inline-block transform rounded-full bg-white dark:bg-theme-dark px-8 py-3 font-semibold text-[#2EAF7D] dark:text-theme-text-light border border-[#2EAF7D] dark:border-theme-primary transition-transform duration-300 hover:scale-105 hover:bg-[#F0F0F0] dark:hover:bg-theme-dark"
            style={{ fontFamily: 'Florencesans, sans-serif', fontWeight: 700 }}
          >
            Learn More
          </button>
        </motion.div>
        
      </div>
    </section>
  );
};

export default Hero;