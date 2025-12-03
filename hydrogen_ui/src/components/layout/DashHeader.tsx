import { useState, type FC, type CSSProperties } from "react";
import DarkModeToggle from "../DarkModeToggle";
import { Link,useNavigate } from "react-router-dom";
import { ChevronDown, User as UserIcon } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import Logo from "../../assets/images/Logo_down_light.svg";

interface DashboardHeaderProps {
  sidebarExpanded?: boolean;
}

const DashboardHeader: FC<DashboardHeaderProps> = ({ sidebarExpanded = false }) => {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Sidebar width (adjust if your sidebar is a different width)
  const sidebarWidth = 240;
  const sidebarOffset = sidebarExpanded ? sidebarWidth / 2 : 0;
  const headerStyle: CSSProperties = {
    left: `calc(50% + ${sidebarOffset}px)`,
    transform: "translateX(-50%)",
  };

  return (
    <header
      className="fixed top-4 z-50 w-auto px-6 py-2 rounded-full shadow-lg backdrop-blur-lg bg-white/50 dark:bg-[#161B22]/50 border border-gray-200 dark:border-gray-800 flex items-center gap-6 font-floresans flex-nowrap"
      style={headerStyle}
    >
      {/* Logo */}
      <Link
        to="/dashboard"
        className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-theme-primary dark:text-theme-primary-dark hover:text-green-600 dark:hover:text-green-400 transition-colors whitespace-nowrap"
      >
        <img src={Logo} alt="Hydrogen LCA" className="h-8 w-auto" />{" "}
        Hydrogen LCA
      </Link>

      {/* Centered Company/Location Pill */}
      {user && (user.organization || user.location) && (
        <span
          className="px-5 py-2 rounded-full border text-base font-semibold tracking-wide shadow-sm whitespace-nowrap"
          style={{
            borderWidth: 1,
            borderColor: 'var(--theme-primary, #2EAF70)',
            color: 'var(--theme-primary, #2EAF70)',
            background: 'rgba(46, 175, 112, 0.07)',
            display: 'inline-block',
            textAlign: 'center',
            letterSpacing: '0.02em',
            margin: sidebarExpanded ? '0 0.5rem 0 3rem' : '0 0.75rem',
            transition: 'all 0.2s',
            paddingLeft: '1.5rem',
          }}
        >
          <span className="text-theme-primary dark:text-theme-primary-dark">
            {user.organization ? user.organization : ''}
            {user.organization && user.location ? ' • ' : ''}
            {user.location ? user.location : ''}
          </span>
        </span>
      )}

      {/* Profile Dropdown & Dark Mode Toggle */}
      <div className="flex items-center gap-3 relative">
        <DarkModeToggle />
        {user ? (
          <div className="relative">
            <button
              onClick={() => setIsProfileMenuOpen((prev) => !prev)}
              className="flex items-center gap-2 rounded-full border border-gray-300 dark:border-gray-700 px-3 py-1 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <UserIcon size={18} className="text-theme-primary dark:text-theme-primary-dark" />
              <span className="text-sm font-medium text-theme-text-dark dark:text-theme-text-light">
                {user.first_name || user.email}
              </span>
              <ChevronDown size={16} className="text-theme-primary dark:text-theme-primary-dark" />
            </button>
            {isProfileMenuOpen && (
              <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2 w-40 rounded-md bg-white dark:bg-[#161B22] shadow-lg border border-gray-200 dark:border-gray-700 z-50">
                <Link
                  to="/profile"
                  className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                  onClick={() => setIsProfileMenuOpen(false)}
                >
                  View Profile
                </Link>
                <button
                  onClick={() => {
                    logout();
                    setIsProfileMenuOpen(false);
                    navigate("/");
                  }}
                  className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link
            to="/login"
            className="rounded-full bg-green-500 px-5 py-2 text-sm font-semibold text-white hover:bg-green-600 dark:hover:bg-green-700 transition-all shadow-sm hover:shadow-md"
          >
            Log In
          </Link>
        )}
      </div>
      <style>
        {`
          .font-floresans { font-family: 'Floresans', 'Inter', 'Segoe UI', Arial, sans-serif; }
        `}
      </style>
    </header>
  );
};

export default DashboardHeader;
