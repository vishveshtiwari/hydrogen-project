import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { ChartBar, PlayCircle, BarChart2, FileText, Brain, CalendarCheck2, BookOpen, ShieldCheck, Clock } from "lucide-react";
import DarkModeToggle from "../../components/DarkModeToggle";
import DashboardHeader from "../../components/layout/DashHeader";
import { useEffect, useRef, useState } from "react";
import DashboardFooter from "../../components/layout/DashFooter";
import DotsBackground from '../../components/background/DotsBackground';

const Dashboard = () => {

  const navItems = [
    { name: "Dashboard", path: "/dashboard", icon: <ChartBar className="w-5 h-5" /> },
    { name: "Simulations", path: "/dashboard/simulations", icon: <PlayCircle className="w-5 h-5" /> },
    { name: "Analytics", path: "/dashboard/analytics", icon: <BarChart2 className="w-5 h-5" /> },
    { name: "Reports", path: "/dashboard/reports", icon: <FileText className="w-5 h-5" /> },
    { name: "AI Insights", path: "/dashboard/ai-insights", icon: <Brain className="w-5 h-5" /> },
    { name: "Planning", path: "/dashboard/planning", icon: <CalendarCheck2 className="w-5 h-5" /> },
    { name: "Learning Modules", path: "/dashboard/learning-modules", icon: <BookOpen className="w-5 h-5" /> },
    { name: "Audit", path: "/dashboard/audit", icon: <ShieldCheck className="w-5 h-5" /> },
    { name: "Compliance", path: "/dashboard/compliance", icon: <ShieldCheck className="w-5 h-5" /> },
    { name: "Recent Activities", path: "/dashboard/recent-activities", icon: <Clock className="w-5 h-5" /> },
    
  ];

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarTransitioning, setSidebarTransitioning] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [showHeader, setShowHeader] = useState(true);
  const hideTimeout = useRef<NodeJS.Timeout | null>(null);
  const [hoverActive, setHoverActive] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      if (globalThis.scrollY === 0) {
        setShowHeader(true);
        if (hideTimeout.current) clearTimeout(hideTimeout.current);
  hideTimeout.current = setTimeout(() => setShowHeader(false), 2000);
      } else {
        setShowHeader(false);
        if (hideTimeout.current) clearTimeout(hideTimeout.current);
      }
    };
    globalThis.addEventListener("scroll", handleScroll);

    // Mouse hover detection near top center
    let hoverTimeout: NodeJS.Timeout | null = null;
    const handleMouseMove = (e: MouseEvent) => {
      const { clientY, clientX } = e;
      const center = globalThis.innerWidth / 2;
      if (clientY < 60 && Math.abs(clientX - center) < 200) {
        setHoverActive(true);
        setShowHeader(true);
        if (hideTimeout.current) clearTimeout(hideTimeout.current);
        if (hoverTimeout) clearTimeout(hoverTimeout);
        hoverTimeout = setTimeout(() => {
          setShowHeader(false);
          setHoverActive(false);
        }, 2000);
      } else {
        setHoverActive(false);
        if (hoverTimeout) clearTimeout(hoverTimeout);
      }
    };
    globalThis.addEventListener("mousemove", handleMouseMove);

    return () => {
      globalThis.removeEventListener("scroll", handleScroll);
      globalThis.removeEventListener("mousemove", handleMouseMove);
      if (hideTimeout.current) clearTimeout(hideTimeout.current);
      if (hoverTimeout) clearTimeout(hoverTimeout);
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col dark:text-gray-100" style={{ position: 'relative', zIndex: 0 }}>
      <DotsBackground />
      {/* Floating Header Pill (hide on scroll down, show on scroll up) */}
      <div
        style={{
          transition: 'opacity 0.55s cubic-bezier(0.22, 1, 0.36, 1), transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
          opacity: showHeader ? 1 : 0,
          pointerEvents: showHeader || hoverActive ? 'auto' : 'none',
          transform: showHeader ? 'translateY(0)' : 'translateY(-40px)'
        }}
      >
        <div style={{ position: 'relative', zIndex: 50 }}>
          <DashboardHeader sidebarExpanded={!sidebarCollapsed} />
        </div>
      </div>

      {/* Mobile top right: menu and profile buttons */}
      <div className="md:hidden fixed top-4 right-4 z-50 flex items-center gap-3">
        {/* Dark mode toggle */}
        <DarkModeToggle />
        {/* Profile button with dropdown */}
        <div className="relative">
          <button
            className="bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-200 p-2 rounded-full shadow border border-white/30 dark:border-gray-700 focus:outline-none hover:bg-green-100 dark:hover:bg-green-900 transition"
            aria-label="Profile menu"
            onClick={() => setProfileMenuOpen((open) => !open)}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 7.5a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.5 19.5a7.5 7.5 0 1115 0v.75a.75.75 0 01-.75.75h-13.5a.75.75 0 01-.75-.75v-.75z" />
            </svg>
          </button>
          {profileMenuOpen && (
            <div className="absolute right-0 mt-2 w-40 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50">
              <button
                className="w-full text-left px-4 py-2 text-gray-700 dark:text-gray-200 hover:bg-green-100 dark:hover:bg-green-900 rounded-t-lg"
                onClick={() => {
                  setProfileMenuOpen(false);
                  navigate('/dashboard/profile');
                }}
              >
                View Profile
              </button>
              <button
                className="w-full text-left px-4 py-2 text-gray-700 dark:text-gray-200 hover:bg-red-100 dark:hover:bg-red-900 rounded-b-lg border-t border-gray-100 dark:border-gray-700"
                onClick={() => {
                  setProfileMenuOpen(false);
                  localStorage.removeItem('access_token');
                  localStorage.removeItem('refresh_token');
                  navigate('/login');
                }}
              >
                Logout
              </button>
            </div>
          )}
        </div>
        {/* Sidebar menu button */}
        <button
          className="bg-green-500 dark:bg-green-700 text-white p-2 rounded-full shadow-lg border border-white/30 dark:border-gray-700 backdrop-blur focus:outline-none"
          aria-label="Open sidebar"
          onClick={() => setSidebarOpen((open) => !open)}
          style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.18)' }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
          </svg>
        </button>
      </div>

      <div className="flex flex-1">
        {/* Sidebar */}
        {/* Desktop sidebar - collapsible */}
        <aside
          className={`hidden md:flex flex-col flex-shrink-0 ${sidebarCollapsed ? 'w-16 md:w-20 lg:w-24' : 'w-56 md:w-64 lg:w-72'} bg-white/90 dark:bg-[#161B22] backdrop-blur-md shadow-lg border-r border-gray-200 dark:border-gray-800 p-4 space-y-6 fixed top-0 left-0 h-full z-30 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${sidebarTransitioning ? 'overflow-hidden' : 'overflow-y-auto'}`}
          style={{ transition: 'width 0.7s cubic-bezier(0.22, 1, 0.36, 1), padding 0.7s cubic-bezier(0.22, 1, 0.36, 1)', willChange: 'width, padding' }}
        >
          <div className={`flex flex-col items-center ${sidebarCollapsed ? 'px-0' : 'px-2'} mb-6`}>
            <div className={`transition-all duration-300 text-theme-primary dark:text-green-400 tracking-tight flex items-center justify-center ${sidebarCollapsed ? 'w-10 h-10 text-lg font-bold rounded-full bg-green-100 dark:bg-green-900' : 'text-2xl font-extrabold'}`}>
              {sidebarCollapsed ? <span className="">S</span> : "SimuLab"}
            </div>
            <button
              className="mt-2 text-gray-700 dark:text-gray-200 hover:text-green-500 p-2 rounded-full"
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() => {
                setSidebarTransitioning(true);
                setSidebarCollapsed((c) => !c);
                setTimeout(() => setSidebarTransitioning(false), 720); // match transition duration
              }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className={`w-6 h-6 ${sidebarCollapsed ? 'text-green-500' : ''}`}
              >
                <line x1="4" y1="7" x2="20" y2="7" stroke={sidebarCollapsed ? '#22c55e' : 'currentColor'} strokeWidth="2" strokeLinecap="round" />
                <line x1="4" y1="12" x2="20" y2="12" stroke={sidebarCollapsed ? '#22c55e' : 'currentColor'} strokeWidth="2" strokeLinecap="round" />
                <line x1="4" y1="17" x2="20" y2="17" stroke={sidebarCollapsed ? '#22c55e' : 'currentColor'} strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <nav className={`mt-2 space-y-2`}>
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/dashboard"}
                className={({ isActive }) =>
                  `flex items-center w-full rounded-lg transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                    sidebarCollapsed
                      ? "justify-center px-0 py-2 gap-0"
                      : "justify-start px-3 py-2 gap-3 text-left"
                  } ${
                    isActive
                      ? "bg-gradient-to-r from-green-400 to-green-500 dark:from-green-700 dark:to-green-600 text-white font-semibold shadow-md"
                      : "text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-[#222c37] hover:text-theme-primary dark:hover:text-green-400 transition-colors"
                  }`
                }
                onClick={() => setSidebarOpen(false)}
                title={sidebarCollapsed ? item.name : undefined}
              >
                <span className="flex items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">{item.icon}</span>
                <span
                  className={`overflow-hidden whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    sidebarCollapsed ? 'opacity-0 max-w-0' : 'opacity-100 max-w-[180px]'
                  }`}
                >
                  {item.name}
                </span>
              </NavLink>
            ))}
          </nav>
        </aside>

        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <button 
            className="fixed inset-0 z-40 bg-black/40 dark:bg-black/60 backdrop-blur-sm md:hidden border-0 p-0 cursor-pointer" 
            onClick={() => setSidebarOpen(false)}
            onKeyDown={(e) => e.key === 'Escape' && setSidebarOpen(false)}
            aria-label="Close sidebar"
          />
        )}
        {/* Mobile sidebar */}
        <aside className={`fixed top-0 left-0 h-full w-64 max-w-[80%] bg-white/95 dark:bg-[#161B22] shadow-lg border-r border-gray-200 dark:border-gray-800 p-6 space-y-6 z-50 transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] md:hidden ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
          style={{ willChange: 'transform' }}
        >
          <div className="flex items-center justify-between mb-6">
            <div className="text-2xl font-extrabold text-theme-primary dark:text-green-400 tracking-tight">
              SimuLab
            </div>
            <button
              className="text-gray-700 dark:text-gray-200 hover:text-green-500"
              aria-label="Close sidebar"
              onClick={() => setSidebarOpen(false)}
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <nav className="space-y-2">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/dashboard"}
                className={({ isActive }) =>
                  `block w-full text-left px-4 py-2 rounded-lg transition-all duration-200 ${
                    isActive
                      ? "bg-gradient-to-r from-green-400 to-green-500 dark:from-green-700 dark:to-green-600 text-white font-semibold shadow-md"
                      : "text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-[#222c37] hover:text-theme-primary dark:hover:text-green-400"
                  }`
                }
                onClick={() => setSidebarOpen(false)}
              >
                {item.name}
              </NavLink>
            ))}
          </nav>
        </aside>

        {/* Main content & Footer wrapper */}
        <div className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${sidebarCollapsed ? 'md:pl-20 lg:pl-24' : 'md:pl-64 lg:pl-72'} overflow-x-hidden min-w-0`}>
          <main className="flex-1 pt-[64px] pb-16">
            <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-10 2xl:px-14">
              <Outlet />
            </div>
          </main>
          <DashboardFooter />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
