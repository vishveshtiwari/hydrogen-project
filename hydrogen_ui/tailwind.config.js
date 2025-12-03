/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class", // Enable manual dark mode toggle
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}", // adjust if you're using Next.js: "./app/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        "theme-dark": "#0D1117", // Background dark
        "theme-primary": "#2EAF7D", // Accent color
        "theme-primary-dark": "#44C08D", // Accent variant for dark mode
        "theme-text-light": "#E6EDF3", // Light text
      },
    },
  },
  plugins: [],
};
