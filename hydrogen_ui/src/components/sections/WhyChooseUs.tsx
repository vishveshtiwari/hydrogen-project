import LogoCarbonUturnImg from "../LogoCarbonUturnImg";
import { motion } from "framer-motion";

const cards = [
  {
    title: "Unmatched Accuracy",
    text: "Industry-leading precision with 95%+ accuracy rates.",
    list: ["ISO 14040/14044 Compliant", "Peer-Reviewed Methods"],
    icon: "📏",
  },
  {
    title: "Actionable Insights",
    text: "Transform data into clear, strategic recommendations.",
    list: ["Smart Recommendations", "Hotspot Analysis"],
    icon: "💡",
  },
  {
    title: "Efficiency",
    text: "Automated workflows reduce analysis time by 70%.",
    list: ["Automated Calculations", "Batch Processing"],
    icon: "⚡",
  },
  {
    title: "Competitive Advantage",
    text: "Stay ahead with cutting-edge sustainability analytics.",
    list: ["Compliance", "Risk Mitigation"],
    icon: "🚀",
  },
];

export default function WhyChooseUs() {
  return (
    <section
      id="why-choose-us"
      className="relative py-24 bg-white/20 dark:bg-white/20 backdrop-blur-sm mx-auto max-w-5xl rounded-xl"
    >

      <div className="relative z-10 max-w-6xl mx-auto  text-center px-6">
        <motion.h2
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          viewport={{ once: true }}
          className="text-5xl font-semibold mb-6 text-gray-800 dark:text-white drop-shadow-lg font-sans"
        >
          Why Choose <LogoCarbonUturnImg style={{ verticalAlign: "middle", height: "3rem" }} /> ?
        </motion.h2>

        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.4 }}
          viewport={{ once: true }}
          className="max-w-2xl mx-auto mb-12 text-lg text-[#222] dark:text-[#E0ECEC] drop-shadow-md"
        >
          Trusted by industry leaders to drive sustainable innovation.
        </motion.p>

        {/* Cards */}
        <div className="flex flex-wrap justify-center gap-8">
          {cards.map((card, i) => (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.2 }}
              whileHover={{ scale: 1.05, rotateY: 5, rotateX: -5 }}
              className="w-72 p-6 rounded-2xl bg-white/10 dark:bg-white/10 backdrop-blur-md border-gray-200 dark:border-white/20 shadow-lg hover:shadow-[0_0_30px_rgba(46,175,125,0.5)] transition-transform"
            >
              <div className="text-4xl mb-4">{card.icon}</div>
              <h3 className="text-xl font-semibold mb-2 text-gray-800 dark:text-white drop-shadow">{card.title}</h3>
              <p className="text-sm text-[#222] dark:text-gray-100 drop-shadow mb-3">{card.text}</p>
              <ul className="text-sm text-[#222] dark:text-gray-100 drop-shadow list-disc list-inside">
                {card.list.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
                            