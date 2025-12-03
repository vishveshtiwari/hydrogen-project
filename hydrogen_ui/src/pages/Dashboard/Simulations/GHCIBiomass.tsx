import { useState } from "react";
import { useNavigate } from "react-router-dom";

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;

type WaterSourceEmission = {
  "Waste Water"?: number;
  "Sea Water"?: number;
  "Ground Water"?: number;
  "Tap Water"?: number;
};

// Component now only handles GHCI inputs
const GHCIBiomass = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"default" | "custom">("default");
  const [ghciWaterSource, setGhciWaterSource] = useState<keyof WaterSourceEmission>("Waste Water");
  const [customGhciParams, setCustomGhciParams] = useState<{ [key: string]: number }>({});
  const [customGhciEnergy, setCustomGhciEnergy] = useState<{ [key: string]: { value?: number; ef?: number } }>({});
  const [customNonRE, setCustomNonRE] = useState<{ [key: string]: { value?: number; ef?: number } }>({});
  const [selectedFuel, setSelectedFuel] = useState("Coal");

  const waterSourceOptions: (keyof WaterSourceEmission)[] = ["Waste Water", "Ground Water", "Tap Water", "Sea Water"];
  const defaultWaterSourceEmission: WaterSourceEmission = {
    "Waste Water": 0.001182,
    "Sea Water": 0.005585,
    "Ground Water": 0.0010875,
    "Tap Water": 0.0003575,
  };
  const [customWaterSourceEmission, setCustomWaterSourceEmission] = useState<WaterSourceEmission>({});

  const ghciParameters = [
    { name: "Green Hydrogen Production", value: 1, unit: "kg" },
    { name: "Water Consumption", value: 11.6, unit: "kg" },
    { name: "Electricity Consumption", value: 51.665, unit: "kWh" },
    { name: "Material Quantity", value: 0, unit: "kg" },
    { name: "Co-product Mass (Kg)", value: 8, unit: "kg" },
    { name: "Grid Electricity", value: 30, unit: "kWh" },
    { name: "Non-RE Captive Power", value: 20, unit: "kWh" },
    { name: "Renewable Energy", value: 1.665, unit: "kWh" },
    { name: "T&D Losses (%)", value: 0.1725, unit: "%" },
    { name: "Water Source Emission", value: customWaterSourceEmission[ghciWaterSource] ?? defaultWaterSourceEmission[ghciWaterSource] ?? 0, unit: "kg CO₂eq/kg H₂" },
    { name: "Material Emission Factor", value: 0, unit: "kg CO₂eq/kg H₂" },
    { name: "Co-product Energy Content", value: 0, unit: "kg CO₂eq/kg H₂" },
  ];

  const ghciEnergyMix = [
    { name: "Grid Electricity", ef: 0.719 },
    { name: "Nuclear", ef: 0.006 },
    { name: "Solar", ef: 0 },
    { name: "Wind", ef: 0 },
    { name: "Hydroelectricity", ef: 0 },
    { name: "Biomass", ef: 0 },
  ];

  const ghciNonRE = [
    { fuel: "Coal", value: 0.91, ef: 0.97 },
    { fuel: "Diesel", value: 0.6, ef: 0.72 },
    { fuel: "Natural Gas", value: 0.125, ef: 0.44 },
  ];

  const tableWrapperClasses = "overflow-x-auto shadow-md rounded-lg";
  const tableClasses = "min-w-full border-collapse";
  const thClasses = "text-left px-4 py-3 text-sm font-medium text-gray-700 bg-gray-100 dark:bg-gray-800 dark:text-gray-100";
  const tdClasses = "px-4 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100";
  const inputClasses =
    "border border-gray-300 dark:border-gray-700 rounded px-2 py-1 w-1/2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-300 dark:focus:ring-blue-700";
  const handleModeChange = (newMode: "default" | "custom") => {
    setMode(newMode);
    if (newMode === "custom") {
      setCustomNonRE({});
      setCustomGhciParams({});
      setCustomGhciEnergy({});
      setCustomWaterSourceEmission({});
    }
  };

  const handleNonREChange = (field: "value" | "ef", val: number) => {
    setCustomNonRE({
      ...customNonRE,
      [selectedFuel]: { ...customNonRE[selectedFuel], [field]: val },
    });
  };

  const handleRunSimulation = async () => {
    try {
      const token = localStorage.getItem("access_token");
      if (!token) throw new Error("No access token found.");
      const user_id = localStorage.getItem("user_id") || "1";

      // GHCI: use customGhciParams/customGhciEnergy if provided, else default
      const ghciParamsPayload = ghciParameters.map((param) => ({
        name: param.name,
        value: customGhciParams[param.name] !== undefined ? customGhciParams[param.name] : param.value,
      }));
      const ghciEnergyMixPayload = ghciEnergyMix.map((source) => ({
        name: source.name,
        ef: customGhciEnergy[source.name]?.ef !== undefined ? customGhciEnergy[source.name].ef : source.ef,
      }));

      const selectedFuelData = ghciNonRE.find(f => f.fuel === selectedFuel) || { fuel: selectedFuel, value: 0, ef: 0 };
      const ghciNonRePayload = {
        fuel: selectedFuelData.fuel,
        value: mode === "default" ? selectedFuelData.value : (customNonRE[selectedFuel]?.value ?? selectedFuelData.value),
        ef: mode === "default" ? selectedFuelData.ef : (customNonRE[selectedFuel]?.ef ?? selectedFuelData.ef),
      };

      const simulationData = {
        mode,
        ghciParameters: ghciParamsPayload,
        ghciEnergyMix: ghciEnergyMixPayload,
        ghci_non_re: ghciNonRePayload,
        method: 1,
      };

      console.log("📤 Sending simulation data:", simulationData);

      const response = await fetch(`${apiBaseUrl}/alkalinesimulation/alkaline/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(simulationData),
      });

      if (!response.ok) {
        const text = await response.text();
        console.error("Backend response:", text);
        throw new Error(`Backend error: ${response.status} ${text}`);
      }

      const data = await response.json();
      console.log("✅ Simulation result:", data);

      const simulationId = data.simulation_id || data.id;
      const simulationNumber = data.simulation_number ?? 1; 
      if (!simulationId) throw new Error("Simulation ID missing in response");
      navigate(`/dashboard/simulations/alkaline/results/${simulationId}`, { state: {
        ...data,
        simulationNumber,
      },
    });

    } catch (err) {
      console.error("⚠️ Simulation error:", err);
      alert(err instanceof Error ? err.message : "Unknown error");
    }
  };

  return (
    <div className="space-y-10 bg-transparent text-gray-900 dark:text-gray-100 transition-colors duration-300 mr-4 ml-4 mt-6">
      {/* Back button */}
      <button
        onClick={() => navigate("/dashboard/simulations/new")}
        className="px-4 py-2 bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-100 hover:bg-gray-300 dark:hover:bg-gray-700 rounded transition"
      >
        ← Back to Simulations
      </button>

      {/* Mode Selector */}
      <section>
        <p className="font-medium mb-2">Have your own data?</p>
        <div className="flex gap-6">
          {["default", "custom"].map((m) => (
            <label
                key={m}
                className={`flex items-center gap-2 cursor-pointer border rounded-xl px-4 py-3 shadow-sm transition
                    ${mode === m ? "border-blue-500 bg-blue-50 dark:bg-blue-900" : "border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800"}
                `}
            >
              <input
                type="radio"
                name="mode"
                value={m}
                checked={mode === m}
                onChange={() => handleModeChange(m as "default" | "custom")}
                className="hidden"
              />
              <span
          className={`w-4 h-4 rounded-full border flex items-center justify-center
            ${mode === m ? "border-blue-500 bg-blue-500 dark:border-blue-400 dark:bg-blue-400" : "border-gray-400 dark:border-gray-600 bg-white dark:bg-gray-700"}
          `}
        >
          {mode === m && <span className="w-2 h-2 rounded-full bg-white dark:bg-gray-900" />}
        </span>
        <span className="text-gray-900 dark:text-gray-100">{m === "default" ? "No (Use Default Indian Emission Factors)" : "Yes (Provide Customized Data)"}</span>
      </label>
          ))}

        </div>
      </section>

      {/* GHCI Energy Mix */}
      <section>
        <h2 className="text-lg font-semibold mb-4">GHCI Energy Mix</h2>
        <div className={tableWrapperClasses + ' bg-gray-100 dark:bg-gray-800'}>
          <table className={tableClasses}>
            <thead>
              <tr>
                <th className={thClasses}>Source</th>
                <th className={thClasses}>Emission Factor (kg CO₂/kWh)</th>
              </tr>
            </thead>
            <tbody>
              {ghciEnergyMix.map((source) => (
                <tr key={source.name} className="bg-white hover:bg-blue-50 transition">
                  <td className={`${tdClasses} font-medium`}>{source.name}</td>
                  <td className={tdClasses}>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={mode === "default" ? source.ef : (customGhciEnergy[source.name]?.ef ?? source.ef)}
                        className={inputClasses}
                        onChange={e => setCustomGhciEnergy({ ...customGhciEnergy, [source.name]: { ...customGhciEnergy[source.name], ef: parseFloat(e.target.value) } })}
                        disabled={mode === "default"}
                      />
                      <span className="text-xs text-gray-500">kg CO₂/kWh</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
 {/* GHCI Inputs */}
      <section>
        <h2 className="text-lg font-semibold mb-4">GHCI Parameters</h2>
        <div className={tableWrapperClasses + ' bg-gray-100 dark:bg-gray-800'}>
          <table className={tableClasses}>
            <thead>
              <tr>
                <th className={thClasses}>Parameter</th>
                <th className={thClasses}>Value</th>
              </tr>
            </thead>
            <tbody>
              {ghciParameters.map((p) => (
                p.name === "Water Source Emission" ? (
                  <tr key={p.name} className="bg-white hover:bg-blue-50 transition">
                    <td className={`${tdClasses} font-medium`}>{p.name}</td>
                    <td className={tdClasses}>
                      <div className="flex gap-2">
                        <select
                          value={ghciWaterSource}
                          onChange={(e) => setGhciWaterSource(e.target.value as keyof WaterSourceEmission)}
                          className={inputClasses}
                        >
                          {waterSourceOptions.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                        <input
                          type="number"
                          placeholder={mode === "custom" ? p.unit : ""}
                          value={mode === "default" ? (defaultWaterSourceEmission[ghciWaterSource] ?? "") : (customWaterSourceEmission[ghciWaterSource] ?? "")}
                          className={inputClasses}
                          onChange={(e) => setCustomWaterSourceEmission({ ...customWaterSourceEmission, [ghciWaterSource]: parseFloat(e.target.value) })}
                          disabled={mode === "default"}
                        />
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr key={p.name} className="bg-white hover:bg-blue-50 transition">
                    <td className={`${tdClasses} font-medium`}>{p.name}</td>
                    <td className={tdClasses}>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          placeholder={mode === "custom" ? p.unit : ""}
                          value={mode === "default" ? p.value : (customGhciParams[p.name] ?? "")}
                          className={inputClasses}
                          onChange={(e) => setCustomGhciParams({ ...customGhciParams, [p.name]: parseFloat(e.target.value) })}
                          disabled={mode === "default"}
                        />
                        <span className="text-xs text-gray-500">{p.unit}</span>
                      </div>
                    </td>
                  </tr>
                )
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {/* GHCI Non-RE Captive Power */}
      <section>
        <h2 className="text-lg font-semibold mb-4">Non-RE Captive Power</h2>
        <div className={tableWrapperClasses + ' bg-gray-100 dark:bg-gray-800'}>
          <table className={tableClasses}>
            <thead>
              <tr>
                <th className={thClasses}>Fuel</th>
                <th className={thClasses}>Value (kWh)</th>
                <th className={thClasses}>Emission Factor (kg CO₂/kWh)</th>
              </tr>
            </thead>
            <tbody>
              {ghciNonRE.map((fuel) => (
                <tr key={fuel.fuel} className="bg-white hover:bg-blue-50 transition">
                  <td className={`${tdClasses} font-medium`}>{fuel.fuel}</td>
                  <td className={tdClasses}>
                    <input
                      type="number"
                      value={mode === "default" ? fuel.value : (customNonRE[fuel.fuel]?.value ?? fuel.value)}
                      className={inputClasses}
                      onChange={e => setCustomNonRE({ ...customNonRE, [fuel.fuel]: { ...customNonRE[fuel.fuel], value: parseFloat(e.target.value) } })}
                      disabled={mode === "default"}
                    />
                  </td>
                  <td className={tdClasses}>
                    <input
                      type="number"
                      value={mode === "default" ? fuel.ef : (customNonRE[fuel.fuel]?.ef ?? fuel.ef)}
                      className={inputClasses}
                      onChange={e => setCustomNonRE({ ...customNonRE, [fuel.fuel]: { ...customNonRE[fuel.fuel], ef: parseFloat(e.target.value) } })}
                      disabled={mode === "default"}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Run Simulation Button */}
      <section className="mt-6">
        <button
          onClick={handleRunSimulation}
          className="px-6 py-3 bg-blue-600 text-white font-medium rounded hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800 transition"
        >
          Run Simulation
        </button>
      </section>
    </div>
  );
};

export default GHCIBiomass;