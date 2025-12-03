import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import { BarChartCard, PieChartCard as AnalyticsPieChartCard } from "./Analytics";

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL ?? "";

type SimulationListItem = {
  id: string;
  simulation_number: number;
  simulation_name?: string;
};

type SolidOxideEmissionResults = {
  water_emission?: number;
  electricity_emission?: number;
  thermal_emission?: number;
  embodied_solid_oxide?: number;
  embodied_re?: number;
  scope1?: number;
  scope2?: number;
  scope3?: number;
  total_emission_per_kg?: number;
  total_annual_emission?: number;
};

const normalizeSimulationList = (payload: any[]): SimulationListItem[] => {
  const seen = new Set<string>();
  return payload
    .map((item) => ({
      id: String(item.id ?? item.pk ?? ""),
      simulation_number: Number(item.simulation_number ?? item.simulation_no ?? item.number ?? 0),
      simulation_name: item.name ?? item.simulation_name ?? "",
    }))
    .filter((item) => {
      if (!item.id || Number.isNaN(item.simulation_number)) {
        return false;
      }
      if (seen.has(item.id)) {
        return false;
      }
      seen.add(item.id);
      return true;
    });
};

const getEmissionPayload = (results: any): SolidOxideEmissionResults | null => {
  if (!results) return null;
  if (results.emission_results) return results.emission_results;
  if (results.emissionResults) return results.emissionResults;
  return results;
};

