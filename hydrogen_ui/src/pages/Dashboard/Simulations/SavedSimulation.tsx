import { useEffect, useState } from "react";
import CustomDropdown from "../../../components/CustomDropdown";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useProductionMethods } from "../../../hooks/useProductionMethods";

interface SimulationSummary {
  id: string;
  simulation_number: number;
  created_at: string;
  total_emission: number;
  name?: string;
}

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;


const SavedSimulations = () => {
  const { loading: methodsLoading, productionMethods } = useProductionMethods();
  // Also fetch all methods including cost analysis ones so we can show cost-specific methods when needed
  const { productionMethods: allProductionMethods } = useProductionMethods(undefined, true);
  const [simulationId, setSimulationId] = useState<string>("");
  const [selectedMethod, setSelectedMethod] = useState<string>("");
  const [simulationType, setSimulationType] = useState<string>("");
  const [simulationList, setSimulationList] = useState<SimulationSummary[]>([]);
  const navigate = useNavigate();

  // Helper function to get simulation_type from method ID
  const getSimulationTypeFromMethodId = (methodId: string) => {
    // Look in allProductionMethods first (includes cost analysis methods), then fallback to productionMethods
    const method = (allProductionMethods || []).find((m: any) => m.id.toString() === methodId) || productionMethods.find((m: any) => m.id.toString() === methodId);
    if (!method) return methodId;

    const normalizeSimulationType = (simTypeRaw: string): string | null => {
      if (!simTypeRaw) return null;
      const s = simTypeRaw.toLowerCase();
      if (s.includes('pem')) return 'pem';
      if (s.includes('alkaline')) return 'alkaline';
      if (s.includes('solid')) return 'solid_oxide';
      if (s.includes('biomass')) return 'biomass';
      if (!s.includes('cost')) return s;
      return null;
    };

    const inferFromName = (nameRaw: string): string | null => {
      if (!nameRaw) return null;
      const n = nameRaw.toLowerCase();
      if (n.includes('pem')) return 'pem';
      if (n.includes('alkaline')) return 'alkaline';
      if (n.includes('solid')) return 'solid_oxide';
      if (n.includes('biomass')) return 'biomass';
      return null;
    };

    const simTypeRaw = (method.simulation_type || '').toString();
    const normalized = normalizeSimulationType(simTypeRaw);
    if (normalized) return normalized;

    const name = (method.name || '').toString();
    const inferred = inferFromName(name);
    if (inferred) return inferred;

    // fallback to methodId if nothing matched
    return methodId;
  };

  // Helper function to remove duplicates
  const removeDuplicatesById = (data: any[]) => {
    const seen = new Set();
    return data.filter(item => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  };

  // Generic fetch helper that includes the auth header
  const fetchUrl = async (url: string, token?: string) => {
    const headers: any = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await axios.get(url, { headers });
    return res.data || [];
  };

  // Fetch helpers split out to reduce cognitive complexity in the main effect
  const fetchForLCA = async (token?: string) => {
    const [pemList, alkalineList, solidList] = await Promise.all([
      fetchUrl(`${apiBaseUrl}/pemsimulation/list/`, token),
      fetchUrl(`${apiBaseUrl}/alkalinesimulation/list/`, token),
      fetchUrl(`${apiBaseUrl}/SolidOxidesimulation/list/`, token),
    ]);
    return [...(pemList || []), ...(alkalineList || []), ...(solidList || [])];
  };

  const fetchForGHCI = async (token?: string) => {
    return await fetchUrl(`${apiBaseUrl}/ghcisimulations/simulation/list/?page_size=1000`, token);
  };

  const fetchGhciFilteredByType = async (type: string, token?: string) => {
    const list = await fetchForGHCI(token);
    return (list || []).filter((sim: any) => sim.simulation_type === type);
  };

  const fetchForBaseType = async (baseType: string, token?: string) => {
    if (baseType === 'pem') return await fetchUrl(`${apiBaseUrl}/pemsimulation/list/`, token);
    if (baseType === 'alkaline') return await fetchUrl(`${apiBaseUrl}/alkalinesimulation/list/`, token);
    if (baseType === 'solid_oxide') return await fetchUrl(`${apiBaseUrl}/SolidOxidesimulation/list/`, token);
    // For other base types, use GHCI list and filter by simulation_type
    return await fetchGhciFilteredByType(baseType, token);
  };

  // Static cost analysis simulation methods
  const costAnalysisMethodOptions = [
    { value: "CostAnalysisPEM", label: "PEM Electrolysis" },
    { value: "CostAnalysisAlkaline", label: "Alkaline Electrolysis" },
    { value: "CostAnalysisSolidOxide", label: "Solid Oxide Electrolysis" },
    { value: "CostAnalysisBiomass", label: "Biomass" },
  ];

  // Fetch cost analysis simulations by simulation_type
  const fetchForCostAnalysis = async (selectedMethodType?: string, token?: string) => {
    const list = await fetchUrl(`${apiBaseUrl}/costanalysis/simulation/`, token);
    console.log('CostAnalysis API response:', list);
    if (selectedMethodType) {
      return (list || []).filter((sim: any) => {
        const simType = sim.simulation_type;
        return simType === selectedMethodType;
      });
    }
    return list || [];
  };

  // Helper function to navigate to results
  const navigateToResults = (method: string, id: string) => {
    if (simulationType === 'cost_analysis') {
      navigate(`/dashboard/simulations/cost-analysis/results/${id}`);
      return;
    }
    const resolvedSimulationType = getSimulationTypeFromMethodId(method);
    const routeSegmentMap: Record<string, string> = {
      solid_oxide: "SolidOxide",
      pem: "pem",
      alkaline: "alkaline",
      biomass: "biomass",
    };
    const routeSegment = routeSegmentMap[resolvedSimulationType] || resolvedSimulationType;
    if (method === "ghci-pem") {
      navigate(`/dashboard/simulations/ghci-pem-results/${id}`);
    } else if (method === "ghci-alkaline") {
      navigate(`/dashboard/simulations/ghci-alkaline-results/${id}`);
    } else if (method === "ghci-solid_oxide") {
      navigate(`/dashboard/simulations/ghci-solid_oxide-results/${id}`);
    } else {
      navigate(`/dashboard/simulations/${routeSegment}/results/${id}`);
    }
  };

  // Add GHCI methods to the options
  const ghciMethodOptions = [
    { value: "ghci-pem", label: "GHCI PEM Electrolysis" },
    { value: "ghci-alkaline", label: "GHCI Alkaline Electrolysis" },
    { value: "ghci-solid_oxide", label: "GHCI Solid Oxide Electrolysis" },
  ];

  // Identify true Cost Analysis methods (backend-created)

  // Compute method options shown based on selected simulation type
  const methodOptionsForType = (() => {
    if (!simulationType) return [];
    if (simulationType === "ghci") return ghciMethodOptions;
    if (simulationType === "lca") {
      const filtered = (productionMethods || []).filter((m: any) => {
        const name = (m.name || '').toLowerCase();
        const simType = (m.simulation_type || '').toString().toLowerCase();
        // Exclude methods that appear to be cost-analysis methods
        if (name.includes('cost')) return false;
        if (simType.includes('cost')) return false;
        return true;
      }).map((m: any) => ({ value: m.id.toString(), label: m.name || m.display_name || `Method ${m.id}` }));
      return filtered;
    }
    if (simulationType === "cost_analysis") {
      return costAnalysisMethodOptions;
    }
    // For other explicit simulation types filter productionMethods by simulation_type
    const filtered = productionMethods
      .filter((m: any) => m.simulation_type === simulationType)
      .map((m: any) => ({ value: m.id.toString(), label: m.name || m.display_name || `Method ${m.id}` }));
    return filtered;
  })();

  // Compute 5 most recent simulations for the selected method
  const recentSimulations = simulationList
    .slice()
    .sort((a: SimulationSummary, b: SimulationSummary) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5);

  // UI helper values for disabled state and placeholders
  let methodPlaceholder = "Simulation Method";
  if (methodsLoading) methodPlaceholder = "Loading methods...";
  if (!simulationType) methodPlaceholder = "Select Simulation Type first";

  let recentPlaceholder = 'Select Recent Simulation';
  if (!simulationType) recentPlaceholder = 'Select Simulation Type first';
  else if (recentSimulations.length === 0) recentPlaceholder = 'No recent simulations';

  const recentClassName = (!simulationType || recentSimulations.length === 0) ? 'opacity-60 cursor-not-allowed' : '';


  useEffect(() => {
    const fetchSimulations = async () => {
      const token = localStorage.getItem("access_token");
      try {
        // Determine effective type.
        let effectiveType = "";
        if (simulationType === "lca") {
          effectiveType = selectedMethod ? getSimulationTypeFromMethodId(selectedMethod) : "lca";
        } else if (simulationType === "cost_analysis") {
          effectiveType = "cost_analysis";
        } else {
          effectiveType = simulationType || (selectedMethod ? getSimulationTypeFromMethodId(selectedMethod) : "");
        }

        if (!effectiveType) {
          setSimulationList([]);
          return;
        }

        let data: any[] = [];

        if (effectiveType === "lca") {
          data = await fetchForLCA(token || undefined);
        } else if (effectiveType === "ghci") {
          data = await fetchForGHCI(token || undefined);
        } else if (effectiveType === "cost_analysis") {
          data = await fetchForCostAnalysis(selectedMethod || undefined, token || undefined);
        } else if (effectiveType === "pem" || effectiveType === "alkaline" || effectiveType === "solid_oxide") {
          data = await fetchForBaseType(effectiveType, token || undefined);
        } else {
          // fallback: fetch GHCI and filter by effectiveType
          data = await fetchGhciFilteredByType(effectiveType, token || undefined);
        }

        // If a specific GHCI method is selected (ghci-pem etc.), further filter
        if (selectedMethod?.startsWith("ghci-")) {
          const ghciType = selectedMethod.replace("ghci-", "");
          data = (data || []).filter((sim: any) => sim.simulation_type === ghciType);
        }

        // Remove duplicates based on id
        const uniqueData = removeDuplicatesById(data || []);

        setSimulationList(uniqueData);
      } catch (err) {
        console.error("Error fetching simulations:", err);
        setSimulationList([]);
      }
    };
    fetchSimulations();
  }, [selectedMethod, simulationType]);

  // When simulationType changes, set a sensible default selectedMethod
  useEffect(() => {
    if (simulationType === "ghci") {
      // default to GHCI PEM
      setSelectedMethod(prev => prev?.startsWith("ghci-") ? prev : "ghci-pem");
    } else if (simulationType) {
      // pick first method option for that type if available
      const first = methodOptionsForType[0];
      if (first) setSelectedMethod(first.value);
    } else {
      // simulationType cleared -> clear dependent selections
      setSelectedMethod("");
      setSimulationList([]);
      setSimulationId("");
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simulationType]);

  useEffect(() => {
    setSimulationId(""); // Reset ID when method changes
  }, [selectedMethod]);

  // Helper function to find ID by simulation number
  const findIdBySimNumber = (simNumber: number): string => {
    const matchedSim = simulationList.find(sim => sim.simulation_number === simNumber);
    return matchedSim ? matchedSim.id : "";
  };

  // (removed unused helper findSimNumberById)

  return (
    <div className="p-3 sm:p-8 rounded-2xl shadow-lg text-gray-900 dark:text-gray-100 bg-white/40 dark:bg-black/10 backdrop-blur-sm border-transparent-200 dark:border-transparent shadow-lg hover:shadow-[0_0_30px_rgba(46,175,125,0.5)] transition-transform mb-6 sm:mb-10 mt-6 ml-4 mr-4">
      <h1 className="text-xl font-bold mb-6">View Previous Simulation Results</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
        <div className="flex flex-col flex-1 min-w-0">
          <fieldset>
            <legend className="font-semibold text-lg mb-2 text-gray-900 dark:text-white">Simulation Type:</legend>
            <CustomDropdown
              options={[
                { value: "lca", label: "LCA" },
                { value: "cost_analysis", label: "Cost Analysis" },
                { value: "ghci", label: "GHCI" },
              ]}
              value={simulationType}
              onChange={setSimulationType}
              placeholder="Select Simulation Type"
            />
          </fieldset>
        </div>
        <div className="flex flex-col flex-1 min-w-0">
          <fieldset>
            <legend className="font-semibold text-lg mb-2 text-gray-900 dark:text-white">Simulation Method:</legend>
            <CustomDropdown
              options={methodOptionsForType}
              value={selectedMethod}
              onChange={setSelectedMethod}
              placeholder={methodPlaceholder}
              disabled={!simulationType}
              className=""
            />
          </fieldset>
        </div>
        <div className="flex flex-col flex-1 min-w-0">
          <fieldset>
            <legend className="font-semibold text-lg mb-2 text-gray-900 dark:text-white">Recent Simulations:</legend>
            <CustomDropdown
              options={recentSimulations.map((sim: SimulationSummary) => ({
                label: sim.name ? `${sim.name} (Sim ${sim.simulation_number})` : `Simulation ${sim.simulation_number}`,
                value: sim.id,
              }))}
              value={simulationId}
              onChange={id => {
                setSimulationId(id);
                if (id && selectedMethod) {
                  navigateToResults(selectedMethod, id);
                }
              }}
              placeholder={recentPlaceholder}
              className={recentClassName}
              disabled={!simulationType}
            />
          </fieldset>
        </div>
        <div className="flex flex-col flex-1 min-w-0">
          <label htmlFor="sim-id" className="font-semibold text-lg mb-2 text-gray-900 dark:text-white">Simulation Number:</label>
            <input
            id="sim-id"
            type="text"
            value={simulationId}
            onChange={e => {
              const value = e.target.value;
              // Try to match by simulation number first
              const simNumber = Number.parseInt(value, 10);
              if (Number.isNaN(simNumber)) {
                setSimulationId(value);
              } else {
                setSimulationId(findIdBySimNumber(simNumber));
              }
            }}
            onKeyDown={e => {
              if (e.key === 'Enter' && simulationId && selectedMethod) {
                navigateToResults(selectedMethod, simulationId);
              }
            }}
            className={`w-full px-4 py-3 rounded-xl bg-white dark:bg-[#232b36] text-gray-900 dark:text-white border border-gray-300 dark:border-[#3b4252] font-medium text-lg focus:outline-none focus:ring-2 focus:ring-green-400 transition ${selectedMethod ? '' : 'opacity-60 cursor-not-allowed'}`}
            list="sim-id-list"
            placeholder="Type or select Simulation ID or Number"
            autoComplete="off"
            disabled={!selectedMethod}
          />
          <datalist id="sim-id-list">
            {simulationList.map(sim => (
              <option key={sim.id} value={sim.simulation_number}>{sim.name ? sim.name : `Simulation ${sim.simulation_number}`}</option>
            ))}
          </datalist>
        </div>
      </div>
      <div className="flex justify-end">
        <button
          onClick={() => {
            if (simulationId && selectedMethod) {
              navigateToResults(selectedMethod, simulationId);
            }
          }}
          className="bg-green-600 hover:bg-green-700 text-white px-8 py-2 rounded-lg font-semibold shadow transition disabled:opacity-50"
          disabled={!simulationId || !selectedMethod}
        >
          Show Simulation
        </button>
      </div>
    </div>
  );
};

export default SavedSimulations;