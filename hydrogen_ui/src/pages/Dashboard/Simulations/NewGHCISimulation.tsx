import "../../../styles/custom-select-arrow.css";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import CustomDropdown from "../../../components/CustomDropdown";

const NewGHCISimulation = () => {
  const navigate = useNavigate();
  const [simulationName, setSimulationName] = useState("");
  const [methodology, setMethodology] = useState("");
  const [purity, setPurity] = useState("");
  const [simulationType, setSimulationType] = useState("");

  const handleNext = () => {
    if (!simulationName || !methodology || (methodology === "ghci-electrolysis" && (!purity || !simulationType))) return;
    let route = "";
    if (methodology === "ghci-electrolysis" || methodology === "Electrolysis") {
      route = "ghci-electrolysis";
    } else if (methodology === "ghci-biomass" || methodology === "Biomass Gasification") {
      route = "ghci-biomass";
    } else {
      // fallback
      route = methodology.toLowerCase().replace(" ", "-");
    }
    navigate(`/dashboard/simulations/${route}`, { state: { simulationName, purity, simulationType, methodology } });
  };

  const methodologyOptions = [
    { label: "Electrolysis", value: "ghci-electrolysis" },
    { label: "Biomass Gasification", value: "ghci-biomass" },
  ];

  const simulationTypeOptions = [
    { label: "PEM Electrolysis", value: "pem" },
    { label: "Alkaline Electrolysis", value: "alkaline" },
    { label: "Solid Oxide Electrolysis", value: "solid_oxide" },
  ];

  const purityOptions = [
    { label: "99.999%", value: "99.999%" },
    { label: "95%", value: "95%" },
  ];

  return (
    <div className="p-3 sm:p-8 rounded-2xl shadow-lg text-gray-900 dark:text-gray-100 bg-white/40 dark:bg-black/30 backdrop-blur-sm border-transparent-200 dark:border-transparent shadow-lg hover:shadow-[0_0_30px_rgba(46,175,125,0.5)] transition-transform mb-6 sm:mb-10 mt-6 ml-4 mr-4">
      <h2 className="text-xl font-bold mb-6">New GHCI Simulation Setup</h2>

      <div className="space-y-6">
        {/* Methodology */}
        <div>
          <label htmlFor="methodology" className="block font-medium mb-2 flex items-center gap-2">
            Hydrogen Production Methodology:
          </label>
          <CustomDropdown
            options={methodologyOptions}
            value={methodology}
            onChange={setMethodology}
            placeholder="Select Methodology"
          />
        </div>


        {/* Electrolysis-specific fields - Only show when Electrolysis is selected */}
        {methodology === "ghci-electrolysis" && (
          <div className="grid grid-cols-2 gap-6">
            {/* Simulation Type */}
            <div>
              <label htmlFor="simulationType" className="block font-medium mb-2 flex items-center gap-2">
                Electrolysis Type:
              </label>
              <CustomDropdown
                options={simulationTypeOptions}
                value={simulationType}
                onChange={setSimulationType}
                placeholder="Select Electrolysis Type"
              />
            </div>

            {/* Purity */}
            <div>
              <label htmlFor="purity" className="block font-medium mb-2 flex items-center gap-2">
                Hydrogen Purity (%):
              </label>
              <CustomDropdown
                options={purityOptions}
                value={purity}
                onChange={setPurity}
                placeholder="Select Purity"
              />
            </div>
          </div>
        )}
      </div>
      {/* Simulation Name - Only show after methodology is selected */}
      {methodology && (
          <div className="mt-4 sm:mt-6">
            <label htmlFor="simulationName" className="block font-medium mb-2">
              Simulation Name:
            </label>
            <input
              type="text"
              id="simulationName"
              value={simulationName}
              onChange={(e) => setSimulationName(e.target.value)}
              placeholder="Enter simulation name"
              className="w-full px-3 sm:px-4 py-3 rounded-xl bg-white dark:bg-[#232b36] text-gray-900 dark:text-white border border-gray-300 dark:border-[#3b4252] font-medium text-base sm:text-lg focus:outline-none focus:ring-2 focus:ring-green-400 transition"
              required
            />
          </div>
        )}

      {/* Actions */}
      <div className="flex justify-between mt-6">
        <button
          className="px-4 py-2 rounded bg-blue-500 text-white dark:bg-blue-700 dark:text-white"
          onClick={() => navigate("/dashboard")}
        >
          Return to Home
        </button>

        <button
          className="px-4 py-2 rounded bg-green-500 text-white dark:bg-green-700 dark:text-white disabled:opacity-50"
          onClick={handleNext}
          disabled={!simulationName || !methodology || (methodology === "ghci-electrolysis" && (!purity || !simulationType))}
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default NewGHCISimulation;