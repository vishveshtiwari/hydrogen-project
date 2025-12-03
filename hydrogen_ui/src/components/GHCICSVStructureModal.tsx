import React from "react";

const GENERAL_FIELDS = [
  { name: "simulation_name", label: "Simulation Name", unit: "text" },
  { name: "start_date", label: "Start Date", unit: "YYYY-MM-DD" },
  { name: "end_date", label: "End Date", unit: "YYYY-MM-DD" },
  { name: "hydrogen_production", label: "Hydrogen Production", unit: "tons" },
  { name: "plant_capacity", label: "Plant Capacity", unit: "MW" },
];

const WATER_FIELDS = [
  { name: "water_type_ef", label: "Water Type Code", unit: "enum (tap|surface|ground|desalinated|recycled)" },
  { name: "water_type_emission_factor", label: "Water Type Emission Factor", unit: "kg CO₂/kg H₂" },
  { name: "water_treatment_material_ef", label: "Water Treatment Material EF", unit: "kg CO₂/kg H₂" },
  { name: "electrolyzer_raw_water_consumption", label: "Electrolyzer Raw Water Consumption", unit: "kg H₂O/kg H₂" },
  { name: "cooling_raw_water_consumption", label: "Cooling Raw Water Consumption", unit: "kg H₂O/kg H₂" },
];

const ELECTRICITY_FIELDS = [
  { name: "water_treatment_electricity", label: "Water Treatment Electricity", unit: "kWh/kg H₂" },
  { name: "electrolyzer_electricity", label: "Electrolyzer Electricity", unit: "kWh/kg H₂" },
  { name: "drying_purification", label: "Drying & Purification", unit: "kWh/kg H₂" },
  { name: "compression_electricity", label: "Compression Electricity", unit: "kWh/kg H₂" },
  { name: "thermal_energy_consumption", label: "Thermal Energy Consumption", unit: "kWh/kg H₂ (solid oxide only)" },
  { name: "indian_grid_ef", label: "Indian Grid EF", unit: "kg CO₂/kWh" },
  { name: "non_re_captive_power_ef", label: "Non-RE Captive Power EF", unit: "kg CO₂/kWh" },
  { name: "td_losses", label: "T&D Losses", unit: "%" },
  { name: "fuel_ef", label: "Fuel Emission Factor", unit: "kg CO₂e/kg fuel (solid oxide only)" },
];

const ENERGY_SUPPLY_FIELDS = [
  { name: "renewable_energy", label: "Renewable Energy", unit: "kWh" },
  { name: "grid_electricity", label: "Grid Electricity", unit: "kWh" },
  { name: "nonre_captive_power", label: "Non-RE Captive Power", unit: "kWh" },
];

const NON_RE_FIELDS = [
  { name: "grid_connected", label: "Grid Connected", unit: "boolean (true/false)" },
  { name: "fuel_quantity", label: "Fuel Type", unit: "enum (coal|lignite|natural_gas)" },
  { name: "fuel_quantity_value", label: "Fuel Quantity", unit: "kg/kWh" },
];

const THERMAL_FIELDS = [
  { name: "thermal_energy_source", label: "Thermal Energy Source", unit: "enum (waste_heat|solar_thermal|boiler)" },
  { name: "thermal_fuel_quantity", label: "Thermal Fuel Type", unit: "enum (coal|bio_diesel|natural_gas|biomass|lignite)" },
  { name: "thermal_fuel_quantity_value", label: "Thermal Fuel Quantity", unit: "kg/kWh" },
];

const sections = [
  { title: "General Project Info", fields: GENERAL_FIELDS },
  { title: "Water Consumption", fields: WATER_FIELDS },
  { title: "Electricity & Emission Factors", fields: ELECTRICITY_FIELDS },
  { title: "Energy Supply", fields: ENERGY_SUPPLY_FIELDS },
  { title: "Non-RE Captive Power", fields: NON_RE_FIELDS },
  { title: "Thermal Energy (Solid Oxide Only)", fields: THERMAL_FIELDS },
];

export const GHCI_CSV_TEMPLATE = sections
  .flatMap((section) => section.fields.map((field) => field.name))
  .join(",") + "\n";

const GHCICSVStructureModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  if (!open) return null;

  const handleDownload = () => {
    const blob = new Blob([GHCI_CSV_TEMPLATE], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ghci_electrolysis_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white dark:bg-[#161B22] rounded-lg shadow-lg p-6 w-full max-w-3xl">
        <h2 className="text-lg font-bold mb-4 text-theme-primary dark:text-theme-primary-dark">GHCI Electrolysis CSV Structure</h2>
        <div className="space-y-6 mb-4 max-h-[65vh] overflow-y-auto pr-2">
          {sections.map((section) => (
            <div key={section.title}>
              <h3 className="font-semibold mb-2 text-green-700 dark:text-green-400">{section.title}</h3>
              {section.title.includes("Solid Oxide") && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Only required for Solid Oxide simulations; leave blank for PEM or Alkaline.</p>
              )}
              <table className="w-full text-sm border border-gray-200 dark:border-gray-700 rounded">
                <thead>
                  <tr>
                    <th className="p-2 text-left font-semibold text-gray-700 dark:text-gray-300">CSV Header</th>
                    <th className="p-2 text-left font-semibold text-gray-700 dark:text-gray-300">Description</th>
                    <th className="p-2 text-left font-semibold text-gray-700 dark:text-gray-300">Unit / Format</th>
                  </tr>
                </thead>
                <tbody>
                  {section.fields.map((field) => (
                    <tr key={field.name}>
                      <td className="p-2 border-b border-gray-100 dark:border-gray-800 text-gray-600 dark:text-gray-400">{field.name}</td>
                      <td className="p-2 border-b border-gray-100 dark:border-gray-800 text-gray-600 dark:text-gray-400">{field.label}</td>
                      <td className="p-2 border-b border-gray-100 dark:border-gray-800 text-gray-600 dark:text-gray-400">{field.unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
        <div className="flex gap-3 justify-end">
          <button
            className="px-4 py-2 rounded bg-theme-primary text-white font-semibold hover:bg-green-600"
            onClick={handleDownload}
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

export default GHCICSVStructureModal;
