import { useState, useMemo, useEffect } from "react";
import CustomDropdown from "../../components/CustomDropdown";
import { PieChartCard } from "../../components/PieChartCard";
import axios from "axios";
import { useProductionMethods, LEGACY_GHCI_METHODS } from "../../hooks/useProductionMethods";

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL ?? "";
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY ?? "";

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
  emission_results: EmissionResults;
  ghci_results?: GhciResults;
  lcoe_h2?: number;
  electrolyser_capex?: number;
  project_cost?: number;
  storage_capex?: number;
};

type SimulationListItem = {
  id: string;
  simulation_number: number;
  created_at: string; // ISO date string
  simulation_type?: string; // For GHCI simulations
};



const aiPrompts = [
  {
    label: "General Summary & Recommendations",
    value: "general",
    prompt: `You are an expert in hydrogen production and emissions analytics. Analyze the following simulation results (array) and provide a concise JSON response.\n\nSimulation Results:\n{results}\n\nRespond ONLY with a JSON object in the following format:\n{\n  "summary": string,\n  "key_findings": string[],\n  "recommendations": string[]\n}`
  },
  {
    label: "Compare Emissions Trends",
    value: "emissions_trends",
    prompt: `Compare the emissions data across the provided hydrogen simulations. Identify trends, anomalies, or outliers in emissions (scope 1, 2, 3, water, material, etc.).\n\nRespond ONLY with a JSON object in the following format:\n{\n  "summary": string,\n  "notable_trends": string[],\n  "suggestions": string[]\n}`
  },
  {
    label: "Cost Efficiency Analysis",
    value: "cost_efficiency",
    prompt: `Analyze the cost-related results (LCOE, capex, project cost, storage capex) in these hydrogen simulations. Highlight cost drivers and efficiency opportunities.\n\nRespond ONLY with a JSON object in the following format:\n{\n  "summary": string,\n  "cost_drivers": string[],\n  "cost_reduction_recommendations": string[]\n}`
  },
  {
    label: "Water Usage & Sustainability",
    value: "water_sustainability",
    prompt: `Focus on water usage and sustainability in these hydrogen production simulations. Assess water source and water emissions.\n\nRespond ONLY with a JSON object in the following format:\n{\n  "summary": string,\n  "water_usage_findings": string[],\n  "sustainability_recommendations": string[]\n}`
  },
  {
    label: "Benchmark Against Best Practices",
    value: "benchmarking",
    prompt: `Benchmark the provided hydrogen simulation results against industry best practices. Identify gaps and strengths.\n\nRespond ONLY with a JSON object in the following format:\n{\n  "summary": string,\n  "best_practice_gaps": string[],\n  "action_items": string[]\n}`
  },
];

const SIMULATION_TYPES = [
  { label: "LCA", value: "lca" },
  { label: "GHCI", value: "ghci" },
];

