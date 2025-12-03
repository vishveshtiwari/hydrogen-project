import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import CustomDropdown from '../../components/CustomDropdown';
import { useProductionMethods } from '../../hooks/useProductionMethods';

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;

const SIMULATION_TYPES = [
  { value: 'lca', label: 'LCA' },
  { value: 'cost_analysis', label: 'Cost Analysis' },
  { value: 'ghci', label: 'GHCI' },
];

const COST_ANALYSIS_METHODS = [
  { value: 'CostAnalysisPEM', label: 'PEM Electrolysis' },
  { value: 'CostAnalysisAlkaline', label: 'Alkaline Electrolysis' },
  { value: 'CostAnalysisSolidOxide', label: 'Solid Oxide Electrolysis' },
  { value: 'CostAnalysisBiomass', label: 'Biomass' },
];

interface SimulationSummary {
  id: string;
  simulation_number: number;
  created_at: string;
  total_emission: number;
  name?: string; // Optional, fallback if not present
}

const Reports = () => {
  const { simulationId, method } = useParams<{ simulationId: string; method: string }>();
  const navigate = useNavigate();
  const { loading: methodsLoading } = useProductionMethods(undefined, true);
  const [simulationType, setSimulationType] = useState<string>('lca');
  const [selectedMethod, setSelectedMethod] = useState<string>('');
  const [recentSimulations, setRecentSimulations] = useState<any[]>([]);
  const [simNumberInput, setSimNumberInput] = useState('');
  const [simulationData, setSimulationData] = useState<any>(null);
  const [simulationHistory, setSimulationHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Support all types in availableSimulations
  const [availableSimulations, setAvailableSimulations] = useState<{[key: string]: any[]}>({});

  console.log('Reports component rendering', { 
    simulationId, 
    method, 
    loading: methodsLoading, 
    simulationType,
    selectedMethod,
    recentSimulations,
    availableSimulations
  });

  // Fetch available simulations for selection
  useEffect(() => {
    const fetchAvailableSimulations = async () => {
      try {
        console.log('Fetching available simulations...');
        const token = localStorage.getItem("access_token");
        
        if (!token) {
          console.log('No access token found');
          return;
        }
        
        console.log('API Base URL:', apiBaseUrl);
        
        // Fetch PEM, Alkaline, and GHCI simulations
        const [pemResponse, alkalineResponse, ghciResponse] = await Promise.all([
          axios.get(`${apiBaseUrl}/pemsimulation/list/`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get(`${apiBaseUrl}/alkalinesimulation/list/`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get(`${apiBaseUrl}/ghcisimulations/simulation/list/?page_size=1000`, {
            headers: { Authorization: `Bearer ${token}` },
          })
        ]);
        const solidOxideResponse = await axios.get(`${apiBaseUrl}/SolidOxidesimulation/list/`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        console.log('Simulations fetched successfully:', {
          pem: pemResponse.data.length,
          alkaline: alkalineResponse.data.length,
          ghci: ghciResponse.data.length,
          solidOxide: solidOxideResponse.data.length,
        });
        
        // Debug: Log the actual data structure
        console.log('PEM data sample:', pemResponse.data[0]);
        console.log('Alkaline data sample:', alkalineResponse.data[0]);
        console.log('GHCI data sample:', ghciResponse.data[0]);
        console.log('All GHCI simulations:', ghciResponse.data);
        console.log('GHCI response status:', ghciResponse.status);
        console.log('GHCI response headers:', ghciResponse.headers);
        
        // Check if there are any solid_oxide simulations
        const solidOxideSims = ghciResponse.data?.filter((sim: any) => sim.simulation_type === 'solid_oxide');
        console.log('Solid Oxide simulations found:', solidOxideSims);
        
        // Log all simulation types
        const simTypes = ghciResponse.data?.map((sim: any) => ({ id: sim.id, type: sim.simulation_type }));
        console.log('All simulation types:', simTypes);
        
        // Try to fetch simulation ID 16 specifically
        try {
          const specificSim = await axios.get(`${apiBaseUrl}/ghcisimulations/simulation/16/`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          console.log('Simulation 16 details:', specificSim.data);
        } catch (err: any) {
          console.log('Could not fetch simulation 16:', err.response?.status, err.response?.data);
        }

        // Helper function to remove duplicates
        const removeDuplicates = (data: any[]) => {
          const seen = new Set();
          const result = [];
          for (const item of data) {
            if (!seen.has(item.id)) {
              seen.add(item.id);
              result.push(item);
            }
          }
          return result;
        };

        // Remove duplicates from each simulation type
        const uniquePem = removeDuplicates(pemResponse.data).slice(0, 5);
        const uniqueAlkaline = removeDuplicates(alkalineResponse.data).slice(0, 5);
        const uniqueGhci = removeDuplicates(ghciResponse.data || []);
        const uniqueSolidOxide = removeDuplicates(solidOxideResponse.data || []).slice(0, 5);

        setAvailableSimulations({
          pem: uniquePem,
          alkaline: uniqueAlkaline,
          ghci: uniqueGhci,
          solid_oxide: uniqueSolidOxide,
        });
      } catch (err) {
        console.error("Error fetching available simulations:", err);
        setError("Failed to load available simulations");
      }
    };

    fetchAvailableSimulations();
  }, []);

  // Fetch simulation data
  useEffect(() => {
    const fetchSimulationData = async () => {
      if (!simulationId || !method) {
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true);
        setError(null);
        const token = localStorage.getItem("access_token");
        
        // Determine API endpoint based on method
        let apiEndpoint = "";
        if (method === "pem") {
          apiEndpoint = `${apiBaseUrl}/pemsimulation/results/${simulationId}/`;
        } else if (method === "alkaline") {
          apiEndpoint = `${apiBaseUrl}/alkalinesimulation/results/${simulationId}/`;
        } else if (method === "ghci") {
          apiEndpoint = `${apiBaseUrl}/ghcisimulations/simulation/${simulationId}/results/`;
        } else {
          throw new Error("Invalid simulation method");
        }

        const response = await axios.get(apiEndpoint, {
          headers: { Authorization: `Bearer ${token}` },
        });

        setSimulationData(response.data);
      } catch (err) {
        console.error("Error fetching simulation data:", err);
        setError("Failed to load simulation data");
      } finally {
        setLoading(false);
      }
    };

    fetchSimulationData();
  }, [simulationId, method]);

  // Fetch simulation history
  useEffect(() => {
    const fetchSimulationHistory = async () => {
      if (!method) return;
      
      try {
        const token = localStorage.getItem("access_token");
        
        let apiEndpoint = "";
        if (method === "pem") {
          apiEndpoint = `${apiBaseUrl}/pemsimulation/list/`;
        } else if (method === "alkaline") {
          apiEndpoint = `${apiBaseUrl}/alkalinesimulation/list/`;
        } else {
          return;
        }

        const response = await axios.get(apiEndpoint, {
          headers: { Authorization: `Bearer ${token}` },
        });

        // Get the 5 most recent simulations
        const recentSimulations = response.data
          .slice()
          .sort((a: SimulationSummary, b: SimulationSummary) => 
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          )
          .slice(0, 5);

        setSimulationHistory(recentSimulations);
      } catch (err) {
        console.error("Error fetching simulation history:", err);
      }
    };

    fetchSimulationHistory();
  }, [method]);

  // Fetch recent simulations for selected type/method
  useEffect(() => {
    const fetchSimulations = async () => {
      const token = localStorage.getItem('access_token');
      if (!token || !simulationType || !selectedMethod) {
        setRecentSimulations([]);
        return;
      }
      if (simulationType === 'cost_analysis') {
        const resp = await axios.get(`${apiBaseUrl}/costanalysis/simulation/`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setRecentSimulations((resp.data || []).filter((sim: any) => sim.simulation_type === selectedMethod));
      } else if (simulationType === 'lca') {
        let endpoint = '';
        if (selectedMethod === 'pem') endpoint = `${apiBaseUrl}/pemsimulation/list/`;
        else if (selectedMethod === 'alkaline') endpoint = `${apiBaseUrl}/alkalinesimulation/list/`;
        else if (selectedMethod === 'solid_oxide') endpoint = `${apiBaseUrl}/SolidOxidesimulation/list/`;
        if (endpoint) {
          const resp = await axios.get(endpoint, {
            headers: { Authorization: `Bearer ${token}` },
          });
          setRecentSimulations(resp.data || []);
        }
      } else if (simulationType === 'ghci') {
        const resp = await axios.get(`${apiBaseUrl}/ghcisimulations/simulation/list/?page_size=1000`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setRecentSimulations(resp.data || []);
      }
    };
    fetchSimulations();
  }, [simulationType, selectedMethod]);

  // Navigation logic for report page
  const handleNavigate = (sim: any) => {
    if (simulationType === 'cost_analysis') {
      navigate(`/dashboard/cost-analysis-report?sim=${sim.id}`);
    } else if (simulationType === 'lca') {
      if (selectedMethod === 'pem') navigate(`/dashboard/pemreport?sim=${sim.id}`);
      else if (selectedMethod === 'alkaline') navigate(`/dashboard/alkalinereport?sim=${sim.id}`);
      else if (selectedMethod === 'solid_oxide') navigate(`/dashboard/simulations/solid-oxide/report/${sim.id}`);
    } else if (simulationType === 'ghci') {
      // For GHCI, route based on sim.simulation_type
      if (sim.simulation_type === 'pem') navigate(`/dashboard/ghci-pem-report?sim=${sim.id}`);
      else if (sim.simulation_type === 'alkaline') navigate(`/dashboard/ghci-alkaline-report?sim=${sim.id}`);
      else if (sim.simulation_type === 'solid_oxide') navigate(`/dashboard/ghci-solid-oxide-report?sim=${sim.id}`);
    }
  };

  // Show loading state only when actually loading data
  if (loading && simulationId && method) {
    return (
      <div className="p-6 md:p-12 bg-gray-50 dark:bg-gray-900 min-h-screen flex items-center justify-center transition-colors duration-300">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading simulation data...</p>
        </div>
      </div>
    );
  }

  // Move methodOptions declaration above selection UI
  let methodOptions: { value: string; label: string }[] = [];
  if (simulationType === 'cost_analysis') methodOptions = COST_ANALYSIS_METHODS;
  else if (simulationType === 'lca') methodOptions = [
    { value: 'pem', label: 'PEM Electrolysis' },
    { value: 'alkaline', label: 'Alkaline Electrolysis' },
    { value: 'solid_oxide', label: 'Solid Oxide Electrolysis' },
  ];
  else if (simulationType === 'ghci') methodOptions = [
    { value: 'pem', label: 'PEM Electrolysis' },
    { value: 'alkaline', label: 'Alkaline Electrolysis' },
    { value: 'solid_oxide', label: 'Solid Oxide Electrolysis' },
    { value: 'biomass', label: 'Biomass' },
  ];

  // Filter recentSimulations for GHCI by selectedMethod
  let filteredSimulations = recentSimulations;
  if (simulationType === 'ghci' && selectedMethod) {
    filteredSimulations = filteredSimulations.filter((sim: any) => sim.simulation_type === selectedMethod);
  }
  filteredSimulations = filteredSimulations.slice(0, 5);

  // Removed legacy filtering and helper code. Selection UI now uses recentSimulations and methodOptions only.

  // Helper functions to reduce complexity
  const findSimulation = (simulations: SimulationSummary[], input: string) =>
    simulations.find(sim =>
      String(sim.simulation_number) === input ||
      (sim.name && sim.name.toLowerCase() === input)
    );

  const navigateToSimulation = (sim: SimulationSummary) => {
    if (selectedMethod === 'ghci') {
      const simType = (sim as any).simulation_type;
      const routes = {
        pem: `/dashboard/simulations/ghci-pem-results/${sim.id}`,
        alkaline: `/dashboard/simulations/ghci-alkaline-results/${sim.id}`,
        solid_oxide: `/dashboard/simulations/ghci-solid_oxide-results/${sim.id}`
      };
      navigate(routes[simType as keyof typeof routes] || '/dashboard/reports');
    } else if (selectedMethod === 'solid_oxide') {
      navigate(`/dashboard/simulations/solid-oxide/report/${sim.id}`);
    } else {
      navigate(`/dashboard/reports/${selectedMethod}/${sim.id}`);
    }
  };

  const getApiEndpoint = (method: string) => {
    const endpoints = {
      pem: `${apiBaseUrl}/pemsimulation/list/`,
      alkaline: `${apiBaseUrl}/alkalinesimulation/list/`,
      ghci: `${apiBaseUrl}/ghcisimulations/simulation/list/?page_size=1000`,
      solid_oxide: `${apiBaseUrl}/SolidOxidesimulation/list/`,
    };
    return endpoints[method as keyof typeof endpoints];
  };

  // Handler for simulation name or number input submit
  const handleSimNumberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedInput = simNumberInput.trim().toLowerCase();
    if (!trimmedInput) return;

    // Try to find in recent simulations
    let found = findSimulation(availableSimulations[selectedMethod] || [], trimmedInput);
    if (found) {
      navigateToSimulation(found);
      return;
    }

    // If not found, fetch all simulations
    try {
      const token = localStorage.getItem("access_token");
      const apiEndpoint = getApiEndpoint(selectedMethod);
      if (!apiEndpoint) {
        alert("Invalid simulation method selected.");
        return;
      }

      const response = await axios.get(apiEndpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });

      found = findSimulation(response.data, trimmedInput);
      if (found) {
        navigateToSimulation(found);
      } else {
        alert('Simulation not found by name or number.');
      }
    } catch (err) {
      console.error('Error fetching simulations:', err);
      setError('Failed to fetch simulations. Please try again.');
    }
  };

  // Selection UI
  if (!simulationId || !method) {
    return (
      <div className="p-6 md:p-12 bg-transparent mt-6 rounded-2xl">
        <div className="container mx-auto max-w-4xl">
          <header className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-800 dark:text-gray-100 mb-2">Assessment Reports</h1>
            <p className="text-lg text-gray-600 dark:text-gray-400">Select a simulation to generate a comprehensive report</p>
          </header>
          {/* Simulation Type Dropdown */}
          <div className="mb-8 max-w-xs mx-auto">
            <CustomDropdown
              options={SIMULATION_TYPES}
              value={simulationType}
              onChange={v => { setSimulationType(v); setSelectedMethod(''); setRecentSimulations([]); }}
              placeholder="Select simulation type..."
            />
          </div>
          {/* Method Dropdown */}
          {simulationType && (
            <div className="mb-8 max-w-xs mx-auto">
              <CustomDropdown
                options={methodOptions}
                value={selectedMethod}
                onChange={v => setSelectedMethod(v)}
                placeholder="Select simulation method..."
                disabled={!simulationType}
              />
            </div>
          )}
          {/* Recent Simulations List */}
          <div className="mb-8 rounded-2xl backdrop-blur-md bg-white/60 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100 mb-6">
              Recent Simulations ({methodOptions.find((m: { value: string }) => m.value === selectedMethod)?.label || selectedMethod})
            </h2>
            {recentSimulations.length > 0 ? (
              <div className="space-y-4">
                {filteredSimulations.map((sim: any) => (
                  <button
                    key={sim.id}
                    onClick={() => handleNavigate(sim)}
                    className="w-full text-left p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-green-100 dark:hover:bg-green-900 transition-colors duration-300 bg-white/80 dark:bg-gray-700/80"
                  >
                    <div className="flex justify-between items-center gap-4">
                      <div className="space-y-1">
                        <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                          {sim.name ? <span className="text-green-700 dark:text-green-300 font-normal">{sim.name}</span> : <span className="text-gray-400 font-normal">N/A</span>}
                          <span className="ml-2">Simulation #{sim.simulation_number}</span>
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{new Date(sim.created_at).toLocaleDateString()}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{sim.total_emission ? sim.total_emission.toFixed(2) : 'N/A'} kg CO₂e/kg H₂</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">No simulations available</p>
            )}
          </div>
          {/* Simulation Name or Number Input */}
          <form onSubmit={handleSimNumberSubmit} className="max-w-xs mx-auto flex flex-col gap-4">
            <label htmlFor="simNumberInput" className="block text-sm font-medium text-gray-700 dark:text-gray-200">Enter Simulation Name or Number</label>
            <input
              id="simNumberInput"
              type="text"
              className="rounded-lg border border-gray-300 dark:border-gray-700 px-4 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              value={simNumberInput}
              onChange={e => setSimNumberInput(e.target.value)}
              placeholder="e.g. Hydrogen Test 5 or 5"
            />
            <button type="submit" className="bg-green-600 text-white rounded-lg px-4 py-2 hover:bg-green-700 transition-colors duration-300">Fetch Report</button>
          </form>
        </div>
      </div>
    );
  }


  if (error || !simulationData) {
    console.log('DEBUG: error:', error, 'simulationId:', simulationId, 'method:', method, 'simulationData:', simulationData);
    return (
      <div className="p-6 md:p-12 bg-white dark:bg-gray-900 min-h-screen flex items-center justify-center transition-colors duration-300">
        <div className="text-center">
          <div className="text-red-600 text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-2">Error Loading Data</h2>
          <p className="text-gray-600 dark:text-gray-400">{error || "Simulation data not found"}</p>
          <div className="mt-4 text-xs text-gray-400">
            <div>Simulation ID: {String(simulationId)}</div>
            <div>Method: {String(method)}</div>
            <div>Simulation Data: {JSON.stringify(simulationData)}</div>
          </div>
          <button
            onClick={() => navigate('/dashboard/reports')}
            className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-300"
          >
            Back to Reports
          </button>
        </div>
      </div>
    );
  }



  // Map simulation data to report format
  const reportData = {
    simulationName: `Simulation ${simulationData.simulation_number}`,
    methodology: method?.toUpperCase() || "UNKNOWN",
    hydrogenPurity: simulationData.hydrogen_purity || 99.9,
    totalEmissions: simulationData.emission_results.total_emission_per_kg,
    lcoh: 0, // Not available in current data structure
    inputData: {
      electricityUsage: simulationData.ghci_results.total_energy_output || 0,
      waterUsage: 0, // Not directly available
      embodiedEmission: simulationData.emission_results.embodied_re || 0
    },
    energyMix: {
      solar: simulationData.energy_source_mix.solar || 0,
      wind: simulationData.energy_source_mix.wind || 0,
      naturalGas: simulationData.energy_source_mix.natural_gas || 0,
      nuclear: simulationData.energy_source_mix.nuclear || 0
    },
    sourceEmissions: {
      hydrogenProduction: simulationData.emission_results.fugitive_emission || 0,
      electricity: simulationData.emission_results.electricity || 0,
      embodied: simulationData.emission_results.embodied_re || 0,
      storage: 0 // Not available
    },
    scopeEmissions: {
      scope1: simulationData.emission_results.scope1 || 0,
      scope2: simulationData.emission_results.scope2 || 0,
      scope3: simulationData.emission_results.scope3 || 0
    },
    costData: {
      solarFarm: { capex: 0, fixedOM: 0, variableOM: 0 }, // Not available
      windFarm: { capex: 0, fixedOM: 0, variableOM: 0 }, // Not available
      energyStorage: { capex: 0, fixedOM: 0, variableOM: 0 } // Not available
    },
    financialMetrics: {
      projectLifeCost: 0, // Not available
      lcoh: 0 // Not available
    },
    ghciThreshold: 2,
    simulationHistory: simulationHistory.map((sim) => ({
      id: sim.id,
      purity: 99.9, // Default value
      renewablePercentage: 50, // Default value
      totalEmissions: sim.total_emission,
      lcoh: 0, // Not available
      isCurrent: sim.id === simulationId
    }))
  };


  return (
    <div className="p-6 md:p-12 bg-transparent mt-6">
      <div className="container mx-auto max-w-5xl">
        {/* Navigation */}
        <div className="mb-6">
          <button
            onClick={() => navigate('/dashboard/reports')}
            className="px-4 py-2 bg-gray-600 dark:bg-gray-800 text-white rounded hover:bg-gray-700 dark:hover:bg-gray-700 transition-colors duration-300"
          >
            ← Back to Reports
          </button>
        </div>

        {/* Header */}
        <header className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-800 dark:text-gray-100 mb-2">LCA Assessment Report</h1>
          <p className="text-lg text-gray-600 dark:text-gray-400">Executive Summary for Simulation: <strong className="text-gray-900 dark:text-gray-100">{reportData.simulationName}</strong></p>
        </header>

      </div>
    </div>
  );
};

export default Reports;