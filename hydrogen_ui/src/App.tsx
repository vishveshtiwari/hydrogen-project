import "./styles/custom-select-menu.css";
import { type FC, createContext, useEffect, useState, useMemo } from "react";
import { Routes, Route } from "react-router-dom";

import Layout from "./components/layout/Layout";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import SignUpPage from "./pages/SignUpPage";
import AuthCallback from "./pages/AuthCallback";
import Pricing from "./pages/Pricing";

import Dashboard from "./pages/Dashboard/Dashboard";
import Overview from "./pages/Dashboard/Overview";
import Profile from "./pages/Profile";
import CompleteProfile from "./pages/CompleteProfile";

import Simulations from "./pages/Dashboard/Simulations/Simulations";
import NewSimulation from "./pages/Dashboard/Simulations/NewSimulation";
import SavedSimulations from "./pages/Dashboard/Simulations/SavedSimulation";

import Pem from "./pages/Dashboard/Simulations/Pem";
import PemResults from "./pages/Dashboard/Simulations/PemResults";

import Alkaline from "./pages/Dashboard/Simulations/Alkaline";
import AlkalineResults from "./pages/Dashboard/Simulations/AlkalineResults";

import NewGHCISimulation from "./pages/Dashboard/Simulations/NewGHCISimulation";
import GHCIElectrolysis from "./pages/Dashboard/Simulations/GHCIElectrolysis";
import GHCIBiomass from "./pages/Dashboard/Simulations/GHCIBiomass";

import GHCIPemResults from "./pages/Dashboard/Simulations/GHCIPemResults";
import GHCIAlkalineResults from "./pages/Dashboard/Simulations/GHCIAlkalineResults";
import GHCISolidOxideResults from "./pages/Dashboard/Simulations/GHCISolidOxideResults";

import CostAnalysis from "./pages/Dashboard/Simulations/CostAnalysis";
import CostAnalysisResults from "./pages/Dashboard/Simulations/CostAnalysisResults";

import SolidOxide from "./pages/Dashboard/Simulations/SolidOxide";
import SolidOxideResults from "./pages/Dashboard/Simulations/SolideOxideResults";

import Analytics from "./pages/Dashboard/Analytics";
import Reports from "./pages/Dashboard/Reports";
import Audit from "./pages/Dashboard/Audit";

import PEMReport from "./pages/Dashboard/PEMReport";
import AlkalineReport from "./pages/Dashboard/AlkalineReport";
import GHCIPEMReport from "./pages/Dashboard/GHCIPEMReport";
import GHCIAlkalineReport from "./pages/Dashboard/GHCIAlkalineReport";
import GHCISolidOxideReport from "./pages/Dashboard/GHCISolidOxideReport";
import CostAnalysisReport from "./pages/Dashboard/CostAnalysisReport";

import SolidOxideReport from "./pages/Dashboard/SolidOxideReport";
import SolidOxideAnalytics from "./pages/Dashboard/SolidOxideAnalytics";

import Planning from "./pages/Dashboard/Planning";
import AIInsights from "./pages/Dashboard/AI_Insights";
import Learning from "./pages/Dashboard/Learning";
import RecentActivities from "./pages/Dashboard/RecentActivities";
import Compliance from "./pages/Dashboard/Compliance";

import ProtectedRoute from "./pages/Dashboard/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";

import CarbonAccounting from "./pages/Dashboard/CarbonAccounting";


export type DarkModeContextType = {
  darkMode: boolean;
  toggleDarkMode: () => void;
};

export const DarkModeContext = createContext<DarkModeContextType | undefined>(undefined);


