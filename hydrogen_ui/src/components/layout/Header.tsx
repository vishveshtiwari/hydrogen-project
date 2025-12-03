import { useState, type FC } from "react";
import { useEffect } from "react";
import DarkModeToggle from "../DarkModeToggle";
import { NavLink, Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import Logo from "../../assets/images/Logo_down_light.svg";

const navLinks = [
  { name: "Features", targetId: "features", type: "scroll" as const },
  { name: "Why Choose Us", targetId: "why-choose-us", type: "scroll" as const },
  { name: "Pricing", href: "/pricing", type: "route" as const },
];

const Header: FC = () => {
  const location = useLocation();
  // Track current section in view
  const [currentSection, setCurrentSection] = useState<string>("");

  // Section IDs to track
  const sectionIds = navLinks.filter(l => l.type === "scroll").map(l => l.targetId);

  // Listen for scroll and update currentSection
  useEffect(() => {
    const handleScroll = () => {
      let found = "";
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 80 && rect.bottom > 80) {
            found = id;
            break;
          }
        }
      }
      setCurrentSection(found);
    };
    window.addEventListener("scroll", handleScroll);
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, [location.pathname]);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleScrollLink = (id: string) => {
    if (location.pathname === "/") {
      scrollToSection(id);
    } else {
      globalThis.location.href = "/";
      setTimeout(() => {
        scrollToSection(id);
      }, 300);
    }
    closeMobileMenu();
  };

  const navLinkClasses = ({ isActive }: { isActive: boolean }) =>
    `relative font-medium px-2 transition-colors text-theme-text-dark dark:text-theme-text-light
      after:absolute after:left-0 after:-bottom-1 after:h-0.5 after:bg-purple-400 after:transition-all
      ${isActive ? "after:w-full" : "after:w-0"}`;

  const mobileNavLinkClasses = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-4 py-2 text-lg font-medium ${
      isActive ? "bg-theme-light text-theme-primary" : "text-theme-text-dark dark:text-theme-text-light"
    }`;

  const renderLink = (link: typeof navLinks[number], mobile = false) => {
    if (link.type === "scroll") {
      const isActive = currentSection === link.targetId;
  let baseClass = "relative font-medium px-2 transition-colors text-theme-text-dark dark:text-theme-text-light after:absolute after:left-0 after:-bottom-1 after:h-0.5 after:bg-purple-400 after:transition-all";
  let activeClass = isActive ? "after:w-full" : "after:w-0";
      return (
        <button
          key={link.name}
          onClick={() => handleScrollLink(link.targetId)}
          className={mobile
            ? "rounded-md px-4 py-2 text-lg font-medium text-theme-text-dark hover:text-theme-primary"
            : `${baseClass} ${activeClass}`}
          style={{ background: "none", boxShadow: "none" }}
        >
          {link.name}
        </button>
      );
    }

    if (link.type === "route" && link.href) {
      return (
        <NavLink
          key={link.name}
          to={link.href}
          onClick={closeMobileMenu}
          className={mobile ? mobileNavLinkClasses : navLinkClasses}
        >
          {link.name}
        </NavLink>
      );
    }

    return null;
  };

  useEffect(() => {
    const darkMode = document.documentElement.classList.contains('dark');
    const logoBg = document.getElementById('logo-bg-dark');
    if (logoBg) logoBg.style.display = darkMode ? 'block' : 'none';
  }, [isMobileMenuOpen]);

  // Track dark mode for nav background
  const [isDark, setIsDark] = useState(document.documentElement.classList.contains('dark'));
  useEffect(() => {
    const updateDark = () => setIsDark(document.documentElement.classList.contains('dark'));
    const observer = new MutationObserver(updateDark);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return (
    <header className="sticky top-6 z-50 w-full flex justify-center pointer-events-none">
      <div className="w-full max-w-5xl flex justify-center pointer-events-auto">
        <nav
          className="w-full md:w-auto flex flex-wrap items-center gap-2 sm:gap-6 px-2 sm:px-4 md:px-8 py-2 sm:py-3 rounded-full shadow-2xl bg-green-200/50 backdrop-blur-xl border border-green-300/40 dark:border-green-800/40 transition-colors duration-500"
          style={{ minWidth: 0, backgroundColor: isDark ? 'rgba(99, 203, 134, 0.72)' : undefined }}
        >
          {/* Logo - left on wide, above on narrow */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center w-full sm:w-auto sm:gap-2">
            <div className="flex justify-center sm:justify-start w-full sm:w-auto">
              <Link
                to="/"
                onClick={closeMobileMenu}
                className="flex items-center gap-2 text-lg sm:text-2xl font-extrabold tracking-tight text-theme-primary hover:text-green-600 transition-colors"
              >
                <span className="relative">
                  <img
                    src={Logo}
                    alt="Hydrogen LCA"
                    className="h-9 sm:h-11 w-auto rounded-lg logo-img"
                  />
                  <span className="hidden xs:inline">Hydrogen LCA</span>
                </span>
              </Link>
            </div>
          </div>
          {/* Hamburger for mobile */}
          <button
            className="md:hidden ml-auto mr-2 p-2 rounded-full bg-green-500 text-white hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-400"
            onClick={() => setIsMobileMenuOpen((open) => !open)}
            aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
          {/* Tabs (pill) - scales and wraps on small screens */}
          <div className="flex-1 min-w-0 flex flex-wrap gap-2 sm:gap-8 items-center justify-center">
            {navLinks.map((link) => renderLink(link))}
          </div>
          {/* Dark Mode Toggle & Login Button (login hidden on mobile) */}
          <div className="flex items-center gap-3">
            <DarkModeToggle />
            <Link
              to="/login"
              className="hidden md:inline rounded-full bg-green-500 dark:bg-green-700 px-5 py-2 text-sm font-semibold text-white dark:text-gray-100 hover:bg-green-600 dark:hover:bg-green-600 transition-all shadow hover:shadow-md"
            >
              Log In
            </Link>
          </div>
        </nav>
      </div>
      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="absolute left-0 w-full md:hidden flex flex-col items-center bg-white/70 dark:bg-green-900/60 backdrop-blur-xl shadow-2xl rounded-b-2xl border border-green-300/30 dark:border-green-800/30">
          <button
            className="mt-4 mb-2 p-2 rounded-full bg-green-500 text-white hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-400"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={24} />
          </button>
          <Link
            to="/login"
            onClick={closeMobileMenu}
            className="rounded-md bg-green-500 px-4 py-2 text-center font-medium text-white hover:bg-green-600 transition-colors mb-4"
          >
            Log In
          </Link>
        </div>
      )}
    </header>
  );
};
export default Header;

