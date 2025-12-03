import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Leaf,
  Target,
  Database,
  CheckCircle,
  Search,
  ClipboardCheck,
  DollarSign,
  Calculator,
  PieChart,
  TrendingUp,
  BarChart3,
  Save,
  Users,
  Download,
} from "lucide-react";

export const features = [
  {
    id: "lca",
    title: "Comprehensive Life Cycle Assessment (LCA)",
    icon: <Leaf size={20} className="text-theme-primary dark:text-theme-primary-dark" />,
    description: "Complete environmental impact analysis across all life cycle stages",
    cards: [
      {
        id: "holistic-impact",
        icon: <Target size={18} className="text-theme-primary dark:text-theme-primary-dark" />,
        title: "Holistic Impact Categories",
        text: "Assess carbon footprint, water usage, land use, toxicity, and resource depletion with comprehensive coverage.",
      },
      {
        id: "flexible-data",
        icon: <Database size={18} className="text-theme-primary dark:text-theme-primary-dark" />,
        title: "Flexible Data Management",
        text: "Import from multiple sources or use our extensive database of verified environmental data.",
      },
      {
        id: "advanced-methodology",
        icon: <CheckCircle size={18} className="text-theme-primary dark:text-theme-primary-dark" />,
        title: "Advanced Methodology Selection",
        text: "Choose from industry-standard methodologies including ReCiPe, CML, and TRACI for precise analysis.",
      },
      {
        id: "hotspot-identification",
        icon: <Search size={18} className="text-theme-primary dark:text-theme-primary-dark" />,
        title: "Hotspot Identification",
        text: "Pinpoint critical areas for improvement with advanced visualization and analysis tools.",
      },
      {
        id: "compliance-certification",
        icon: <ClipboardCheck size={18} className="text-theme-primary dark:text-theme-primary-dark" />,
        title: "Compliance & Certification Support",
        text: "Meet ISO 14040/14044 standards and support various certification requirements.",
      },
    ],
  },
  {
    id: "cost",
    title: "Advanced Cost Analysis",
    icon: <DollarSign size={20} className="text-theme-primary dark:text-theme-primary-dark" />,
    description: "Comprehensive financial modeling and life cycle costing",
    cards: [
      {
        id: "lcc",
        icon: <Calculator size={18} className="text-theme-primary dark:text-theme-primary-dark" />,
        title: "Life Cycle Costing (LCC)",
        text: "Track costs from acquisition through disposal, including hidden environmental costs.",
      },
      {
        id: "cost-breakdown",
        icon: <PieChart size={18} className="text-theme-primary dark:text-theme-primary-dark" />,
        title: "Detailed Cost Breakdown",
        text: "Analyze material, energy, labor, transportation, and end-of-life costs with precision.",
      },
      {
        id: "financial-modeling",
        icon: <Database size={18} className="text-theme-primary dark:text-theme-primary-dark" />,
        title: "Project-Specific Financial Modeling",
        text: "Customize financial models to match your specific project requirements and constraints.",
      },
      {
        id: "financial-metrics",
        icon: <TrendingUp size={18} className="text-theme-primary dark:text-theme-primary-dark" />,
        title: "Financial Metrics",
        text: "Calculate NPV, IRR, payback period, and other key financial indicators automatically.",
      },
      {
        id: "integrated-data",
        icon: <ClipboardCheck size={18} className="text-theme-primary dark:text-theme-primary-dark" />,
        title: "Integrated Data",
        text: "Seamlessly combine environmental and financial data for comprehensive decision-making.",
      },
    ],
  },
  {
    id: "simulation",
    title: "Intuitive Simulation & Reporting",
    icon: <BarChart3 size={20} className="text-theme-primary dark:text-theme-primary-dark" />,
    description: "Advanced simulation capabilities with comprehensive reporting",
    cards: [
      {
        id: "new-saved-simulations",
        icon: <Save size={18} className="text-theme-primary dark:text-theme-primary-dark" />,
        title: "New & Saved Simulations",
        text: "Create, save, and manage multiple simulation scenarios for different projects and alternatives.",
      },
      {
        id: "comparative-analysis",
        icon: <BarChart3 size={18} className="text-theme-primary dark:text-theme-primary-dark" />,
        title: "Comparative Analysis",
        text: "Compare multiple scenarios side-by-side to identify the most sustainable and cost-effective options.",
      },
      {
        id: "user-friendly-interface",
        icon: <Users size={18} className="text-theme-primary dark:text-theme-primary-dark" />,
        title: "User-Friendly Interface",
        text: "Intuitive design makes complex analysis accessible to users at all technical levels.",
      },
      {
        id: "dynamic-dashboards",
        icon: <PieChart size={18} className="text-theme-primary dark:text-theme-primary-dark" />,
        title: "Dynamic Dashboards & Visualizations",
        text: "Interactive charts, graphs, and dashboards that update in real-time as you modify parameters.",
      },
      {
        id: "exportable-reports",
        icon: <Download size={18} className="text-theme-primary dark:text-theme-primary-dark" />,
        title: "Exportable Reports",
        text: "Generate professional reports in multiple formats for stakeholders and compliance requirements.",
      },
    ],
  },
];