const App: FC = () => {
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof globalThis !== "undefined") {
      return localStorage.getItem("theme") === "dark";
    }
    return false;
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode((prev) => !prev);
  const contextValue = useMemo(() => ({ darkMode, toggleDarkMode }), [darkMode]);

  return (
    <DarkModeContext.Provider value={contextValue}>
      <AuthProvider>
        <div className="min-h-screen bg-white dark:bg-gray-900 text-black dark:text-white">

          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Layout />}>
              <Route index element={<LandingPage />} />
              <Route path="pricing" element={<Pricing />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="signup" element={<SignUpPage />} />
              <Route path="/complete-profile" element={<CompleteProfile />} />
              <Route path="auth/callback" element={<AuthCallback />} />
            </Route>

            {/* Dashboard */}
            <Route path="dashboard/*" element={<ProtectedRoute><Dashboard /></ProtectedRoute>}>

              {/* Default */}
              <Route index element={<Overview />} />

              {/* Carbon Accounting (🔥new) */}
              {/* <Route path="carbon-accounting" element={<CarbonAccounting />} /> */}

              {/* Simulations */}
              <Route path="simulations" element={<Simulations />} />
              <Route path="simulations/new" element={<NewSimulation />} />
              <Route path="simulations/saved" element={<SavedSimulations />} />

              <Route path="simulations/pem" element={<Pem />} />
              <Route path="simulations/pem/results/:simulationId" element={<PemResults />} />

              <Route path="simulations/alkaline" element={<Alkaline />} />
              <Route path="simulations/alkaline/results/:simulationId" element={<AlkalineResults />} />

              <Route path="simulations/new-ghci" element={<NewGHCISimulation />} />
              <Route path="simulations/ghci-electrolysis" element={<GHCIElectrolysis />} />
              <Route path="simulations/ghci-biomass" element={<GHCIBiomass />} />

              <Route path="simulations/ghci-pem-results/:simulationId" element={<GHCIPemResults />} />
              <Route path="simulations/ghci-alkaline-results/:simulationId" element={<GHCIAlkalineResults />} />
              <Route path="simulations/ghci-solid_oxide-results/:simulationId" element={<GHCISolidOxideResults />} />

              <Route path="simulations/cost-analysis" element={<CostAnalysis />} />
              <Route path="simulations/cost-analysis/results/:simulationId" element={<CostAnalysisResults />} />

              <Route path="simulations/solid-oxide" element={<SolidOxide />} />
              <Route path="simulations/solid-oxide/results/:simulationId" element={<SolidOxideResults />} />

              {/* Reports */}
              <Route path="pemreport" element={<PEMReport />} />
              <Route path="alkalinereport" element={<AlkalineReport />} />
              <Route path="ghci-pem-report" element={<GHCIPEMReport />} />
              <Route path="ghci-alkaline-report" element={<GHCIAlkalineReport />} />
              <Route path="ghci-solid-oxide-report" element={<GHCISolidOxideReport />} />
              <Route path="cost-analysis-report" element={<CostAnalysisReport />} />
              <Route path="simulations/solid-oxide/report/:simulationId" element={<SolidOxideReport />} />

              {/* Other */}
              <Route path="analytics" element={<Analytics />} />
              <Route path="analytics/solid-oxide/:simulationId?" element={<SolidOxideAnalytics />} />
              <Route path="audit" element={<Audit />} />
              <Route path="planning" element={<Planning />} />
              <Route path="learning-modules" element={<Learning />} />
              <Route path="ai-insights" element={<AIInsights />} />
              <Route path="recent-activities" element={<RecentActivities />} />
              <Route path="compliance" element={<Compliance />} />
              <Route path="profile" element={<Profile />} />

            </Route>
            {/* <Route path="carbon-accounting" element={<CarbonAccounting />} /> */}
                        {/* 🚨 FULL SCREEN ROUTE — NO SIDE DASHBOARD */}
            <Route
              path="/carbon-accounting"
              element={
                <ProtectedRoute>
                  <CarbonAccounting />
                </ProtectedRoute>
              }
            />



            {/* Fallback Profile */}
            <Route path="/profile" element={<Profile />} />
          </Routes>
        </div>
      </AuthProvider>
    </DarkModeContext.Provider>
  );
};

export default App;
