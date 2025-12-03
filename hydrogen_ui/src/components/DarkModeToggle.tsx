import { useContext } from "react";
import { Moon, Sun } from "lucide-react";
import { DarkModeContext } from "../App";

function DarkModeToggle() {
  const context = useContext(DarkModeContext);
  if (!context) return null;
  const isDark = context.darkMode;
  return (
    <button
      onClick={context.toggleDarkMode}
      aria-label="Toggle dark mode"
      className="relative w-14 h-8 flex items-center rounded-full overflow-hidden focus:outline-none"
      style={{
        border: 'none',
        padding: 0,
        background: isDark
          ? 'linear-gradient(135deg, #0b1220 0%, #111827 100%)'
          : 'linear-gradient(135deg, #e5e7eb 0%, #f3f4f6 100%)',
        boxShadow: isDark
          ? 'inset 0 0 0 1px rgba(255,255,255,0.06), 0 1px 8px rgba(0,0,0,0.35)'
          : 'inset 0 0 0 1px rgba(0,0,0,0.06), 0 1px 8px rgba(0,0,0,0.12)',
        transition: 'background 0.55s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.55s cubic-bezier(0.22, 1, 0.36, 1)'
      }}
    >
      {/* Knob */}
      <span
        className="absolute left-1 top-1 w-6 h-6 flex items-center justify-center rounded-full shadow"
        style={{
          background: isDark ? '#1e293b' : '#ffffff',
          transform: isDark ? 'translateX(24px)' : 'translateX(0)',
          transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.55s cubic-bezier(0.22, 1, 0.36, 1), color 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
          color: isDark ? '#fde68a' : '#0ea5e9',
          boxShadow: isDark
            ? '0 2px 6px rgba(0,0,0,0.35), inset 0 -1px 0 rgba(255,255,255,0.04)'
            : '0 2px 6px rgba(0,0,0,0.15), inset 0 -1px 0 rgba(0,0,0,0.04)'
        }}
      >
        {/* Cross-fade icons for smoother transition */}
        <Sun size={18} className={"absolute transition-opacity duration-500 " + (isDark ? 'opacity-100' : 'opacity-0')} />
        <Moon size={18} className={"absolute transition-opacity duration-500 " + (isDark ? 'opacity-0' : 'opacity-100')} />
      </span>

      {/* Subtle track glow that shifts tint */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: isDark
            ? 'radial-gradient(120px 40px at 70% 50%, rgba(234, 179, 8, 0.12), transparent 60%)'
            : 'radial-gradient(120px 40px at 30% 50%, rgba(14, 165, 233, 0.14), transparent 60%)',
          transition: 'background 0.6s cubic-bezier(0.22, 1, 0.36, 1)'
        }}
      />
    </button>
  );
}

export default DarkModeToggle;