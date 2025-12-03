import React, { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";
import CustomDropdown from "../../components/CustomDropdown";
import { useProductionMethods } from "../../hooks/useProductionMethods";
import { useNavigate } from "react-router-dom";

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;


// Helper functions to reduce cognitive complexity
const formatValue = (val: number | undefined, unit: string) =>
  val === undefined ? "--" : `${val.toFixed(2)} ${unit}`;

const getCurrentOverview = (activeMethod: string, pemOverview: any, alkalineOverview: any, ghciOverview: any, ghciTab: string) => {
  if (activeMethod === "pem") return pemOverview;
  if (activeMethod === "alkaline") return alkalineOverview;
  if (activeMethod === "ghci") {
    return ghciOverview?.[ghciTab] || null;
  }
  return null;
};

const renderSourceEmissions = (currentOverview: any, activeMethod: string, ghciTab?: string) => (
  <ul className="text-green-900 dark:text-green-300 font-semibold space-y-1 text-sm">
    <li>Electricity: {formatValue(currentOverview.source_emissions?.electricity, "kg CO₂e")}</li>
    <li>Fugitive: {formatValue(currentOverview.source_emissions?.fugitive, "kg CO₂e")}</li>
    <li>Water: {formatValue(currentOverview.source_emissions?.water, "kg CO₂e")}</li>
    {activeMethod === 'pem' && (currentOverview.source_emissions?.embodied_pem ?? 0) > 0 && (
      <li>Embodied PEM: {formatValue(currentOverview.source_emissions?.embodied_pem, "kg CO₂e")}</li>
    )}
    {activeMethod === 'alkaline' && (currentOverview.source_emissions?.embodied_alkaline ?? 0) > 0 && (
      <li>Embodied Alkaline: {formatValue(currentOverview.source_emissions?.embodied_alkaline, "kg CO₂e")}</li>
    )}
    {activeMethod === 'ghci' && (
      <>
        {ghciTab === 'pem' && (currentOverview.source_emissions?.embodied_pem ?? 0) > 0 && (
          <li>Embodied PEM: {formatValue(currentOverview.source_emissions?.embodied_pem, "kg CO₂e")}</li>
        )}
        {ghciTab === 'alkaline' && (currentOverview.source_emissions?.embodied_alkaline ?? 0) > 0 && (
          <li>Embodied Alkaline: {formatValue(currentOverview.source_emissions?.embodied_alkaline, "kg CO₂e")}</li>
        )}
        {ghciTab === 'solid_oxide' && (currentOverview.source_emissions?.embodied_solid_oxide ?? 0) > 0 && (
          <li>Embodied Solid Oxide: {formatValue(currentOverview.source_emissions?.embodied_solid_oxide, "kg CO₂e")}</li>
        )}
      </>
    )}
    <li>Embodied RE: {formatValue(currentOverview.source_emissions?.embodied_re, "kg CO₂e")}</li>
  </ul>
);

const renderScopeEmissions = (currentOverview: any) => (
  <ul className="text-green-900 dark:text-green-300 font-semibold space-y-1 text-sm">
    <li>S1: {formatValue(currentOverview.scope_emissions?.scope1, "kg CO₂e")}</li>
    <li>S2: {formatValue(currentOverview.scope_emissions?.scope2, "kg CO₂e")}</li>
    <li>S3: {formatValue(currentOverview.scope_emissions?.scope3, "kg CO₂e")}</li>
  </ul>
);

const renderKpiCards = (currentOverview: any, activeMethod: string, ghciTab?: string) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
    <div className="bg-white/60 dark:bg-black/50 backdrop-blur-xl rounded-2xl p-6 shadow-md text-center">
      <p className="text-gray-900 dark:text-white font-medium mb-2">Average GHG Emissions</p>
      <p className="text-2xl font-bold text-green-900 dark:text-green-300">{formatValue(currentOverview.total_ghg_emissions, "kg CO₂e")}</p>
    </div>
    <div className="bg-white/60 dark:bg-black/50 backdrop-blur-xl rounded-2xl p-6 shadow-md text-center">
      <p className="text-gray-900 dark:text-white font-medium mb-2">Carbon Intensity</p>
      <p className="text-2xl font-bold text-green-900 dark:text-green-300">{formatValue(currentOverview.carbon_intensity, "kg CO₂e/kg H₂")}</p>
    </div>
    <div className="bg-white/60 dark:bg-black/50 backdrop-blur-xl rounded-2xl p-6 shadow-md">
      <p className="text-gray-900 dark:text-white font-medium mb-2 text-center">Source Emissions</p>
      {renderSourceEmissions(currentOverview, activeMethod, ghciTab)}
    </div>
    <div className="bg-white/60 dark:bg-black/50 backdrop-blur-xl rounded-2xl p-6 shadow-md">
      <p className="text-gray-900 dark:text-white font-medium mb-2 text-center">Scope of Emissions</p>
      {renderScopeEmissions(currentOverview)}
    </div>
    <div className="bg-white/60 dark:bg-black/50 backdrop-blur-xl rounded-2xl p-6 shadow-md text-center">
      <p className="text-gray-900 dark:text-white font-medium mb-2">Water Consumption</p>
      <p className="text-2xl font-bold text-green-900 dark:text-green-300">{formatValue(currentOverview.water_consumption, "L/kg H₂")}</p>
    </div>
  </div>
);

