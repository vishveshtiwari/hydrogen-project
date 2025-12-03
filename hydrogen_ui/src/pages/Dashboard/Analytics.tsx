import { useEffect, useMemo, useState } from "react";
import CustomDropdown from "../../components/CustomDropdown";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import { useProductionMethods, LEGACY_GHCI_METHODS } from "../../hooks/useProductionMethods";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from "recharts";
// Colors / palettes
const PIE_COLORS = [
  "#a8e6cf",
  "#ffd3b6",
  "#ffaaa5",
  "#dcedc1",
  "#b5ead7",
  "#c7ceea",
  "#f6eac2",
];


const COLORS = ["#10b981", "#f43f5e", "#f59e0b", "#3b82f6", "#8b5cf6"];
const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL ?? "";

type EmissionResults = {
  electricity?: number;
  fugitive_emission?: number;
  water_source?: number;
  embodied_pem?: number;
  embodied_re?: number;
  scope1?: number;
  scope2?: number;
  scope3?: number;
};

type GhciResults = {
  grid_ghg_emission: number;
  captive_power_ghg_emission: number;
  water_emission: number;
  electricity_emission: number;
  material_emission: number;
  co_product_emission: number;
  total_emission: number;
  total_energy_output: number;
  allocation_ratio: number;
};

type SimulationResults = {
  simulation_number?: number;
  simulation_name?: string;
  emission_results: EmissionResults;
  ghci_results?: GhciResults;
  lcoe_h2?: number;
  electrolyser_capex?: number;
  project_cost?: number;
  storage_capex?: number;
  // GHCI-specific properties
  grid_emission?: number;
  electricity_emission?: number;
  material_emission?: number;
  feed_stock_emission?: number;
  coproduct_emission?: number;
  total_emission?: number;
  total_annual_emission?: number;
  steam_emission?: number;
  total_energy_output?: number;
  name?: string;
};

type SimulationListItem = {
  id: string;
  simulation_number: number;
  simulation_name?: string;
  // other fields from your API can be present but these are the ones we rely on
};

