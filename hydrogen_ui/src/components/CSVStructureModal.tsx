import React from "react";

const SIMULATION_INPUTS = [
  { name: "operatingDays", label: "Operating Days", unit: "days" },
  { name: "plantCapacity", label: "Plant Capacity", unit: "kg H₂/day" },
  { name: "oxygenProduction", label: "Oxygen Production", unit: "kg" },
  { name: "hydrogenProduction", label: "Hydrogen Production", unit: "kg" },
  { name: "waterConsumption", label: "Water Consumption", unit: "kg" },
  { name: "electricityConsumption", label: "Electricity Consumption", unit: "kWh" },
  { name: "embodiedEmission", label: "Embodied Emission", unit: "kg CO₂eq/kg H₂" },
  { name: "fugitiveEmission", label: "Fugitive Emission", unit: "kg" },
  { name: "waterSourceEmission", label: "Water Source Emission", unit: "kg CO₂eq/kg H₂" },
];

const COMMON_FIELDS = [
  { name: "simulation_name", label: "Simulation Name", unit: "" },
  { name: "organization", label: "Organization", unit: "" },
  { name: "location", label: "Location", unit: "" },
];

const ENERGY_GRID_SOURCES = [
  { key: "biomass", label: "Biomass" },
  { key: "coal", label: "Coal" },
  { key: "hydroelectric", label: "Hydroelectric" },
  { key: "oil_gas", label: "Oil & Gas" },
  { key: "nuclear", label: "Nuclear" },
  { key: "solar", label: "Solar" },
  { key: "wind", label: "Wind" },
];

const ENERGY_GRID_FIELDS = ENERGY_GRID_SOURCES.flatMap((src) => [
  { name: `${src.key}_value`, label: `${src.label} Share`, unit: "%" },
  { name: `${src.key}_ef`, label: `${src.label} Emission Factor`, unit: "kg CO₂eq/kWh" },
]);

const ENERGY_SOURCE_FIELDS = [
  { key: "grid", label: "Grid" },
  { key: "biomass", label: "Biomass" },
  { key: "coal", label: "Coal" },
  { key: "hydroelectric", label: "Hydroelectric" },
  { key: "natural_gas", label: "Natural Gas" },
  { key: "nuclear", label: "Nuclear" },
  { key: "oil", label: "Oil" },
  { key: "solar", label: "Solar" },
  { key: "wind", label: "Wind" },
].map((src) => ({
  name: `mix_${src.key}`,
  label: `Energy Source Mix – ${src.label}`,
  unit: "%",
}));

export const CSV_TEMPLATE = [
  ...COMMON_FIELDS.map((f) => f.name),
  ...SIMULATION_INPUTS.map((f) => f.name),
  ...ENERGY_GRID_FIELDS.map((f) => f.name),
  ...ENERGY_SOURCE_FIELDS.map((f) => f.name)
].join(",") + "\n";

const CSVStructureModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white dark:bg-[#161B22] rounded-lg shadow-lg p-6 w-full max-w-3xl">
        <h2 className="text-lg font-bold mb-4 text-theme-primary dark:text-theme-primary-dark">CSV File Structure</h2>
        <div className="space-y-6 mb-4 max-h-[65vh] overflow-y-auto pr-2">
          <div>
            <h3 className="font-semibold mb-2 text-green-700 dark:text-green-400">Core Simulation Inputs (PEM & Alkaline)</h3>
            <table className="w-full text-sm border border-gray-200 dark:border-gray-700 rounded">
              <thead>
                <tr>
                  <th className="p-2 text-left font-semibold text-gray-700 dark:text-gray-300">Column Name</th>
                  <th className="p-2 text-left font-semibold text-gray-700 dark:text-gray-300">Unit</th>
                </tr>
              </thead>
              <tbody>
                {[...COMMON_FIELDS, ...SIMULATION_INPUTS].map((field) => (
                  <tr key={field.name}>
                    <td className="p-2 border-b border-gray-100 dark:border-gray-800 text-gray-600 dark:text-gray-400">{field.label}</td>
                    <td className="p-2 border-b border-gray-100 dark:border-gray-800 text-gray-600 dark:text-gray-400">{field.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <h3 className="font-semibold mb-2 text-green-700 dark:text-green-400">Energy Grid Mix Columns</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Provide the percentage share and emission factor for each grid source.</p>
            <table className="w-full text-sm border border-gray-200 dark:border-gray-700 rounded">
              <thead>
                <tr>
                  <th className="p-2 text-left font-semibold text-gray-700 dark:text-gray-300">Column Name</th>
                  <th className="p-2 text-left font-semibold text-gray-700 dark:text-gray-300">Unit</th>
                </tr>
              </thead>
              <tbody>
                {ENERGY_GRID_FIELDS.map((field) => (
                  <tr key={field.name}>
                    <td className="p-2 border-b border-gray-100 dark:border-gray-800 text-gray-600 dark:text-gray-400">{field.label}</td>
                    <td className="p-2 border-b border-gray-100 dark:border-gray-800 text-gray-600 dark:text-gray-400">{field.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <h3 className="font-semibold mb-2 text-green-700 dark:text-green-400">Energy Source Mix Columns</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Percentages should add up to 100% to represent the custom production mix.</p>
            <table className="w-full text-sm border border-gray-200 dark:border-gray-700 rounded">
              <thead>
                <tr>
                  <th className="p-2 text-left font-semibold text-gray-700 dark:text-gray-300">Column Name</th>
                  <th className="p-2 text-left font-semibold text-gray-700 dark:text-gray-300">Unit</th>
                </tr>
              </thead>
              <tbody>
                {ENERGY_SOURCE_FIELDS.map((field) => (
                  <tr key={field.name}>
                    <td className="p-2 border-b border-gray-100 dark:border-gray-800 text-gray-600 dark:text-gray-400">{field.label}</td>
                    <td className="p-2 border-b border-gray-100 dark:border-gray-800 text-gray-600 dark:text-gray-400">{field.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="flex gap-3 justify-end">
          <button
            className="px-4 py-2 rounded bg-theme-primary text-white font-semibold hover:bg-green-600"
            onClick={() => {
              const blob = new Blob([CSV_TEMPLATE], { type: "text/csv" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "simulation_template.csv";
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            Download CSV Template
          </button>
          <button
            className="px-4 py-2 rounded bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-semibold hover:bg-gray-300 dark:hover:bg-gray-600"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default CSVStructureModal;