export default function FeaturesSection() {
  const [activeTab, setActiveTab] = useState<string>("lca");
  const active = features.find((f) => f.id === activeTab) ?? features[0];

  return (
    <section
      id="features"
      className="bg-white/20 backdrop-blur-md mx-auto max-w-5xl rounded-xl text-[#02353C] dark:text-theme-text-light transition-colors duration-500 pt-6 pb-6"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-8">
        {/* Mission Statement */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-8 max-w-3xl mx-auto text-center"
        >
          <h3
            className="text-2xl sm:text-3xl font-bold mb-2 text-[#02353C] dark:text-white drop-shadow-lg"
            style={{ fontFamily: "Florencesans, sans-serif" }}
          >
            Our Mission
          </h3>
          <p
            className="text-lg sm:text-xl text-[#222] dark:text-gray-100 drop-shadow-md"
            style={{ fontFamily: "Proxima Nova, sans-serif" }}
          >
            We empower organizations to make informed, sustainable decisions by
            providing comprehensive Life Cycle Assessment and Cost Analysis
            tools. Our platform transforms complex environmental and financial
            data into actionable insights, driving the transition to a more
            sustainable future.
          </p>
        </motion.div>

        {/* Section heading */}
        <h2
          className="text-center text-2xl sm:text-3xl font-bold py-8 text-[#02353C] dark:text-white drop-shadow-lg"
          style={{ fontFamily: "Florencesans, sans-serif" }}
        >
          Powerful Features & Capabilities
        </h2>
        <p
          className="text-center mt-2 mb-8 text-[#222] dark:text-gray-100 drop-shadow-md text-base sm:text-lg"
          style={{ fontFamily: "Proxima Nova, sans-serif" }}
        >
          Comprehensive tools for environmental impact assessment, cost
          analysis, and strategic decision-making
        </p>

        {/* Tabs */}
        <div className="flex justify-center flex-wrap gap-2 sm:gap-3 mb-10">
          {features.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <motion.button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.98 }}
                className={`flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 rounded-md border transition-all duration-200 text-xs sm:text-sm font-medium ${
                  isActive
                    ? "bg-[#059669] dark:bg-[#065f46] text-white border-theme-primary shadow-md"
                    : "bg-white dark:bg-[#161B22] text-[#02353C] dark:text-gray-300 border-gray-300 dark:border-gray-700 hover:bg-[#014D4A]/10 dark:hover:bg-gray-800 hover:border-[#014D4A] dark:hover:border-gray-600"
                }`}
                aria-pressed={isActive}
              >
                <motion.span
                  initial={{ scale: 1 }}
                  whileHover={{ scale: 1.15 }}
                  transition={{ type: "spring", stiffness: 300 }}
                  className={
                    isActive
                      ? "text-[#fff] dark:text-theme-primary-dark"
                      : "text-theme-primary dark:text-theme-primary-dark"
                  }
                >
                  {tab.icon}
                </motion.span>
                <span style={{ fontFamily: "Proxima Nova, sans-serif" }}>
                  {tab.title}
                </span>
              </motion.button>
            );
          })}
        </div>

        {/* Content */}
        <div className="mx-auto max-w-5xl rounded-xl bg-transparent dark:bg-transparent transition-colors">
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28 }}
              className="p-4 sm:p-10"
            >
              <div className="flex flex-col items-center text-center mb-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-theme-primary/10 dark:bg-theme-primary/20 text-theme-primary dark:text-theme-primary-dark mb-3">
                  {active.icon}
                </div>
                <h3
                  className="text-lg sm:text-xl font-semibold mb-1 text-[#02353C] dark:text-white drop-shadow-lg"
                  style={{ fontFamily: "Florencesans, sans-serif" }}
                >
                  {active.title}
                </h3>
                <p
                  className="text-[#222] dark:text-gray-100 drop-shadow-md text-sm sm:text-base"
                  style={{ fontFamily: "Proxima Nova, sans-serif" }}
                >
                  {active.description}
                </p>
              </div>

              <div className="px-1 sm:px-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  {active.cards.map((c) => (
                    <div
                      key={c.id}
                      className="flex gap-2 sm:gap-3 items-start p-3 sm:p-4 rounded-md 
                                 border bg-gray-50 dark:bg-[#1E242A] 
                                 border-gray-200 dark:border-gray-700 
                                 hover:bg-theme-primary/10 dark:hover:bg-theme-primary/20 
                                 transition-colors"
                    >
                      <div className="mt-1 text-theme-primary dark:text-theme-primary-dark">
                        {c.icon}
                      </div>
                      <div>
                        <h4
                          className="font-medium mb-1 text-[#02353C] dark:text-white drop-shadow text-xs sm:text-base"
                          style={{ fontFamily: "Florencesans, sans-serif" }}
                        >
                          {c.title}
                        </h4>
                        <p
                          className="text-xs sm:text-sm text-[#222] dark:text-gray-100 drop-shadow"
                          style={{ fontFamily: "Proxima Nova, sans-serif" }}
                        >
                          {c.text}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