const SolidOxideAnalytics = () => {
  const { simulationId: routeSimulationId } = useParams<{ simulationId?: string }>();
  const navigate = useNavigate();

  const [simulationList, setSimulationList] = useState<SimulationListItem[]>([]);
  const [simulationId, setSimulationId] = useState<string>(routeSimulationId ?? "");
  const [simulationNumber, setSimulationNumber] = useState<string>("");
  const [results, setResults] = useState<any>(null);
  const [listLoading, setListLoading] = useState(false);
  const [loadingResults, setLoadingResults] = useState(false);
  const [error, setError] = useState<string>("");

  // Fetch Solid Oxide simulation list once
  useEffect(() => {
    const fetchSimulations = async () => {
      try {
        setListLoading(true);
        const token = localStorage.getItem("access_token");
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const response = await axios.get(`${apiBaseUrl}/SolidOxidesimulation/list/`, {
          headers,
        });
        setSimulationList(normalizeSimulationList(response.data || []));
      } catch (err) {
        console.error("Failed to fetch Solid Oxide simulations", err);
        setSimulationList([]);
        setError("Unable to load Solid Oxide simulations.");
      } finally {
        setListLoading(false);
      }
    };

    fetchSimulations();
  }, []);

  // Keep simulation number in sync when the id changes (datalist UX)
  useEffect(() => {
    if (!simulationId) {
      setSimulationNumber("");
      return;
    }
    const selected = simulationList.find((sim) => sim.id === simulationId);
    if (selected) {
      setSimulationNumber(String(selected.simulation_number));
    }
  }, [simulationId, simulationList]);

  // Auto-fetch when navigating directly via route param
  useEffect(() => {
    if (routeSimulationId) {
      setSimulationId(routeSimulationId);
      fetchResults(routeSimulationId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeSimulationId]);

  const handleSimulationInputChange = (value: string) => {
    const trimmed = value.trim();
    setSimulationNumber(trimmed);
    const match = simulationList.find((sim) =>
      sim.simulation_number.toString() === trimmed ||
      (sim.simulation_name && sim.simulation_name.toLowerCase() === trimmed.toLowerCase())
    );
    setSimulationId(match ? match.id : "");
  };

  const fetchResults = async (id: string) => {
    if (!id) return;
    try {
      setLoadingResults(true);
      setError("");
      const token = localStorage.getItem("access_token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const response = await axios.get(`${apiBaseUrl}/SolidOxidesimulation/results/${id}/`, {
        headers,
      });
      setResults(response.data);
      navigate(`/dashboard/analytics/solid-oxide/${id}`, { replace: false });
    } catch (err) {
      console.error("Failed to load Solid Oxide analytics", err);
      setResults(null);
      setError("Unable to load analytics for the selected simulation.");
    } finally {
      setLoadingResults(false);
    }
  };

  const emissionResults = useMemo(() => getEmissionPayload(results), [results]);

  const formatValue = (value?: number | null, fractionDigits = 2) => {
    if (value === null || value === undefined) return "N/A";
    const numeric = Number(value);
    if (Number.isNaN(numeric)) return "N/A";
    return numeric.toFixed(fractionDigits);
  };

  const sourceData = useMemo(() => (
    emissionResults
      ? [
          { name: "Water", value: emissionResults.water_emission ?? 0, unit: "kg CO₂e/kg H₂" },
          { name: "Electricity", value: emissionResults.electricity_emission ?? 0, unit: "kg CO₂e/kg H₂" },
          { name: "Thermal", value: emissionResults.thermal_emission ?? 0, unit: "kg CO₂e/kg H₂" },
          { name: "Embodied SOEC", value: emissionResults.embodied_solid_oxide ?? 0, unit: "kg CO₂e/kg H₂" },
          { name: "Embodied RE", value: emissionResults.embodied_re ?? 0, unit: "kg CO₂e/kg H₂" },
        ]
      : []
  ), [emissionResults]);

  const scopeData = useMemo(() => (
    emissionResults
      ? [
          { name: "Scope 1", value: emissionResults.scope1 ?? 0, unit: "kg CO₂e" },
          { name: "Scope 2", value: emissionResults.scope2 ?? 0, unit: "kg CO₂e" },
          { name: "Scope 3", value: emissionResults.scope3 ?? 0, unit: "kg CO₂e" },
        ]
      : []
  ), [emissionResults]);

  const summaryCards = useMemo(() => ([
    {
      label: "Total Emission per kg H₂",
      value: formatValue(emissionResults?.total_emission_per_kg),
      unit: "kg CO₂e/kg H₂",
    },
    {
      label: "Total Annual Emission",
      value: formatValue(emissionResults?.total_annual_emission),
      unit: "kg CO₂e",
    },
    {
      label: "Scope 1 Contribution",
      value: formatValue(emissionResults?.scope1),
      unit: "kg CO₂e",
    },
  ]), [emissionResults]);

  return (
    <div className="pt-2 sm:pt-6 min-h-screen transition-colors duration-300 bg-transparent ml-4 mr-4">
      <div className="w-full mt-1 sm:mt-4">
        <div className="p-3 sm:p-8 rounded-2xl shadow-lg text-gray-900 dark:text-gray-100 bg-white/40 dark:bg-black/10 backdrop-blur-sm border-transparent-200 dark:border-transparent mb-6 sm:mb-10">
          <h1 className="text-2xl font-bold mb-6 text-[#02353C] dark:text-white">Solid Oxide Analytics</h1>
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-end gap-3 sm:gap-6">
            <div className="flex flex-col flex-1 min-w-0 w-full sm:w-auto">
              <label htmlFor="solid-oxide-sim" className="font-semibold text-lg mb-2">Simulation:</label>
              <input
                id="solid-oxide-sim"
                type="text"
                value={simulationNumber}
                onChange={(e) => handleSimulationInputChange(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#232b36] text-gray-900 dark:text-white border border-gray-300 dark:border-[#3b4252] font-medium text-lg focus:outline-none focus:ring-2 focus:ring-green-400 transition"
                list="solid-oxide-sim-list"
                placeholder={listLoading ? "Loading simulations..." : "Enter simulation number or name"}
                autoComplete="off"
                disabled={listLoading}
              />
              <datalist id="solid-oxide-sim-list">
                {simulationList.map((sim) => (
                  <option key={sim.id} value={sim.simulation_number.toString()}>
                    {sim.simulation_name ? `${sim.simulation_name} (#${sim.simulation_number})` : `Simulation #${sim.simulation_number}`}
                  </option>
                ))}
              </datalist>
            </div>

            <div className="flex flex-col justify-end w-full sm:w-auto">
              <button
                onClick={() => fetchResults(simulationId)}
                className="bg-green-500 hover:bg-green-600 text-white px-8 py-3 rounded-lg font-semibold shadow transition disabled:opacity-50 mt-4 sm:mt-6 md:mt-0 w-full sm:w-auto"
                disabled={!simulationId || loadingResults}
              >
                {loadingResults ? "Fetching..." : "Fetch Analytics"}
              </button>
            </div>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-4">
            Choose any Solid Oxide simulation to view source and scope level emissions with the same layout used for PEM and Alkaline analytics.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800">
            {error}
          </div>
        )}

        {loadingResults && !results && (
          <p className="animate-pulse text-gray-700 dark:text-gray-300 p-4 sm:p-6">Loading analytics...</p>
        )}

        {results && emissionResults && (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
                {results.simulation_name || results.name || "Solid Oxide Simulation"}
              </h2>
              {results.simulation_number && (
                <p className="text-gray-600 dark:text-gray-400">Simulation #{results.simulation_number}</p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {summaryCards.map((card) => (
                <div key={card.label} className="bg-white dark:bg-gray-900 rounded-2xl border border-green-100 dark:border-green-900 p-6 shadow-sm">
                  <span className="text-gray-500 dark:text-gray-400 text-base mb-2 block">{card.label}</span>
                  <span className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                    {card.value}
                  </span>
                  <span className="text-gray-500 dark:text-gray-400 text-sm block mt-2">{card.unit}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              <BarChartCard title="Emissions by Source" unit="kg CO₂e/kg H₂" data={sourceData} showGrid />
              <AnalyticsPieChartCard title="Emissions by Scope" unit="kg CO₂e" data={scopeData} />
            </div>

            <div className="p-4 sm:p-6 rounded-2xl shadow-lg bg-white dark:bg-gray-900">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Emission Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { label: "Water Emission", value: emissionResults.water_emission, unit: "kg CO₂e/kg H₂" },
                  { label: "Electricity Emission", value: emissionResults.electricity_emission, unit: "kg CO₂e/kg H₂" },
                  { label: "Thermal Emission", value: emissionResults.thermal_emission, unit: "kg CO₂e/kg H₂" },
                  { label: "Embodied (SOEC)", value: emissionResults.embodied_solid_oxide, unit: "kg CO₂e/kg H₂" },
                  { label: "Embodied (RE)", value: emissionResults.embodied_re, unit: "kg CO₂e/kg H₂" },
                  { label: "Scope 1", value: emissionResults.scope1, unit: "kg CO₂e" },
                  { label: "Scope 2", value: emissionResults.scope2, unit: "kg CO₂e" },
                  { label: "Scope 3", value: emissionResults.scope3, unit: "kg CO₂e" },
                ].map((row) => (
                  <div key={row.label} className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4">
                    <p className="text-sm text-gray-500 dark:text-gray-400">{row.label}</p>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
                      {formatValue(row.value)}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{row.unit}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SolidOxideAnalytics;
