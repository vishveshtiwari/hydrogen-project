import { useState, useEffect } from "react";
import CustomDropdown from "../../components/CustomDropdown";

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;

function Audit() {
  const [simulationType, setSimulationType] = useState("");
  const [selectedMethod, setSelectedMethod] = useState("");
  const [simulationId, setSimulationId] = useState("");
  const [simulationList, setSimulationList] = useState<any[]>([]);
  const [methodOptionsForType, setMethodOptionsForType] = useState<any[]>([]);

  // Static method options for cost analysis and GHCI
  const costAnalysisMethodOptions = [
    { value: "CostAnalysisPEM", label: "PEM Electrolysis" },
    { value: "CostAnalysisAlkaline", label: "Alkaline Electrolysis" },
    { value: "CostAnalysisSolidOxide", label: "Solid Oxide Electrolysis" },
    { value: "CostAnalysisBiomass", label: "Biomass" },
  ];
  const ghciMethodOptions = [
    { value: "ghci-pem", label: "GHCI PEM Electrolysis" },
    { value: "ghci-alkaline", label: "GHCI Alkaline Electrolysis" },
    { value: "ghci-solid_oxide", label: "GHCI Solid Oxide Electrolysis" },
  ];

  // Fetch simulation list based on type/method
  useEffect(() => {
    const fetchSimulations = async () => {
      const token = localStorage.getItem("access_token");
      let data: any[] = [];
      if (simulationType === "lca") {
        // LCA: fetch PEM and Alkaline
        const pemList = await fetch(`${apiBaseUrl}/pemsimulation/list/`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json());
        const alkalineList = await fetch(`${apiBaseUrl}/alkalinesimulation/list/`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json());
        data = [...pemList, ...alkalineList];
      } else if (simulationType === "ghci") {
        data = await fetch(`${apiBaseUrl}/ghcisimulations/simulation/list/`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json());
      } else if (simulationType === "cost_analysis") {
        data = await fetch(`${apiBaseUrl}/costanalysis/simulation/`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json());
      } else if (simulationType === "pem" || simulationType === "alkaline") {
        data = await fetch(`${apiBaseUrl}/${simulationType}simulation/list/`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json());
      } else if (simulationType) {
        // fallback: fetch GHCI and filter by type
        const ghciList = await fetch(`${apiBaseUrl}/ghcisimulations/simulation/list/`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json());
        data = (ghciList || []).filter((sim: any) => sim.simulation_type === simulationType);
      }
      // If a specific GHCI method is selected, further filter
      if (selectedMethod?.startsWith("ghci-")) {
        const ghciType = selectedMethod.replace("ghci-", "");
        data = (data || []).filter((sim: any) => sim.simulation_type === ghciType);
      }
      setSimulationList(data || []);
    };
    if (simulationType) fetchSimulations();
    else setSimulationList([]);
  }, [simulationType, selectedMethod]);

  // Set method options for type
  useEffect(() => {
    if (!simulationType) {
      setMethodOptionsForType([]);
      return;
    }
    if (simulationType === "ghci") setMethodOptionsForType(ghciMethodOptions);
    else if (simulationType === "cost_analysis") setMethodOptionsForType(costAnalysisMethodOptions);
    else if (simulationType === "lca") setMethodOptionsForType([
      { value: "pem", label: "PEM Electrolysis" },
      { value: "alkaline", label: "Alkaline Electrolysis" },
    ]);
    else setMethodOptionsForType([{ value: simulationType, label: simulationType }]);
    setSelectedMethod("");
    setSimulationId("");
  }, [simulationType]);

  // Recent simulations (show 5 most recent)
  const recentSimulations = simulationList
    .slice()
    .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5)
    .map((sim: any) => ({
      value: sim.id || sim.simulation_id || sim.simulation_number,
      label: sim.name ? `${sim.name} (Sim ${sim.simulation_number})` : `Simulation ${sim.simulation_number}`
    }));

  // Navigation logic for results
  const [auditMessage, setAuditMessage] = useState("");
  const showAuditMessage = (method: string, id: string) => {
    let sim = simulationList.find(
      s => (s.id || s.simulation_id || s.simulation_number) === id
    );
    let simName = sim?.name || `Simulation ${sim?.simulation_number || id}`;
    let methodLabel = methodOptionsForType.find(m => m.value === method)?.label || method;
    let typeLabel = ["LCA", "Cost Analysis", "GHCI"].find(t => t.toLowerCase().replace(" ", "_") === simulationType) || simulationType;
    setAuditMessage(`Auditing '${simName}' of method '${methodLabel}' from type '${typeLabel}'.`);
  };

  return (
    <div className="p-3 sm:p-8 rounded-2xl shadow-lg text-gray-900 dark:text-gray-100 bg-white/40 dark:bg-black/10 backdrop-blur-sm border-transparent-200 dark:border-transparent shadow-lg hover:shadow-[0_0_30px_rgba(46,175,125,0.5)] transition-transform mb-6 sm:mb-10 mt-6 ml-4 mr-4">
      <h1 className="text-xl font-bold mb-6">Auditing Previous Simulations</h1>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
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
                placeholder="Select Method"
                disabled={!simulationType}
                className=""
              />
            </fieldset>
          </div>
          <div className="flex flex-col flex-1 min-w-0">
            <fieldset>
              <legend className="font-semibold text-lg mb-2 text-gray-900 dark:text-white">Simulation No.:</legend>
              <input
                type="text"
                className="px-4 py-3 rounded-xl bg-white dark:bg-[#232b36] text-gray-900 dark:text-white border border-gray-300 dark:border-[#3b4252] font-medium text-lg focus:outline-none focus:ring-2 focus:ring-green-400 transition w-full"
                placeholder="Enter simulation number"
                value={simulationId}
                onChange={e => setSimulationId(e.target.value)}
                list="simulation-autofill"
                disabled={!simulationType || !selectedMethod}
              />
              <datalist id="simulation-autofill">
                {(simulationList || [])
                  .filter(sim => !selectedMethod || (sim.simulation_type === selectedMethod.replace("ghci-", "") || sim.simulation_type === selectedMethod))
                  .map(sim => (
                    <option key={sim.id || sim.simulation_id || sim.simulation_number} value={sim.name ? `${sim.name}` : `Simulation ${sim.simulation_number}`}/>
                  ))}
              </datalist>
            </fieldset>
          </div>
          <div className="flex flex-col flex-1 min-w-0">
            <fieldset>
              <legend className="font-semibold text-lg mb-2 text-gray-900 dark:text-white">Recent Simulations:</legend>
              <CustomDropdown
                options={recentSimulations.filter(opt => {
                  const sim = simulationList.find(s => (s.id || s.simulation_id || s.simulation_number) === opt.value);
                  return !selectedMethod || (sim && (sim.simulation_type === selectedMethod.replace("ghci-", "") || sim.simulation_type === selectedMethod));
                })}
                value={simulationId}
                onChange={id => {
                  setSimulationId(id);
                  if (id && selectedMethod) {
                    showAuditMessage(selectedMethod, id);
                  }
                }}
                placeholder="Recent Simulation"
                disabled={!simulationType || !selectedMethod}
              />
            </fieldset>
          </div>
        </div>
      <div className="flex justify-end">
        <button
          onClick={() => {
            if (simulationId && selectedMethod) {
              showAuditMessage(selectedMethod, simulationId);
            }
          }}
          className="bg-green-600 hover:bg-green-700 text-white px-8 py-2 rounded-lg font-semibold shadow transition disabled:opacity-50"
          disabled={!simulationId || !selectedMethod}
        >
          Audit Simulation
        </button>
      </div>
      {auditMessage && (
        <div className="mt-6 p-4 bg-blue-100 dark:bg-blue-900 text-blue-900 dark:text-blue-100 rounded-lg text-lg font-semibold shadow">
          {auditMessage}
        </div>
      )}
    </div>
  );
}

export default Audit;