const AIInsights = () => {
  const { methodOptions, loading: methodsLoading } = useProductionMethods();
  const [selectedMethod, setSelectedMethod] = useState<string>("");
  const [simulationList, setSimulationList] = useState<SimulationListItem[]>([]);
  const [rangeStart, setRangeStart] = useState<string>("");
  const [rangeEnd, setRangeEnd] = useState<string>("");
  const [dateStart, setDateStart] = useState<string>("");
  const [dateEnd, setDateEnd] = useState<string>("");
  const [month, setMonth] = useState<string>("");
  const [activeTab, setActiveTab] = useState<'range' | 'date' | 'month'>("range");
  const [aiInsights, setAiInsights] = useState<string>("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string>("");
  const [showInsightsSection, setShowInsightsSection] = useState(false);
  const [selectedSimulations, setSelectedSimulations] = useState<SimulationListItem[]>([]);
  const [selectedPrompt, setSelectedPrompt] = useState<string>(aiPrompts[0].value);
  const [showPieChart, setShowPieChart] = useState(false);
  const [simulationData, setSimulationData] = useState<SimulationResults[]>([]);
  const [pieChartLoading, setPieChartLoading] = useState(false);
  const [simulationType, setSimulationType] = useState<string>("");
  const [ghciMethod, setGhciMethod] = useState<string>("");

  // Fetch simulation list when method changes
  useEffect(() => {
    const fetchSimulations = async () => {
      if (!simulationType || (simulationType === "lca" && !selectedMethod) || (simulationType === "ghci" && !ghciMethod)) {
        setSimulationList([]);
        return;
      }
      const token = localStorage.getItem("access_token");
      let url = "";
      if (selectedMethod === "pem") {
        url = `${apiBaseUrl}/pemsimulation/list/`;
      } else if (selectedMethod === "alkaline") {
        url = `${apiBaseUrl}/alkalinesimulation/list/`;
      } else if (simulationType === "ghci" && ghciMethod) {
        url = `${apiBaseUrl}/ghcisimulations/simulation/list/`;
      } else {
        setSimulationList([]);
        return;
      }
      try {
        const res = await axios.get(url, { headers: { Authorization: `Bearer ${token}` } });
        console.log("Raw API response:", res.data);
        let items: SimulationListItem[] = (res.data || []).map((r: any) => ({
          id: String(r.id),
          simulation_number: Number(r.simulation_number ?? r.simulation_no ?? r.number ?? 0),
          created_at: r.created_at,
          simulation_type: r.simulation_type, // Include simulation_type in the mapped object
        }));
        
        // Filter GHCI simulations by type
        if (simulationType === "ghci" && ghciMethod) {
          console.log("Filtering GHCI simulations by type:", ghciMethod);
          console.log("Items before filtering:", items);
          items = items.filter((item: any) => {
            console.log(`Item ${item.id}: simulation_type = ${item.simulation_type}, ghciMethod = ${ghciMethod}`);
            return item.simulation_type === ghciMethod;
          });
          console.log("Items after filtering:", items);
        }
        
        const sortedItems = [...items].sort((a, b) => a.simulation_number - b.simulation_number);
        console.log("Fetched simulations:", sortedItems);
        setSimulationList(sortedItems);
      } catch (error) {
        console.error("Error fetching simulations:", error);
        setSimulationList([]);
      }
    };
    fetchSimulations();
    setRangeStart("");
    setRangeEnd("");
    setSelectedSimulations([]);
    setAiInsights("");
    setShowInsightsSection(false);
  }, [selectedMethod, simulationType, ghciMethod]);

  // Helper functions to reduce cognitive complexity
  const filterByMonth = (month: string) => {
    const [year, m] = month.split("-");
    return simulationList.filter(sim => {
      const d = new Date(sim.created_at);
      return d.getFullYear() === Number(year) && d.getMonth() + 1 === Number(m);
    });
  };

  const filterByDateRange = (start: string, end: string) => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    if (startDate > endDate) return [];
    
    return simulationList.filter(sim => {
      const d = new Date(sim.created_at);
      return d >= startDate && d <= endDate;
    });
  };

  const filterByNumberRange = (start: string, end: string) => {
    const startNum = Number.parseInt(start, 10);
    const endNum = Number.parseInt(end, 10);
    if (Number.isNaN(startNum) || Number.isNaN(endNum) || startNum > endNum) return [];
    
    return simulationList.filter(sim => 
      sim.simulation_number >= startNum && sim.simulation_number <= endNum
    );
  };

  // Update selected simulations when range, date, or month changes
  useEffect(() => {
    if (activeTab === 'month' && month) {
      const filtered = filterByMonth(month);
      console.log("Month filter result:", filtered);
      setSelectedSimulations(filtered);
    } else if (activeTab === 'date' && dateStart && dateEnd) {
      const filtered = filterByDateRange(dateStart, dateEnd);
      console.log("Date filter result:", filtered);
      setSelectedSimulations(filtered);
    } else if (activeTab === 'range' && rangeStart && rangeEnd) {
      const filtered = filterByNumberRange(rangeStart, rangeEnd);
      console.log("Range filter result:", filtered);
      setSelectedSimulations(filtered);
    } else {
      setSelectedSimulations([]);
    }
  }, [rangeStart, rangeEnd, dateStart, dateEnd, month, activeTab, simulationList]);

  // Fetch simulation data when pie chart is shown
  useEffect(() => {
    if (showPieChart && selectedSimulations.length > 0) {
      fetchSimulationData();
    }
  }, [showPieChart, selectedSimulations]);

  // Fetch simulation data for pie chart
  const fetchSimulationData = async () => {
    setPieChartLoading(true);
    try {
      const token = localStorage.getItem("access_token");
      let resultsArr: SimulationResults[] = [];
      for (const sim of selectedSimulations) {
        let url = "";
        if (selectedMethod === "pem") {
          url = `${apiBaseUrl}/pemsimulation/results/${sim.id}/`;
        } else if (selectedMethod === "alkaline") {
          url = `${apiBaseUrl}/alkalinesimulation/results/${sim.id}/`;
        } else if (simulationType === "ghci" && ghciMethod) {
          url = `${apiBaseUrl}/ghcisimulations/simulation/${sim.id}/results/`;
        } else {
          continue;
        }
        const res = await axios.get(url, { headers: { Authorization: `Bearer ${token}` } });
        resultsArr.push(res.data);
      }
      setSimulationData(resultsArr);
    } catch (err) {
      console.error("Error fetching simulation data:", err);
    } finally {
      setPieChartLoading(false);
    }
  };

  // Fetch and aggregate results for selected simulations
  const fetchAIInsights = async () => {
    console.log("Fetching AI insights for simulations:", selectedSimulations);
    setAiLoading(true);
    setAiInsights("");
    setAiError("");
    try {
      const token = localStorage.getItem("access_token");
      let resultsArr: SimulationResults[] = [];
      for (const sim of selectedSimulations) {
        let url = "";
        if (selectedMethod === "pem") {
          url = `${apiBaseUrl}/pemsimulation/results/${sim.id}/`;
        } else if (selectedMethod === "alkaline") {
          url = `${apiBaseUrl}/alkalinesimulation/results/${sim.id}/`;
        } else if (simulationType === "ghci" && ghciMethod) {
          url = `${apiBaseUrl}/ghcisimulations/simulation/${sim.id}/results/`;
        } else {
          continue;
        }
        const res = await axios.get(url, { headers: { Authorization: `Bearer ${token}` } });
        resultsArr.push(res.data);
      }
      // Use the selected prompt
      const promptObj = aiPrompts.find(p => p.value === selectedPrompt) || aiPrompts[0];
      const prompt = promptObj.prompt.replace("{results}", JSON.stringify(resultsArr, null, 2));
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
      setShowInsightsSection(true);
    } catch (err) {
      console.error("Error fetching AI insights:", err);
      setAiError("Failed to fetch AI insights.");
    } finally {
      setAiLoading(false);
    }
  };

  const parsedAiInsights = useMemo(() => {
    if (!aiInsights) return null;
    try {
      const regex = /```(?:json)?\s*([\s\S]*?)\s*```/;
      const jsonMatch = regex.exec(aiInsights);
      const jsonString = jsonMatch ? jsonMatch[1] : aiInsights;
      return JSON.parse(jsonString);
    } catch (e) {
      console.error("Error parsing AI insights:", e);
      return null;
    }
  }, [aiInsights]);

  // Helper functions to reduce cognitive complexity
  const aggregateEmissionsData = (simulationData: SimulationResults[]) => {
    return simulationData.reduce((acc, sim) => {
      const emissions = sim.emission_results;
      if (emissions) {
        acc.scope1 += emissions.scope1 || 0;
        acc.scope2 += emissions.scope2 || 0;
        acc.scope3 += emissions.scope3 || 0;
        acc.electricity += emissions.electricity || 0;
        acc.fugitive_emission += emissions.fugitive_emission || 0;
        acc.water_source += emissions.water_source || 0;
      }
      return acc;
    }, {
      scope1: 0,
      scope2: 0,
      scope3: 0,
      electricity: 0,
      fugitive_emission: 0,
      water_source: 0
    });
  };

  const aggregateCostsData = (simulationData: SimulationResults[]) => {
    return simulationData.reduce((acc, sim) => {
      acc.lcoe_h2 += sim.lcoe_h2 || 0;
      acc.electrolyser_capex += sim.electrolyser_capex || 0;
      acc.project_cost += sim.project_cost || 0;
      acc.storage_capex += sim.storage_capex || 0;
      return acc;
    }, {
      lcoe_h2: 0,
      electrolyser_capex: 0,
      project_cost: 0,
      storage_capex: 0
    });
  };

  const createEmissionsPieData = (emissionsData: any) => {
    return [
      { name: "Scope 1", value: emissionsData.scope1, unit: "kg CO2" },
      { name: "Scope 2", value: emissionsData.scope2, unit: "kg CO2" },
      { name: "Scope 3", value: emissionsData.scope3, unit: "kg CO2" },
      { name: "Electricity", value: emissionsData.electricity, unit: "kg CO2" },
      { name: "Fugitive", value: emissionsData.fugitive_emission, unit: "kg CO2" },
      { name: "Water Source", value: emissionsData.water_source, unit: "kg CO2" }
    ].filter(item => item.value > 0);
  };

  const createCostsPieData = (costsData: any) => {
    return [
      { name: "LCOE H2", value: costsData.lcoe_h2, unit: "$/kg" },
      { name: "Electrolyser CAPEX", value: costsData.electrolyser_capex, unit: "$" },
      { name: "Project Cost", value: costsData.project_cost, unit: "$" },
      { name: "Storage CAPEX", value: costsData.storage_capex, unit: "$" }
    ].filter(item => item.value > 0);
  };

  // Helper function to render insight lists
  const renderInsightList = (title: string, items: string[], prefix: string) => {
    if (!items || items.length === 0) return null;
    return (
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-3 text-[#02353C] dark:text-white">{title}</h3>
        <ul className="list-disc ml-6 space-y-2 text-gray-700 dark:text-gray-300">
          {items.map((item: string, i: number) => (
            <li key={`${prefix}-${i}-${item.slice(0, 20)}`}>{item}</li>
          ))}
        </ul>
      </div>
    );
  };

  // Helper function to render tab buttons
  const renderTabButton = (tab: 'range' | 'date' | 'month', label: string) => {
    const isActive = activeTab === tab;
    return (
      <button
        className={`px-4 py-2 rounded-lg font-semibold border transition-colors duration-200
          ${isActive
            ? 'bg-[#2EAF7D] text-white border-[#2EAF7D] shadow-sm'
            : 'bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600 dark:hover:bg-gray-600'}
        `}
        onClick={() => setActiveTab(tab)}
      >
        {label}
      </button>
    );
  };

  // Helper function to render input forms based on active tab
  const renderInputForm = () => {
    const inputClasses = "w-32 sm:w-40 px-4 py-2 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 font-medium text-base focus:outline-none focus:ring-2 focus:ring-[#2EAF7D] transition shadow-sm";
    const spanClasses = "text-gray-600 dark:text-gray-400";

    if (activeTab === 'range') {
      return (
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 items-center">
          <input
            type="number"
            className={inputClasses}
            placeholder="Start #"
            value={rangeStart}
            onChange={e => setRangeStart(e.target.value)}
            min={1}
          />
          <span className={spanClasses}>to</span>
          <input
            type="number"
            className={inputClasses}
            placeholder="End #"
            value={rangeEnd}
            onChange={e => setRangeEnd(e.target.value)}
            min={1}
          />
        </div>
      );
    }
    
    if (activeTab === 'date') {
      return (
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 items-center">
          <input
            type="date"
            className={inputClasses}
            value={dateStart}
            onChange={e => setDateStart(e.target.value)}
          />
          <span className={spanClasses}>to</span>
          <input
            type="date"
            className={inputClasses}
            value={dateEnd}
            onChange={e => setDateEnd(e.target.value)}
          />
        </div>
      );
    }
    
    if (activeTab === 'month') {
      return (
        <div className="flex justify-center">
          <input
            type="month"
            className={inputClasses}
            value={month}
            onChange={e => setMonth(e.target.value)}
          />
        </div>
      );
    }
    
    return null;
  };

  // Process simulation data for pie charts
  const pieChartData = useMemo(() => {
    if (!simulationData.length) return { emissions: [], costs: [] };

    const emissionsData = aggregateEmissionsData(simulationData);
    const costsData = aggregateCostsData(simulationData);
    const emissionsPieData = createEmissionsPieData(emissionsData);
    const costsPieData = createCostsPieData(costsData);

    return { emissions: emissionsPieData, costs: costsPieData };
  }, [simulationData]);

  return (
  <div className="p-3 sm:p-8 rounded-2xl shadow-lg text-gray-900 dark:text-gray-100 bg-white/40 dark:bg-black/10 backdrop-blur-sm border-transparent-200 dark:border-transparent shadow-lg hover:shadow-[0_0_30px_rgba(46,175,125,0.5)] transition-transform mb-6 sm:mb-10 mt-6 ml-4 mr-4">
      <h1 className="text-2xl font-bold mb-6 text-[#02353C] dark:text-white">AI Insights</h1>
      
      <div className="space-y-4">
        <div className="bg-transparent p-4 rounded-lg shadow-sm dark:border-gray-700">
          <fieldset>
            <legend className="font-semibold text-lg mb-2">Simulation Type</legend>
            <CustomDropdown
              options={SIMULATION_TYPES}
              value={simulationType}
              onChange={setSimulationType}
              placeholder="Select simulation type"
            />
          </fieldset>
        </div>
        
        {/* LCA Method Selection */}
        {simulationType === "lca" && (
          <div className="bg-transparent p-4 rounded-lg shadow-sm ">
            <fieldset>
              <legend className="block text-sm font-medium mb-2 text-[#02353C] dark:text-gray-200">LCA Method</legend>
              <CustomDropdown
                options={methodOptions}
                value={selectedMethod}
                onChange={setSelectedMethod}
                placeholder={methodsLoading ? "Loading methods..." : "Select LCA method"}
              />
            </fieldset>
          </div>
        )}
        
        {/* GHCI Method Selection */}
        {simulationType === "ghci" && (
          <div className="bg-transparent p-4 rounded-lg shadow-sm">
            <fieldset>
              <legend className="block text-sm font-medium mb-2 text-[#02353C] dark:text-gray-200">GHCI Methodology</legend>
              <CustomDropdown
                options={LEGACY_GHCI_METHODS}
                value={ghciMethod}
                onChange={setGhciMethod}
                placeholder="Select GHCI methodology"
              />
            </fieldset>
          </div>
        )}
      </div>
      
      {((simulationType === "lca" && selectedMethod) || (simulationType === "ghci" && ghciMethod)) && (
        <div className="mt-6 space-y-6">
          {showPieChart ? (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
              <div className="mb-4">
                <button
                  className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold rounded-lg shadow-sm transition-colors duration-200 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-100"
                  onClick={() => setShowPieChart(false)}
                >
                  Back to Input
                </button>
              </div>
              <div className="mt-4">
                <h3 className="text-lg font-semibold mb-4 text-[#02353C] dark:text-white">Simulation Data Visualization</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Showing data for {selectedSimulations.length} selected simulation{selectedSimulations.length === 1 ? '' : 's'} 
                  (Simulation numbers: {selectedSimulations.map(s => s.simulation_number).join(', ')})
                </p>
                
                {pieChartLoading ? (
                  <div className="text-center py-8">
                    <div className="loading loading-spinner loading-lg text-[#2EAF7D] text-[#2EAF7D]"></div>
                    <p className="mt-2 text-gray-600 dark:text-gray-400 text-gray-600 dark:text-gray-400">Loading simulation data...</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {pieChartData.emissions.length > 0 && (
                      <PieChartCard
                        title="Emissions Breakdown"
                        data={pieChartData.emissions}
                        unit="kg CO2"
                      />
                    )}
                    {pieChartData.costs.length > 0 && (
                      <PieChartCard
                        title="Cost Breakdown"
                        data={pieChartData.costs}
                        unit="$"
                      />
                    )}
                    {pieChartData.emissions.length === 0 && pieChartData.costs.length === 0 && (
                      <div className="text-center py-8">
                        <p className="text-gray-600 dark:text-gray-400">
                          No data available for the selected simulations.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold mb-4 text-[#02353C] dark:text-white">Select Time Range</h3>
                  <div className="flex gap-2 mb-4 justify-center">
                    {renderTabButton('range', 'Range')}
                    {renderTabButton('date', 'Date')}
                    {renderTabButton('month', 'Month')}
                  </div>
                  <div className="flex justify-center">
                    {renderInputForm()}
                  </div>
                </div>
                
                <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                  <fieldset>
                    <legend className="block text-sm font-medium mb-2 text-[#02353C] dark:text-gray-200">AI Prompt</legend>
                    <CustomDropdown
                      options={aiPrompts.map(p => ({ label: p.label, value: p.value }))}
                      value={selectedPrompt}
                      onChange={setSelectedPrompt}
                      placeholder="Select prompt"
                    />
                  </fieldset>
                </div>
                
                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                  <button
                    className="px-6 py-2 bg-[#2EAF7D] hover:bg-[#014D4A] text-white font-semibold rounded-lg shadow-sm transition-colors duration-200 disabled:opacity-50"
                    disabled={aiLoading || selectedSimulations.length === 0}
                    onClick={fetchAIInsights}
                  >
                    {aiLoading ? 'Generating Insights...' : 'Get AI Insights'}
                  </button>
                  <button
                    className="px-6 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold rounded-lg shadow-sm transition-colors duration-200 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-100 disabled:opacity-50"
                    onClick={() => setShowPieChart(true)}
                    disabled={selectedSimulations.length === 0}
                  >
                    View Pie Chart
                  </button>
                  {selectedSimulations.length === 0 && (
                    <span className="text-sm text-[#999999] dark:text-gray-400">
                      Select a valid range/date/month.
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      
      
      {aiError && (
        <div className="mt-6 bg-red-100 dark:bg-red-900 border border-red-200 dark:border-red-700 text-red-800 dark:text-red-100 p-4 rounded-lg">
          <h3 className="text-lg font-semibold mb-2">Error</h3>
          <p>{aiError}</p>
        </div>
      )}
      
      {showInsightsSection && (
        <div className="mt-6 bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold mb-4 text-[#02353C] dark:text-white">AI Insights</h2>
          {parsedAiInsights ? (
            <div className="space-y-4">
              {parsedAiInsights.summary && (
                <p className="mb-4 text-gray-800 dark:text-gray-200"><span className="font-semibold text-[#02353C] dark:text-white">Summary:</span> {parsedAiInsights.summary}</p>
              )}
              {renderInsightList("Key Findings", parsedAiInsights.key_findings, "key-finding")}
              {renderInsightList("Recommendations", parsedAiInsights.recommendations, "recommendation")}
              {renderInsightList("Notable Trends", parsedAiInsights.notable_trends, "trend")}
              {renderInsightList("Suggestions", parsedAiInsights.suggestions, "suggestion")}
              {renderInsightList("Cost Drivers", parsedAiInsights.cost_drivers, "cost-driver")}
              {renderInsightList("Cost Reduction Recommendations", parsedAiInsights.cost_reduction_recommendations, "cost-reduction")}
              {renderInsightList("Water Usage Findings", parsedAiInsights.water_usage_findings, "water-finding")}
              {renderInsightList("Sustainability Recommendations", parsedAiInsights.sustainability_recommendations, "sustainability")}
              {renderInsightList("Best Practice Gaps", parsedAiInsights.best_practice_gaps, "gap")}
              {renderInsightList("Action Items", parsedAiInsights.action_items, "action")}
            </div>
          ) : (
            <pre className="bg-gray-50 dark:bg-gray-700 p-4 rounded text-sm whitespace-pre-wrap">{aiInsights}</pre>
          )}
        </div>
      )}
    </div>
  );
};

export default AIInsights;