const getMethodName = (activeMethod: string, ghciTab?: string): string => {
  if (activeMethod === 'pem') return 'PEM';
  if (activeMethod === 'alkaline') return 'Alkaline';
  if (activeMethod === 'ghci') {
    if (ghciTab === 'pem') return 'GHCI PEM';
    if (ghciTab === 'alkaline') return 'GHCI Alkaline';
    if (ghciTab === 'solid_oxide') return 'GHCI Solid Oxide';
    return 'GHCI';
  }
  return 'simulation';
};

const getGhciType = (ghciTab?: string): string => {
  if (ghciTab === "pem") return "PEM";
  if (ghciTab === "alkaline") return "Alkaline";
  return "Solid Oxide";
};

const getTitleText = (activeMethod: string, ghciTab?: string): string => {
  if (activeMethod === "ghci") {
    const ghciType = getGhciType(ghciTab);
    return `GHCI ${ghciType} - Emission Analysis KPIs`;
  }
  // For non-GHCI methods, use the simulation_type directly as the label
  const methodLabel = activeMethod.charAt(0).toUpperCase() + activeMethod.slice(1);
  return `${methodLabel} - Emission Analysis KPIs`;
};

const renderPemAlkalineContent = (activeMethod: string, currentOverview: any, ghciTab?: string) => {
  if (!currentOverview) {
    const methodName = getMethodName(activeMethod, ghciTab);
    return (
      <div className="text-center py-8">
        <p className="text-gray-500 dark:text-gray-400">
          No {methodName} simulation data available.
        </p>
      </div>
    );
  }
  return renderKpiCards(currentOverview, activeMethod, ghciTab);
};

