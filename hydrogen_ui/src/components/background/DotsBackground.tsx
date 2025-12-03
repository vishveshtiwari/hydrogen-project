import React, { useEffect, useState } from "react";

// Animated gradient background (CSS-only, performant)
const DotsBackground: React.FC = () => {
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    const updateMode = () => {
      setIsDark(document.documentElement.classList.contains("dark"));
    };
    updateMode();
    const observer = new MutationObserver(updateMode);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  // Inject animated gradient CSS once
  useEffect(() => {
    const styleId = 'animated-gradient-bg-styles';
    if (document.getElementById(styleId)) return;
    const style = document.createElement('style');
    style.id = styleId;
    style.innerHTML = `
      .animated-gradient-bg {
        animation: gradientShift 14s ease-in-out infinite alternate;
        background-size: 300% 300%;
        will-change: background-position, opacity;
        transform: translateZ(0);
        opacity: 0.95;
      }

      @keyframes gradientShift {
        0% { background-position: 0% 50%; }
        25% { background-position: 50% 0%; }
        50% { background-position: 100% 50%; }
        75% { background-position: 50% 100%; }
        100% { background-position: 0% 50%; }
      }

      /* Light and dark gradient presets (richer color stops) */
      .gradient-light {
        background-image: linear-gradient(120deg, rgba(0, 255, 153, 0.34) 0%, rgba(15, 215, 65, 0.59) 30%, rgba(94, 215, 73, 0.41) 60%, rgba(121, 199, 85, 0.37) 100%);
      }

      .gradient-dark {
        background-image: linear-gradient(120deg, rgba(12,44,67,0.5) 0%, rgba(47, 139, 34, 0.52) 40%, rgba(34, 82, 15, 0.42) 70%, rgba(6,18,44,0.38) 100%);
      }
    `;
    document.head.appendChild(style);
    return () => {
      try {
        style.remove();
      } catch (error) {
        console.warn("Failed to remove style element:", error);
      }
    };
  }, []);

  const className = `animated-gradient-bg ${isDark ? 'gradient-dark' : 'gradient-light'}`;

  return (
    <div
      className={className}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        zIndex: -1,
        transition: "background-image 0.3s"
      }}
    />
  );
};

export default DotsBackground;