// Reusable Card wrapper
const Card: React.FC<{ title?: string; children: React.ReactNode; className?: string }> = ({
  title,
  children,
  className,
}) => (
  <div className={`bg-white dark:bg-gray-900 rounded-2xl shadow-md p-6 transition-colors duration-300 ${className ?? ""}`}>
    {title && <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">{title}</h2>}
    {children}
  </div>
);





const SIMULATION_TYPES = [
  { label: "LCA", value: "lca" },
  { label: "GHCI", value: "ghci" },
  { label: "Cost Analysis", value: "cost" },
];

const analyticsTabLabels: Record<string, string> = {
  pem: "PEM Simulations Analytics",
  alkaline: "Alkaline Simulations Analytics",
  "solid-oxide": "Solid Oxide Simulations Analytics",
  biomass: "Biomass Simulations Analytics",
};

const embodiedPemLabels: Record<string, string> = {
  pem: "Embodied PEM",
  alkaline: "Embodied Alkaline",
  "solid-oxide": "Embodied Solid Oxide",
  biomass: "Embodied Biomass",
};

const simulationMethodLabels: Record<string, string> = {
  pem: "PEM Simulations Analytics",
  alkaline: "Alkaline Simulations Analytics",
  "solid-oxide": "Solid Oxide Simulations Analytics",
  biomass: "Biomass Simulations Analytics",
};

// Rotated tick for X axis
const RotatedTick = (props: any) => {
  const { x, y, payload, fontWeight } = props;
  const isDark = typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  const fillColor = isDark ? "#F3F4F6" : "#111827";
  return (
    <g transform={`translate(${x},${y})`}>
      <text
        x={0}
        y={0}
        dy={16}
        textAnchor="end"
        fill={fillColor}
        fontSize={14}
        fontWeight={fontWeight || 600}
        transform="rotate(-25)"
      >
        {payload.value}
      </text>
    </g>
  );
};

// Tick component with fontWeight
const RotatedTickWithWeight = (props: any) => <RotatedTick {...props} fontWeight={600} />;

// Bar chart card
export const BarChartCard: React.FC<{ title: string; data: { name: string; value: number; unit?: string }[]; showGrid?: boolean; unit?: string }> = ({
  title,
  data,
  showGrid,
  unit,
}) => (
  <Card title={title}>
    <div style={{ width: "100%", minHeight: 180, height: "32vw", maxHeight: 320 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data.map((d) => ({ ...d, value: Number((d.value ?? 0).toFixed(2)) }))}
          barSize={36}
          margin={{ top: 20, right: 20, left: 10, bottom: 50 }}
        >
          {showGrid && <CartesianGrid stroke="#e5e7eb33" strokeDasharray="" />}
          <XAxis
            dataKey="name"
            stroke="#111827"
            axisLine={{ stroke: "#e5e7eb33" }}
            tickLine={{ stroke: "#e5e7eb33" }}
            interval={0}
            tick={RotatedTickWithWeight}
            padding={{ left: 20, right: 20 }}
          />
          <YAxis
            stroke="#111827"
            axisLine={{ stroke: "#e5e7eb33" }}
            tickLine={{ stroke: "#e5e7eb33" }}
            tick={{ fontSize: 13, fill: undefined, fontWeight: 600 }}
            tickFormatter={(value: number) => value.toFixed(2)}
            label={unit ? { value: unit, angle: -90, position: 'insideLeft', offset: 10, style: { textAnchor: 'middle', fill: '#6b7280', fontSize: 13 } } : undefined}
          />
          <Tooltip
            wrapperStyle={{ zIndex: 30 }}
            contentStyle={{
              backgroundColor: "#f3f4f6",
              border: "1px solid #d1d5db",
              borderRadius: "8px",
              padding: "6px 10px",
              color: "#111827",
              boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
            }}
            labelStyle={{ color: "#2563eb", fontWeight: 500 }}
            formatter={(value: number, _name: string, props: any) => {
              const unitValue = unit || props?.payload?.unit || '';
              const formattedValue = value.toFixed(2);
              const unitSuffix = unitValue ? ` ${unitValue}` : '';
              return [`${formattedValue}${unitSuffix}`];
            }}
          />
          <Bar dataKey="value" fill={COLORS[0]} radius={[8, 8, 0, 0]} opacity={0.9} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  </Card>
);

// Pie chart card
export const PieChartCard: React.FC<{ title: string; data: { name: string; value: number; unit?: string }[]; unit?: string }> = ({ title, data, unit }) => (
  <Card title={title}>
    <div className="flex items-center justify-between">
      <div style={{ width: "100%", minHeight: 180, height: "32vw", maxHeight: 320 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data.map((d) => ({ ...d, value: Number((d.value ?? 0).toFixed(2)) }))}
              innerRadius={50}
              outerRadius={90}
              paddingAngle={3}
              dataKey="value"
            >
              {data.map((entry, idx) => (
                <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              wrapperStyle={{ zIndex: 30 }}
              contentStyle={{
                backgroundColor: "#f3f4f6",
                border: "1px solid #d1d5db",
                borderRadius: "8px",
                padding: "6px 10px",
                color: "#111827",
                boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
              }}
              labelStyle={{ color: "#2563eb", fontWeight: 500 }}
              formatter={(value: number, _name: string, props: any) => {
                const unitValue = unit || props?.payload?.unit || '';
                const formattedValue = value.toFixed(2);
                const unitSuffix = unitValue ? ` ${unitValue}` : '';
                return [`${formattedValue}${unitSuffix}`];
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
        {data.map((entry, idx) => (
          <li key={entry.name} className="flex items-center space-x-2">
            <span className="inline-block w-3 h-3 rounded-full" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
            <span>
              {entry.name}: {" "}
              <span className="font-medium text-gray-900 dark:text-gray-100">{Number(entry.value).toFixed(2)}{(() => {
                const unitValue = unit || entry.unit || '';
                return unitValue ? ` ${unitValue}` : '';
              })()}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  </Card>
);


// Small insight cards (costs etc.)
const CostAnalysisCard: React.FC<{ data: SimulationResults }> = ({ data }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full col-span-full">
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-green-100 dark:border-green-900 p-6 flex flex-col justify-center items-start shadow-sm">
      <span className="text-gray-500 dark:text-gray-400 text-base mb-2">LCOH</span>
      <span className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">${data.lcoe_h2 === undefined ? "N/A" : Number(data.lcoe_h2).toFixed(2)}</span>
      <span className="text-gray-500 dark:text-gray-400 text-sm">/ kg H<sub>2</sub></span>
    </div>
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-green-100 dark:border-green-900 p-6 flex flex-col justify-center items-start shadow-sm">
      <span className="text-gray-500 dark:text-gray-400 text-base mb-2">Project Cost</span>
      <span className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">{data.project_cost === undefined ? "N/A" : `$${Number(data.project_cost).toLocaleString()}`}</span>
      <span className="text-gray-500 dark:text-gray-400 text-sm">Discounted cost</span>
    </div>
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-green-100 dark:border-green-900 p-6 flex flex-col justify-center items-start shadow-sm">
      <span className="text-gray-500 dark:text-gray-400 text-base mb-2">Electrolyser CapEx</span>
      <span className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">{data.electrolyser_capex === undefined ? "N/A" : Number(data.electrolyser_capex).toLocaleString()}</span>
      <span className="text-gray-500 dark:text-gray-400 text-sm">USD</span>
    </div>
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-green-100 dark:border-green-900 p-6 flex flex-col justify-center items-start shadow-sm">
      <span className="text-gray-500 dark:text-gray-400 text-base mb-2">Storage CapEx</span>
      <span className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">{data.storage_capex === undefined ? "N/A" : `${Number(data.storage_capex).toFixed(2)}%`}</span>
      <span className="text-gray-500 dark:text-gray-400 text-sm">H2 Purity</span>
    </div>
  </div>
);


const isSolidOxideSelection = (value: string) => {
  if (!value) return false;
  const normalized = value.toLowerCase();
  return normalized.includes("solid") && normalized.includes("oxide");
};

// Helper function to get API URL
const getApiUrl = (selectedMethod: string, simulationType: string, ghciMethod: string) => {
  if (selectedMethod === "pem") {
    return `${apiBaseUrl}/pemsimulation/list/`;
  } else if (selectedMethod === "alkaline") {
    return `${apiBaseUrl}/alkalinesimulation/list/`;
  } else if (isSolidOxideSelection(selectedMethod)) {
    return `${apiBaseUrl}/SolidOxidesimulation/list/`;
  } else if (simulationType === "ghci" && ghciMethod) {
    return `${apiBaseUrl}/ghcisimulations/simulation/list/`;
  }
  return "";
};

// Helper function to normalize simulation data
const normalizeSimulationData = (rawData: any[], simulationType: string, ghciMethod: string) => {
  let filteredData = rawData;
  
  if (simulationType === "ghci" && ghciMethod) {
    filteredData = rawData.filter((sim: any) => sim.simulation_type === ghciMethod);
  }
  
  return filteredData.map((r: any) => ({
    id: String(r.id),
    simulation_number: Number(r.simulation_number ?? r.simulation_no ?? r.number ?? 0),
    simulation_name: r.name || r.simulation_name || ""
  }));
};

// Helper function to deduplicate items
const deduplicateItems = (items: SimulationListItem[]) => {
  const seenIds = new Set<string>();
  return items.filter(item => {
    if (seenIds.has(item.id)) {
      return false;
    }
    seenIds.add(item.id);
    return true;
  });
};

// Helper function to get results URL
const getResultsUrl = (selectedMethod: string, simulationType: string, ghciMethod: string, id: string) => {
  if (selectedMethod === "pem") {
    return `${apiBaseUrl}/pemsimulation/results/${id}/`;
  } else if (selectedMethod === "alkaline") {
    return `${apiBaseUrl}/alkalinesimulation/results/${id}/`;
  } else if (isSolidOxideSelection(selectedMethod)) {
    return `${apiBaseUrl}/SolidOxidesimulation/results/${id}/`;
  } else if (simulationType === "ghci" && ghciMethod) {
    return `${apiBaseUrl}/ghcisimulations/simulation/${id}/results/`;
  }
  return `${apiBaseUrl}/pemsimulation/results/${id}/`;
};

// Helper function to handle simulation input change
const handleSimulationInputChange = (
  value: string,
  simulationList: SimulationListItem[],
  setSimulationId: (id: string) => void,
  setSimulationNumber: (number: string) => void
) => {
  const trimmed = value.trim();
  setSimulationNumber(trimmed);

  const selected = simulationList.find(
    (sim) =>
      sim.simulation_number.toString() === trimmed ||
      (sim.simulation_name && sim.simulation_name.toLowerCase() === trimmed.toLowerCase())
  );
  
  if (selected) {
    setSimulationId(selected.id);
  } else {
    setSimulationId("");
  }
};

// Helper function to get disabled state for input
const getInputDisabledState = (simulationType: string, selectedMethod: string, ghciMethod: string) => {
  if (simulationType === "lca") return !selectedMethod;
  if (simulationType === "ghci") return !ghciMethod;
  return true;
};

// Helper function to get disabled state for fetch button
const getFetchButtonDisabledState = (simulationType: string, simulationId: string, selectedMethod: string, ghciMethod: string, loading: boolean) => {
  if (simulationType === "lca") return !simulationId || !selectedMethod || loading;
  if (simulationType === "ghci") return !simulationId || !ghciMethod || loading;
  return !simulationId || loading;
};

// Helper function to get methodology display name
const getMethodologyDisplayName = (ghciMethod: string) => {
  if (ghciMethod === "pem") return "PEM Electrolysis";
  if (ghciMethod === "alkaline") return "Alkaline Electrolysis";
  if (ghciMethod === "solid_oxide") return "Solid Oxide Electrolysis";
  return "Electrolysis";
};

// Helper function to render simulation input section
const renderSimulationInput = (
  simulationType: string,
  simulationNumber: string,
  onSimulationInputChange: (value: string) => void,
  simulationList: SimulationListItem[],
  selectedMethod: string,
  ghciMethod: string,
  getSimulationTypeFromMethodId: (methodId: string) => string
) => {
  if (simulationType !== "lca" && simulationType !== "ghci") return null;
  
  return (
    <div className="flex flex-col flex-1 min-w-0 w-full sm:w-auto">
      <label htmlFor="sim-id" className="font-semibold text-lg mb-2">Simulation:</label>
      <input
        id="sim-id"
        type="text"
        value={simulationNumber}
        onChange={(e) => onSimulationInputChange(e.target.value)}
        className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#232b36] text-gray-900 dark:text-white border border-gray-300 dark:border-[#3b4252] font-medium text-lg focus:outline-none focus:ring-2 focus:ring-green-400 transition"
        list="sim-id-list"
        placeholder="Enter name or no"
        autoComplete="off"
        disabled={getInputDisabledState(simulationType, getSimulationTypeFromMethodId(selectedMethod), ghciMethod)}
      />
      <datalist id="sim-id-list">
        {simulationList.map((sim) => (
          <option key={sim.id} value={sim.simulation_number.toString()}>
            {sim.simulation_name ? `${sim.simulation_name} (#${sim.simulation_number})` : `Simulation #${sim.simulation_number}`}
          </option>
        ))}
      </datalist>
    </div>
  );
};

// Helper function to render fetch button
const renderFetchButton = (
  simulationType: string,
  simulationId: string,
  selectedMethod: string,
  ghciMethod: string,
  loading: boolean,
  fetchResults: (id: string) => void,
  getSimulationTypeFromMethodId: (methodId: string) => string
) => {
  if (simulationType !== "lca" && simulationType !== "ghci") return null;
  
  return (
    <div className="flex flex-col justify-end w-full sm:w-auto">
      <button
        onClick={() => fetchResults(simulationId)}
        className="bg-green-500 hover:bg-green-600 text-white px-8 py-2 rounded-lg font-semibold shadow transition disabled:opacity-50 mt-4 sm:mt-6 md:mt-0 w-full sm:w-auto"
        disabled={getFetchButtonDisabledState(simulationType, simulationId, getSimulationTypeFromMethodId(selectedMethod), ghciMethod, loading)}
      >
        {loading ? "Fetching..." : "Fetch Analytics"}
      </button>
    </div>
  );
};

// LCA Analytics Component
const LCAAnalytics: React.FC<{
  results: SimulationResults | null;
  selectedMethod: string;
  activeTab: string;
  setActiveTab: (tab: "pem" | "ghci" | "ai") => void;
  showInsightsSection: boolean;
  setShowInsightsSection: (show: boolean) => void;
  aiLoading: boolean;
  aiError: string;
  parsedAiInsights: any;
  aiInsights: string;
}> = ({ results, selectedMethod, activeTab, setActiveTab, showInsightsSection, setShowInsightsSection, aiLoading, aiError, parsedAiInsights, aiInsights }) => {
  if (!results) {
    return (
      <div className="text-gray-600 dark:text-gray-400 p-4 sm:p-6">
        Select a simulation number and click <span className="font-semibold">Fetch Analytics</span>.
      </div>
    );
  }

  return (
    <>
      <div className="mb-4 sm:mb-6">
        <div className="flex flex-col sm:flex-row gap-2 border-b border-gray-200 dark:border-gray-800">
          <button
            className={`px-4 py-2 font-semibold rounded-t-lg focus:outline-none transition-colors duration-200 w-full sm:w-auto ${
              activeTab === "pem" ? "bg-white dark:bg-gray-900 text-green-600 dark:text-green-400 border-b-2 border-green-500 dark:border-green-400" : "bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400"
            }`}
            onClick={() => setActiveTab("pem")}
          >
            {simulationMethodLabels[selectedMethod] || "Simulations Analytics"}
          </button>

          <button
            className={`px-4 py-2 font-semibold rounded-t-lg focus:outline-none transition-colors duration-200 w-full sm:w-auto ${
              activeTab === "ai" ? "bg-white dark:bg-gray-900 text-purple-600 dark:text-purple-400 border-b-2 border-purple-500 dark:border-purple-400" : "bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400"
            }`}
            onClick={() => setActiveTab("ai")}
          >
            AI Insights
          </button>
        </div>
      </div>

      {activeTab === "pem" && (
        <>
          <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-gray-100">
            {analyticsTabLabels[selectedMethod] || "Simulations Analytics"}
          </h2>
          <div className="mb-4 sm:mb-6">
            {results?.simulation_name && (
              <span className="text-lg font-semibold text-blue-700 dark:text-blue-300">{results.simulation_name}</span>
            )}
            {results?.simulation_number !== undefined && (
              <span className="ml-2 text-gray-600 dark:text-gray-400">#{results.simulation_number}</span>
            )}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
            <BarChartCard
              title="Emissions by Source"
              unit="kg CO₂e/kg H₂"
              data={[
                { name: "Electricity", value: results.emission_results.electricity ?? 0, unit: "kg CO₂e/kg H₂" },
                { name: "Fugitive", value: results.emission_results.fugitive_emission ?? 0, unit: "kg CO₂e/kg H₂" },
                { name: "Water", value: results.emission_results.water_source ?? 0, unit: "kg CO₂e/kg H₂" },
                { name: embodiedPemLabels[selectedMethod] || "Embodied PEM", value: results.emission_results.embodied_pem ?? 0, unit: "kg CO₂e/kg H₂" },
                { name: "Embodied RE", value: results.emission_results.embodied_re ?? 0, unit: "kg CO₂e/kg H₂" },
              ]}
              showGrid={false}
            />
            <PieChartCard
              title="Emissions by Scope"
              unit="kg CO₂e"
              data={[
                { name: "Scope 1", value: results.emission_results.scope1 ?? 0, unit: "kg CO₂e" },
                { name: "Scope 2", value: results.emission_results.scope2 ?? 0, unit: "kg CO₂e" },
                { name: "Scope 3", value: results.emission_results.scope3 ?? 0, unit: "kg CO₂e" },
              ]}
            />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <CostAnalysisCard data={results} />
          </div>
        </>
      )}

      {activeTab === "ai" && (
        <div className="p-4 sm:p-8 rounded-2xl shadow-lg bg-white dark:bg-gray-900 mt-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-2">
            <h2 className="text-2xl font-bold text-purple-700 dark:text-purple-300">AI Insights</h2>
            <button
              onClick={() => setShowInsightsSection(!showInsightsSection)}
              className={`text-sm font-semibold px-4 py-2 rounded-lg transition-colors duration-200 w-full sm:w-auto ${
                showInsightsSection ? "bg-purple-600 text-white hover:bg-purple-700" : "bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300"
              }`}
              disabled={!results}
            >
              {showInsightsSection ? "Hide Insights" : "Show Insights"}
            </button>
          </div>

          {showInsightsSection && (
            <>
              {(() => {
                if (aiLoading) {
                  return (
                    <div className="text-gray-500 dark:text-gray-400 animate-pulse text-center p-4 sm:p-8">Generating insights...</div>
                  );
                }
                if (aiError) {
                  return (
                    <div className="text-red-600 dark:text-red-400 p-4 sm:p-8 text-center">{aiError}</div>
                  );
                }
                if (parsedAiInsights) {
                  return (
                <div className="space-y-4 sm:space-y-6">
                  <div className="p-3 sm:p-4 rounded-xl bg-gray-50 dark:bg-gray-800">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">Summary</h3>
                    <p className="text-gray-800 dark:text-gray-200">{parsedAiInsights.summary}</p>
                  </div>

                  <div className="p-3 sm:p-4 rounded-xl bg-gray-50 dark:bg-gray-800">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">Key Findings</h3>
                    <ul className="list-disc pl-6 text-gray-800 dark:text-gray-200">
                      {(parsedAiInsights.key_findings || []).map((f: string, idx: number) => (
                        <li key={`${f}-${idx}`}>{f}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 sm:p-4 rounded-xl bg-gray-50 dark:bg-gray-800">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">Recommendations</h3>
                    <ul className="list-disc pl-6 text-gray-800 dark:text-gray-200">
                      {(parsedAiInsights.recommendations || []).map((r: string, idx: number) => (
                        <li key={`${r}-${idx}`}>{r}</li>
                      ))}
                    </ul>
                  </div>
                  </div>
                );
                }
                return (
                  <div className="text-gray-900 dark:text-gray-100 whitespace-pre-line p-4 sm:p-8">
                    {aiInsights ? <pre className="p-3 sm:p-4 rounded-lg bg-gray-100 dark:bg-gray-800 overflow-x-auto text-sm">{aiInsights}</pre> : <div className="text-gray-500">No insights available.</div>}
                  </div>
                );
              })()}
            </>
          )}
        </div>
      )}
    </>
  );
};

const Analytics: React.FC = () => {
  const { simulationId: paramId } = useParams(); // if route has id param
  const { methodOptions, loading: methodsLoading, productionMethods } = useProductionMethods();
  const navigate = useNavigate();
  const [simulationId, setSimulationId] = useState<string>(""); // hidden PK used for API calls
  
  // Helper function to get simulation_type from method ID
  const getSimulationTypeFromMethodId = (methodId: string) => {
    const method = productionMethods.find(m => m.id.toString() === methodId);
    return method?.simulation_type || methodId; // fallback to methodId for backward compatibility
  };
  const [simulationNumber, setSimulationNumber] = useState<string>(""); // visible to user, only simulation_number allowed
  const [results, setResults] = useState<SimulationResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"pem" | "ghci" | "ai">("pem");
  const [aiInsights, setAiInsights] = useState<string>("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string>("");
  const [selectedMethod, setSelectedMethod] = useState<string>("");
  const [simulationList, setSimulationList] = useState<SimulationListItem[]>([]);
  const [showInsightsSection, setShowInsightsSection] = useState(false);
  const [simulationType, setSimulationType] = useState<string>("");
  const [ghciMethod, setGhciMethod] = useState<string>("");

  // Fetch the simulation list for chosen method
  useEffect(() => {
    const fetchSimulations = async () => {
      const token = localStorage.getItem("access_token");
      try {
        const url = getApiUrl(getSimulationTypeFromMethodId(selectedMethod), simulationType, ghciMethod);
        
        if (!url) {
          setSimulationList([]);
          return;
        }

        const res = await axios.get(url, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const rawData = res.data || [];
        const items = normalizeSimulationData(rawData, simulationType, ghciMethod);
        const uniqueItems = deduplicateItems(items);

        setSimulationList(uniqueItems);

        // If paramId present (route param an id), try to resolve its simulation_number into input
        if (paramId) {
          const match = items.find((it) => it.id === paramId);
          if (match) {
            setSimulationId(match.id);
            setSimulationNumber(match.simulation_number.toString());
          }
        }
      } catch (error) {
        console.error("Failed to fetch simulation list", error);
        setSimulationList([]);
      }
    };

    fetchSimulations();
    // Clear selection if method changes
    setSimulationId("");
    setSimulationNumber("");
    setResults(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMethod, simulationType, ghciMethod, paramId]);

  // Helper: fetch results by id
  const fetchResults = async (id: string) => {
    if (!id?.trim()) {
      alert("Please select a valid Simulation Number from the list.");
      return;
    }
    const normalizedMethod = getSimulationTypeFromMethodId(selectedMethod);
    if (simulationType === "lca" && isSolidOxideSelection(normalizedMethod)) {
      navigate(`/dashboard/analytics/solid-oxide/${id}`);
      return;
    }
    setLoading(true);
    setAiInsights("");
    setShowInsightsSection(false);
    try {
      const url = getResultsUrl(normalizedMethod, simulationType, ghciMethod, id);
      const token = localStorage.getItem("access_token");
      const res = await axios.get(url, { headers: { Authorization: `Bearer ${token}` } });
      setResults(res.data);
      // fetch AI insights in background (optional)
      fetchAIInsights(res.data);
    } catch (error) {
      console.error("Failed to fetch results", error);
      setResults(null);
      alert("Failed to load analytics for the selected simulation.");
    } finally {
      setLoading(false);
    }
  };

  // If simulationId (hidden) changes — fetch automatically (optional) or allow user to click button.
  // We will NOT auto-fetch here; user uses Fetch Analytics button. But keep effect if paramId present:
  useEffect(() => {
    if (paramId && simulationId) {
      fetchResults(simulationId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramId, simulationId]);

  const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY ?? "";

  const fetchAIInsights = async (results: SimulationResults) => {
    setAiLoading(true);
    setAiInsights("");
    setAiError("");
    try {
      // Example prompt; adjust for your AI pipeline / provider
      const prompt = `
You are an expert in hydrogen production and emissions analytics. Analyze the following simulation results and provide a concise JSON response.

Simulation Results:
${JSON.stringify(results, null, 2)}

Respond with a JSON object containing: summary, key_findings (array), recommendations (array).
`;
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        }
      );

      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || JSON.stringify({ summary: "No insights." });
      setAiInsights(text);
    } catch (err) {
      console.error("AI insights fetch failed", err);
      setAiError("Failed to fetch AI insights.");
    } finally {
      setAiLoading(false);
    }
  };

  const parsedAiInsights = useMemo(() => {
    if (!aiInsights) return null;
    try {
      // Try to extract JSON fenced block or plain JSON
      const jsonRegex = /```(?:json)?\s*([\s\S]*?)\s*```/;
      const jsonMatch = jsonRegex.exec(aiInsights);
      const jsonString = jsonMatch ? jsonMatch[1] : aiInsights;
      return JSON.parse(jsonString);
    } catch (e) {
      console.warn('Failed to parse AI insights JSON:', e);
      // Not parseable JSON — return null and keep raw text available
      return null;
    }
  }, [aiInsights]);

  // Input onChange handler: user may type simulation number or name. If typed value matches a simulation_number or simulation_name in list,
  // update hidden simulationId accordingly. Otherwise clear simulationId.
  const onSimulationInputChange = (value: string) => {
    handleSimulationInputChange(value, simulationList, setSimulationId, setSimulationNumber);
  };

  return (
    <div className="pt-2 sm:pt-6 min-h-screen transition-colors duration-300 bg-transparent ml-4 mr-4">
      <div className="w-full mt-1 sm:mt-4">
        {/* Input Card */}
        <div className="p-3 sm:p-8 rounded-2xl shadow-lg text-gray-900 dark:text-gray-100 bg-white/40 dark:bg-black/10 backdrop-blur-sm border-transparent-200 dark:border-transparent shadow-lg hover:shadow-[0_0_30px_rgba(46,175,125,0.5)] transition-transform mb-6 sm:mb-10">
          <h1 className="text-2xl font-bold mb-6 text-[#02353C] dark:text-white">Analytics</h1>
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-end gap-3 sm:gap-6">
            {/* Simulation Type Dropdown */}
            <div className="flex flex-col flex-1 min-w-0 w-full sm:w-auto">
              <label htmlFor="simulation-type" className="font-semibold text-lg mb-2">Simulation Type:</label>
              <CustomDropdown options={SIMULATION_TYPES} value={simulationType || ""} onChange={setSimulationType} placeholder="Select Simulation Type" />
            </div>

            {/* If GHCI, show methodology dropdown */}
            {simulationType === "ghci" && (
              <div className="flex flex-col flex-1 min-w-0 w-full sm:w-auto">
                <label htmlFor="ghci-methodology" className="font-semibold text-lg mb-2">Methodology:</label>
                <CustomDropdown options={LEGACY_GHCI_METHODS} value={ghciMethod} onChange={setGhciMethod} placeholder="Select Methodology" />
              </div>
            )}

            {/* Simulation Method Dropdown (for LCA and Cost Analysis) */}
            {(simulationType === "lca" || simulationType === "cost") && (
              <div className="flex flex-col flex-1 min-w-0 w-full sm:w-auto">
                <label htmlFor="simulation-method" className="font-semibold text-lg mb-2">Simulation Method:</label>
                <CustomDropdown options={methodOptions} value={selectedMethod} onChange={(v) => setSelectedMethod(v)} placeholder={methodsLoading ? "Loading methods..." : "Select Simulation Method"} />
              </div>
            )}

            {/* Simulation Input (for LCA and GHCI) */}
            {renderSimulationInput(simulationType, simulationNumber, onSimulationInputChange, simulationList, selectedMethod, ghciMethod, getSimulationTypeFromMethodId)}

            {/* Fetch Button (for LCA and GHCI) */}
            {renderFetchButton(simulationType, simulationId, selectedMethod, ghciMethod, loading, fetchResults, getSimulationTypeFromMethodId)}
          </div>
        </div>

        {/* Loading */}
  {loading && <p className="animate-pulse text-gray-700 dark:text-gray-300 p-4 sm:p-6">Loading analytics...</p>}

        {/* Results */}
        {/* LCA Analytics */}
        {simulationType === "lca" && (
          <LCAAnalytics
            results={results}
            selectedMethod={getSimulationTypeFromMethodId(selectedMethod)}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            showInsightsSection={showInsightsSection}
            setShowInsightsSection={setShowInsightsSection}
            aiLoading={aiLoading}
            aiError={aiError}
            parsedAiInsights={parsedAiInsights}
            aiInsights={aiInsights}
          />
        )}


        {/* Cost Analysis Section */}
        {simulationType === "cost" && (
          <div className="p-4 sm:p-8 rounded-2xl shadow-lg bg-white dark:bg-gray-900 mt-4">
            <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100 text-center">Cost Analysis</h2>
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-end gap-3 sm:gap-6 justify-center mb-6 sm:mb-8">
              <div className="flex flex-col min-w-0 w-full sm:w-auto">
                <label htmlFor="cost-sim-id" className="font-semibold text-lg mb-2">Simulation Number:</label>
                <input
                  id="cost-sim-id"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={simulationNumber}
                  onChange={(e) => onSimulationInputChange(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#232b36] text-gray-900 dark:text-white border border-gray-300 dark:border-[#3b4252] font-medium text-lg focus:outline-none focus:ring-2 focus:ring-green-400 transition"
                  list="sim-id-list"
                  placeholder="Type or select Simulation Number"
                  autoComplete="off"
                />
                <datalist id="sim-id-list">
                  {simulationList.map((sim) => (
                    <option key={sim.id} value={sim.simulation_number.toString()}>
                      {`Simulation #${sim.simulation_number}`}
                    </option>
                  ))}
                </datalist>
              </div>
              <div className="flex flex-col justify-end w-full sm:w-auto">
                <button
                  onClick={() => fetchResults(simulationId)}
                  className="bg-green-500 hover:bg-green-600 text-white px-8 py-2 rounded-lg font-semibold shadow transition disabled:opacity-50 mt-4 sm:mt-6 md:mt-0 w-full sm:w-auto"
                  disabled={!simulationId || loading}
                >
                  {loading ? "Fetching..." : "Fetch Cost Analysis"}
                </button>
              </div>
            </div>
            {/* Placeholder analytics for cost analysis */}
            <div className="mt-6 sm:mt-8 text-gray-400 italic text-center">(Placeholder: Cost analysis will appear here.)</div>
          </div>
        )}

        {/* GHCI Analytics */}
        {simulationType === "ghci" && (
          <div className="p-4 sm:p-8 rounded-2xl shadow-lg bg-white dark:bg-transparent mt-4">
            <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">GHCI Analytics</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-2">Methodology: <span className="font-semibold">{getMethodologyDisplayName(ghciMethod)}</span></p>
            
            {results ? (
              <>
                {/* Simulation name and number display */}
                <div className="mb-4 sm:mb-6">
                  {results?.name && (
                    <span className="text-lg font-semibold text-blue-700 dark:text-blue-300">{results.name}</span>
                  )}
                  {results?.simulation_number !== undefined && (
                    <span className="ml-2 text-gray-600 dark:text-gray-400">#{results.simulation_number}</span>
                  )}
                </div>

                {/* Charts and Analytics */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
                  <BarChartCard
                    title="Emissions by Source"
                    unit="kg CO₂e/kg H₂"
                    data={[
                      { name: "Grid Emission", value: results.grid_emission ?? 0, unit: "kg CO₂e/kg H₂" },
                      { name: "Electricity", value: results.electricity_emission ?? 0, unit: "kg CO₂e/kg H₂" },
                      { name: "Material", value: results.material_emission ?? 0, unit: "kg CO₂e/kg H₂" },
                      { name: "Feed Stock", value: results.feed_stock_emission ?? 0, unit: "kg CO₂e/kg H₂" },
                      { name: "Coproduct", value: results.coproduct_emission ?? 0, unit: "kg CO₂e/kg H₂" },
                    ]}
                    showGrid={false}
                  />
                  <PieChartCard
                    title="Total Emissions Breakdown"
                    unit="kg CO₂e"
                    data={[
                      { name: "Total Emission", value: results.total_emission ?? 0, unit: "kg CO₂e" },
                      { name: "Annual Emission", value: results.total_annual_emission ?? 0, unit: "kg CO₂e" },
                    ]}
                  />
                </div>

                {/* GHCI Eligibility Status */}
                <div className="mb-6">
                  <div className={`p-4 rounded-lg shadow ${(results.total_emission || 0) > 2 ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800' : 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'}`}>
                    <div className="flex items-center">
                      <div className={`w-4 h-4 rounded-full mr-3 ${(results.total_emission || 0) > 2 ? 'bg-red-500' : 'bg-green-500'}`}></div>
                      <div>
                        <h3 className={`font-semibold text-lg ${(results.total_emission || 0) > 2 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                          {(results.total_emission || 0) > 2 ? 'Not Eligible' : 'Eligible'}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Total Emission: {results.total_emission?.toFixed(2) || "0"} kg CO₂e/kg H₂ 
                          {(results.total_emission || 0) > 2 ? ' (Threshold: ≤2 kg CO₂e/kg H₂)' : ' (Within threshold)'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Key Metrics Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                  <div className="bg-green-50 dark:bg-gray-800 p-4 rounded-lg shadow">
                    <h3 className="font-semibold text-green-600 dark:text-green-400 mb-2">Total Annual Emission</h3>
                    <p className="text-2xl font-bold">{results.total_annual_emission?.toFixed(2) || "0"} kg CO₂e</p>
                  </div>
                  <div className="bg-blue-50 dark:bg-gray-800 p-4 rounded-lg shadow">
                    <h3 className="font-semibold text-blue-600 dark:text-blue-400 mb-2">Total Emission</h3>
                    <p className="text-2xl font-bold">{results.total_emission?.toFixed(2) || "0"} kg CO₂e/kg H₂</p>
                  </div>
                  <div className="bg-purple-50 dark:bg-gray-800 p-4 rounded-lg shadow">
                    <h3 className="font-semibold text-purple-600 dark:text-purple-400 mb-2">Electricity Emission</h3>
                    <p className="text-2xl font-bold">{results.electricity_emission?.toFixed(2) || "0"} kg CO₂e/kg H₂</p>
                  </div>
                </div>

                {/* Additional Metrics for Solid Oxide */}
                {ghciMethod === "solid_oxide" && results.steam_emission && (
                  <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                    <div className="bg-orange-50 dark:bg-gray-800 p-4 rounded-lg shadow">
                      <h3 className="font-semibold text-orange-600 dark:text-orange-400 mb-2">Steam Emission</h3>
                      <p className="text-2xl font-bold">{results.steam_emission?.toFixed(2) || "0"} kg CO₂e/kg H₂</p>
                    </div>
                    <div className="bg-teal-50 dark:bg-gray-800 p-4 rounded-lg shadow">
                      <h3 className="font-semibold text-teal-600 dark:text-teal-400 mb-2">Total Energy Output</h3>
                      <p className="text-2xl font-bold">{results.total_energy_output?.toFixed(2) || "0"} kWh</p>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-gray-600 dark:text-gray-400 p-4 sm:p-6">
                Select a simulation number and click <span className="font-semibold">Fetch Analytics</span>.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Analytics;