const DashboardOverview: React.FC = () => {
   const navigate = useNavigate();

  // ...existing code...

  // Debug logging moved to after state declarations to avoid referencing ghciOverview before it's declared.
  const { user } = useAuth();
  const { methodOptions, loading: methodsLoading, productionMethods } = useProductionMethods();

  // Helper function to get simulation_type from method ID
  const getSimulationTypeFromMethodId = (methodId: string) => {
    const method = productionMethods.find(m => m.id.toString() === methodId);
    let simType = method?.simulation_type || methodId;
    if (typeof simType === 'string') {
      simType = simType.toLowerCase();
      if (simType === 'pem' || simType === 'alkaline' || simType === 'ghci') {
        return simType;
      }
    }
    return simType;
  };

  const [pemOverview, setPemOverview] = useState<any>(null);
  const [alkalineOverview, setAlkalineOverview] = useState<any>(null);
  const [ghciOverview, setGhciOverview] = useState<any>(null);
  const [activeMethod, setActiveMethod] = useState<string>("");
  const [ghciTab, setGhciTab] = useState<"pem" | "alkaline" | "solid_oxide">("pem");
  const [loading, setLoading] = useState(true);

  // Debug: log mapping and overview selection
  useEffect(() => {
    console.log('Active Method:', activeMethod);
    console.log('Mapped Simulation Type:', getSimulationTypeFromMethodId(activeMethod));
    console.log('PEM Overview:', pemOverview);
    console.log('Alkaline Overview:', alkalineOverview);
    const simulationType = getSimulationTypeFromMethodId(activeMethod);
    const currentOverview = getCurrentOverview(simulationType, pemOverview, alkalineOverview, ghciOverview, ghciTab);
    console.log('Current Overview:', currentOverview);
  }, [activeMethod, pemOverview, alkalineOverview, ghciOverview, ghciTab]);

  // Add GHCI and Cost Analysis to the options
  const allMethodOptions = [
    ...methodOptions,
    { value: "ghci", label: "GHCI Simulations" },
    { value: "cost_analysis", label: "Cost Analysis" },
  ];
  const [costOverview, setCostOverview] = useState<Record<string, any> | null>(null);

  useEffect(() => {
    const fetchCostOverview = async () => {
      const simType = getSimulationTypeFromMethodId(activeMethod);
      if (simType !== 'cost_analysis') return;
      try {
        const token = localStorage.getItem('access_token');
        const res = await axios.get(`${apiBaseUrl}/costanalysis/overview/`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setCostOverview(res.data?.overview || null);
      } catch (e) {
        console.error('Failed to fetch cost analysis overview', e);
        setCostOverview(null);
      }
    };
    fetchCostOverview();
  }, [activeMethod]);

  const renderCostAnalysisKPIs = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {(costOverview?.kpis || [
        { key: 'lcoh', name: 'Levelized Cost of Hydrogen (LCOH)', unit: '$/kg H₂' },
        { key: 'capex_per_capacity', name: 'CAPEX per Capacity', unit: '$/kg H₂/year' },
        { key: 'opex_per_kg', name: 'OPEX per kg H₂', unit: '$/kg H₂' },
        { key: 'payback_period', name: 'Payback Period', unit: 'Years' },
        { key: 'npv', name: 'Net Present Value', unit: '$' },
        { key: 'by_product_credit', name: 'By Product Credit', unit: '$/kg H₂' },
      ]).map((kpi: any) => (
        <div key={kpi.key} className="bg-white/60 dark:bg-black/40 backdrop-blur-xl rounded-xl p-6 shadow-md text-center">
          <p className="text-gray-900 dark:text-white font-medium mb-2">{kpi.name}</p>
          <p className="text-2xl font-bold text-green-900 dark:text-green-300">{costOverview?.kpis ? (kpi.value ?? '—') : '—'}</p>
          <p className="text-sm text-gray-700 dark:text-gray-400 mt-2">{kpi.unit}</p>
        </div>
      ))}
    </div>
  );

  // Set default activeMethod when methods are loaded
  useEffect(() => {
    if (methodOptions.length > 0 && !activeMethod) {
      // Find the first PEM method or fallback to the first method
      const pemMethod = methodOptions.find(m => {
        const method = productionMethods.find(pm => pm.id.toString() === m.value);
        return method?.simulation_type === "pem";
      });
      setActiveMethod(pemMethod?.value || methodOptions[0]?.value || "");
    }
  }, [methodOptions, activeMethod, productionMethods]);

  useEffect(() => {
    const fetchOverview = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem("access_token");
        const [pemRes, alkalineRes, ghciRes] = await Promise.allSettled([
          axios.get(`${apiBaseUrl}/pemsimulation/overview/`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get(`${apiBaseUrl}/alkalinesimulation/overview/`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get(`${apiBaseUrl}/ghcisimulations/overview/`, {
            headers: { Authorization: `Bearer ${token}` },
          })
        ]);
        setPemOverview(pemRes.status === 'fulfilled' ? pemRes.value.data.overview : null);
        setAlkalineOverview(alkalineRes.status === 'fulfilled' ? alkalineRes.value.data.overview : null);
        setGhciOverview(ghciRes.status === 'fulfilled' ? ghciRes.value.data.overview : null);
      } catch (err) {
        console.error('Failed to fetch overview data:', err);
        setPemOverview(null);
        setAlkalineOverview(null);
        setGhciOverview(null);
      } finally {
        setLoading(false);
      }
    };
    fetchOverview();
  }, []);


  const simulationType = getSimulationTypeFromMethodId(activeMethod);
  const currentOverview = getCurrentOverview(simulationType, pemOverview, alkalineOverview, ghciOverview, ghciTab);

  if (loading || !activeMethod) {
    return <p>Loading overview...</p>;
  }


  // Debug: log the currentOverview object to inspect its structure
  // if (currentOverview) {
  //   console.log('Current Overview:', currentOverview);
  // }

  // If no data for any method
  if (!pemOverview && !alkalineOverview && !ghciOverview) {
    return (
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Welcome{user?.first_name ? `, ${user.first_name}` : ""}
          </h1>
          <p className="text-gray-700 dark:text-gray-200 mt-1">
            No simulation data available yet. Create your first simulation to see the overview.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Welcome Section */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Welcome{user?.first_name ? `, ${user.first_name}` : ""}
        </h1>
        <p className="text-gray-700 dark:text-gray-200 mt-1">
          Here's an overview of your emission analysis by simulation type.
        </p>
      </div>

      {/* Simulation Method Custom Dropdown */}
      {/* <div className="mb-4 max-w-xs">
        <label htmlFor="simulation-method" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
          Simulation Method
        </label>
        <CustomDropdown
          options={allMethodOptions}
          value={activeMethod}
          onChange={setActiveMethod}
          placeholder={methodsLoading ? "Loading methods..." : "Select method..."}
        />
      </div> */}
      {/* Carbon Accounting direct button */}
      {/* <div className="flex justify-end">
        <button
          onClick={() => globalThis.location.href = "/dashboard/carbon-accounting"}
          className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg shadow-md"
        >
          Carbon Accounting
        </button>
      </div> */}

      {/* Simulation Method + Carbon Accounting Button */}
<div className="mb-4 max-w-xl">
  <label
    htmlFor="simulation-method"
    className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1"
  >
    Simulation Method
  </label>

  <div className="flex items-center gap-4">
    <div className="max-w-xs flex-1">
      <CustomDropdown
        options={allMethodOptions}
        value={activeMethod}
        onChange={setActiveMethod}
        placeholder={methodsLoading ? "Loading methods..." : "Select method..."}
      />
    </div>

    <button
      // onClick={() => globalThis.location.href = "/dashboard/carbon-accounting"}
      onClick={() => navigate("/carbon-accounting")}
      className="px-4 py-3 ml-[200px] bg-green-600 hover:bg-green-700 text-white rounded-lg shadow-md font-semibold font-[bold]  text-[20px]"
    >
      Carbon Accounting
    </button>
  </div>
</div>



      {/* GHCI Tabs (only if GHCI selected) */}
      {simulationType === "ghci" && (
        <div className="border-b border-gray-200 dark:border-gray-700 mb-4">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setGhciTab("pem")}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                ghciTab === "pem"
                  ? "border-green-500 text-green-600 dark:text-green-400"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300"
              }`}
            >
              PEM Electrolysis
            </button>
            <button
              onClick={() => setGhciTab("alkaline")}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                ghciTab === "alkaline"
                  ? "border-green-500 text-green-600 dark:text-green-400"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300"
              }`}
            >
              Alkaline Electrolysis
            </button>
            <button
              onClick={() => setGhciTab("solid_oxide")}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                ghciTab === "solid_oxide"
                  ? "border-green-500 text-green-600 dark:text-green-400"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300"
              }`}
            >
              Solid Oxide Electrolysis
            </button>
          </nav>
        </div>
      )}

      {/* KPIs Grid or Placeholders */}
      <div>
        {simulationType === "cost_analysis"
          ? renderCostAnalysisKPIs()
          : <>
              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
                {getTitleText(simulationType, ghciTab)}
              </h2>
              {/* PEM/Alkaline/GHCI: Show most recent simulation info */}
              {(simulationType === "pem" || simulationType === "alkaline" || simulationType === "ghci") && renderPemAlkalineContent(simulationType, currentOverview, ghciTab)}
              {/* Solid Oxide, Biomass: Empty placeholder */}
              {(activeMethod === "solidoxide" || activeMethod === "biomass") && (
                <div className="text-center py-8">
                  <p className="text-gray-500 dark:text-gray-400">
                    No data available for this simulation method yet.
                  </p>
                </div>
              )}
            </>
        }
      </div>
    </div>
  );
};

export default DashboardOverview;

