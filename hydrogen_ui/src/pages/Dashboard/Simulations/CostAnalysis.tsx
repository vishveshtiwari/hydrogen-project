// CostAnalysis.tsx (validation + units + sticky TOC + CSV import/export)
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Papa from "papaparse";
import axios from "axios";
import CustomDropdown from "../../../components/CustomDropdown";



// ----------------------------- Types -----------------------------
type NumericType = "number" | "text"; // some fields like currency string
type Field = {
  name: FormKeys;
  label: string;
  type?: NumericType | "select";
  unit?: string;
  min?: number;
  max?: number;
  step?: number | "any";
  placeholder?: string;
  options?: { value: string; label: string }[];
};
type FormKeys =
  | "currency"
  | "discountRate"
  | "assetLife"
  | "capacityFactor"
  | "targetCapacityOverride"
  | "electrolyzerPower"
  | "electricityElectrolysis"
  | "electricityCompression"
  | "electricityTariff"
  | "waterTariff"
  | "wastewaterTariff"
  | "consumablesChemicals"
  | "groundWaterFeed"
  | "roProductWater"
  | "roUgStorage"
  | "fireWaterStorage"
  | "dispensingStations"
  | "dispensingFlowRate"
  | "type3Cylinders"
  | "type4Cylinders"
  | "landArea"
  | "landCost"
  | "civilDevelopment"
  | "pemElectrolyzer"
  | "rectifierSystem"
  | "transformerSwitchgear"
  | "compressorSystem"
  | "roPlant"
  | "ugRoTank"
  | "railwaySiding"
  | "dispensingStationsCost"
  | "type3CylinderCost"
  | "type4CylinderCost"
  | "coolingSystem"
  | "pipingValves"
  | "scadaAnalyzers"
  | "safetySystems"
  | "electricalCabling"
  | "buildings"
  | "engineeringPM"
  | "installationCommissioning"
  | "freightLogistics"
  | "contingency"
  | "permits"
  | "insuranceConstruction"
  | "financingIDC"
  | "operationsStaff"
  | "avgSalary"
  | "routineMaintenance"
  | "insuranceTaxes"
  | "stackReplacementCost"
  | "stackReplacementInterval";
type FormType = Record<FormKeys, string>;
type Errors = Partial<Record<FormKeys, string>>;

// --------------------------- UI Helpers --------------------------
const SectionCard: React.FC<{ id?: string; title: string; children: React.ReactNode; className?: string }> = ({
  id, title, children, className = "",
}) => (
  <section id={id} className={`bg-white dark:bg-gray-900 rounded-xl shadow border border-gray-200 dark:border-gray-800 overflow-hidden ${className}`}>
    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-4 p-4 pb-0">{title}</h3>
    <div className="p-4 pt-0">{children}</div>
  </section>
);
const Table: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="overflow-x-auto">
    <table className="min-w-full border-collapse">
      <tbody>{children}</tbody>
    </table>
  </div>
);
const Th: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <th className="text-left px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-100 w-1/2 align-top">
    {children}
  </th>
);
const Td: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <td className="px-4 py-3 text-gray-900 dark:text-gray-100 w-1/2 align-top">
    {children}
  </td>
);
const inputClasses =
  "w-full px-3 py-2 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 border border-gray-300 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-green-400";

// ---------------------------- Component --------------------------
const sections: Record<string, Field[]> = {
  General: [
    { name: "currency", label: "Currency", type: "select", options: [
      { value: "USD", label: "USD ($)" },
      { value: "INR", label: "INR (₹)" },
      { value: "EUR", label: "EUR (€)" },
      { value: "GBP", label: "GBP (£)" }
    ] },
    { name: "discountRate", label: "Discount rate", unit: "%", type: "number", min: 0, max: 100, step: 0.01 },
    { name: "assetLife", label: "Asset life", unit: "years", type: "number", min: 0, max: 100, step: 1 },
    { name: "capacityFactor", label: "Capacity factor (CF)", unit: "%", type: "number", min: 0, max: 100, step: 0.01 },
    { name: "targetCapacityOverride", label: "Target capacity override", unit: "kg H₂/day", type: "number", min: 0, step: 0.01 },
  ],
  "Plant & Performance": [
    { name: "electrolyzerPower", label: "Electrolyzer nameplate power", unit: "MW", type: "number", min: 0, step: 0.001 },
    { name: "electricityElectrolysis", label: "Specific electricity - electrolysis", unit: "kWh/kg H₂", type: "number", min: 0, step: 0.001 },
    { name: "electricityCompression", label: "Specific electricity - compression & aux", unit: "kWh/kg H₂", type: "number", min: 0, step: 0.001 },
  ],
  Tariffs: [
    { name: "electricityTariff", label: "Electricity tariff", unit: "₹/kWh", type: "number", min: 0, step: 0.0001 },
    { name: "waterTariff", label: "Water tariff", unit: "₹/m³", type: "number", min: 0, step: 0.0001 },
    { name: "wastewaterTariff", label: "Wastewater tariff", unit: "₹/m³", type: "number", min: 0, step: 0.0001 },
    { name: "consumablesChemicals", label: "Consumables & chemicals", unit: "₹/kg H₂", type: "number", min: 0, step: 0.0001 },
  ],
  "Water System": [
    { name: "groundWaterFeed", label: "Ground water feed", unit: "m³", type: "number", min: 0, step: 0.001 },
    { name: "roProductWater", label: "RO product water", unit: "m³", type: "number", min: 0, step: 0.001 },
    { name: "roUgStorage", label: "RO UG storage", unit: "m³", type: "number", min: 0, step: 0.001 },
    { name: "fireWaterStorage", label: "Fire water storage", unit: "m³", type: "number", min: 0, step: 0.001 },
  ],
  "Storage & Dispensing": [
    { name: "dispensingStations", label: "Dispensing stations", unit: "count", type: "number", min: 0, step: 1 },
    { name: "dispensingFlowRate", label: "Dispensing combined flow rate", unit: "kg/h", type: "number", min: 0, step: 0.01 },
    { name: "type3Cylinders", label: "Type-3 cylinders", unit: "count", type: "number", min: 0, step: 1 },
    { name: "type4Cylinders", label: "Type-4 cylinders", unit: "count", type: "number", min: 0, step: 1 },
  ],
  Site: [
    { name: "landArea", label: "Land area", unit: "acre", type: "number", min: 0, step: 0.001 },
  ],
  "Direct CAPEX": [
    { name: "landCost", label: "Land cost per acre", unit: "₹/acre", type: "number", min: 0, step: 1 },
    { name: "civilDevelopment", label: "Civil/site development", unit: "₹", type: "number", min: 0, step: 1 },
    { name: "pemElectrolyzer", label: "PEM electrolyzer package 1 MW", unit: "₹", type: "number", min: 0, step: 1 },
    { name: "rectifierSystem", label: "Rectifier/DC power system", unit: "₹", type: "number", min: 0, step: 1 },
    { name: "transformerSwitchgear", label: "Transformer & switchgear", unit: "₹", type: "number", min: 0, step: 1 },
    { name: "compressorSystem", label: "Compressor system (to delivery pressure)", unit: "₹", type: "number", min: 0, step: 1 },
    { name: "roPlant", label: "RO plant 200 L/h", unit: "₹", type: "number", min: 0, step: 1 },
    { name: "ugRoTank", label: "UG RO water tank 225,000 L", unit: "₹", type: "number", min: 0, step: 1 },
    { name: "railwaySiding", label: "Railway siding works", unit: "₹", type: "number", min: 0, step: 1 },
    { name: "dispensingStationsCost", label: "Dispensing stations (2 units)", unit: "₹", type: "number", min: 0, step: 1 },
    { name: "type3CylinderCost", label: "Type-3 cylinder unit cost", unit: "₹/unit", type: "number", min: 0, step: 1 },
    { name: "type4CylinderCost", label: "Type-4 cylinder unit cost", unit: "₹/unit", type: "number", min: 0, step: 1 },
    { name: "coolingSystem", label: "Cooling system (ethylene glycol)", unit: "₹", type: "number", min: 0, step: 1 },
    { name: "pipingValves", label: "Piping/valves/instruments", unit: "₹", type: "number", min: 0, step: 1 },
    { name: "scadaAnalyzers", label: "C&I / SCADA / analyzers", unit: "₹", type: "number", min: 0, step: 1 },
    { name: "safetySystems", label: "Safety systems (detectors, ESD, vent stack)", unit: "₹", type: "number", min: 0, step: 1 },
    { name: "electricalCabling", label: "Electrical interconnects & cabling", unit: "₹", type: "number", min: 0, step: 1 },
    { name: "buildings", label: "Buildings/enclosures", unit: "₹", type: "number", min: 0, step: 1 },
  ],
  "Indirect & Owner": [
    { name: "engineeringPM", label: "Engineering/PM", unit: "% of Direct", type: "number", min: 0, max: 100, step: 0.01 },
    { name: "installationCommissioning", label: "Installation & commissioning", unit: "% of Direct", type: "number", min: 0, max: 100, step: 0.01 },
    { name: "freightLogistics", label: "Freight & logistics", unit: "% of Direct", type: "number", min: 0, max: 100, step: 0.01 },
    { name: "contingency", label: "Contingency", unit: "% of Direct", type: "number", min: 0, max: 100, step: 0.01 },
    { name: "permits", label: "Permits & environmental", unit: "₹", type: "number", min: 0, step: 1 },
    { name: "insuranceConstruction", label: "Insurance during construction", unit: "₹", type: "number", min: 0, step: 1 },
    { name: "financingIDC", label: "Financing/IDC", unit: "% of Direct", type: "number", min: 0, max: 100, step: 0.01 },
  ],
  "Fixed OPEX": [
    { name: "operationsStaff", label: "Operations staff", unit: "heads", type: "number", min: 0, step: 1 },
    { name: "avgSalary", label: "Avg salary per head", unit: "₹/yr", type: "number", min: 0, step: 1 },
    { name: "routineMaintenance", label: "Routine maintenance", unit: "% of Direct/yr", type: "number", min: 0, max: 100, step: 0.01 },
    { name: "insuranceTaxes", label: "Insurance & property taxes", unit: "% of Total CAPEX/yr", type: "number", min: 0, max: 100, step: 0.01 },
    { name: "stackReplacementCost", label: "Stack replacement cost", unit: "% of electrolyzer pkg", type: "number", min: 0, max: 100, step: 0.01 },
    { name: "stackReplacementInterval", label: "Stack replacement interval", unit: "years", type: "number", min: 0, step: 0.1 },
  ],
};

const defaultForm: FormType = Object.keys(sections).reduce((acc, sectionName) => {
  const fields = sections[sectionName];
  for (const { name } of fields) {
    acc[name] = "";
  }
  return acc;
}, {} as FormType);

const downloadText = (filename: string, text: string) => {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const SIMULATION_METHODS = [
  { label: "PEM Electrolysis", value: "CostAnalysisPEM" },
  { label: "Alkaline Electrolysis", value: "CostAnalysisAlkaline" },
  { label: "Solid Oxide Electrolysis", value: "CostAnalysisSolidOxide" },
  { label: "Biomass Gasification", value: "CostAnalysisBiomass" },
];
const SIMULATION_TYPES: Record<string, { label: string; value: string }[]> = {
  pem: [
    { label: "PEM Electrolysis", value: "CostAnalysisPEM" },
  ],
  alkaline: [
    { label: "Alkaline Electrolysis", value: "CostAnalysisAlkaline" },
  ],
  solid_oxide: [
    { label: "Solid Oxide Electrolysis", value: "CostAnalysisSolidOxide" },
  ],
  biomass: [
    { label: "Biomass Gasification", value: "CostAnalysisBiomass" },
  ],
};

// ---------------------------- Component --------------------------
const CostAnalysis: React.FC = () => {
  const [form, setForm] = useState<FormType>(defaultForm);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [activeSection, setActiveSection] = useState<string>(Object.keys(sections)[0]);
  const [preForm, setPreForm] = useState({
    method: "",
    name: "",
  });
  const [showInputs, setShowInputs] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  const handleChange: React.ChangeEventHandler<HTMLInputElement | HTMLSelectElement> = (e) => {
    const { name, value } = e.target as HTMLInputElement & HTMLSelectElement & { name: FormKeys };
    const fieldDef = Object.values(sections).flat().find(f => f.name === (name as FormKeys));

    // Basic validation
    let err = "";
    if (fieldDef?.type === "number" && value !== "") {
      const num = Number(value);
      if (!Number.isFinite(num)) err = "Enter a valid number";
      if (!err && fieldDef?.min !== undefined && num < fieldDef.min) err = `Min ${fieldDef.min}`;
      if (!err && fieldDef?.max !== undefined && num > fieldDef.max) err = `Max ${fieldDef.max}`;
    }

    setErrors((prev) => ({ ...prev, [name]: err || undefined }));
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const validateAll = (): boolean => {
    const next: Errors = {};
    for (const f of Object.values(sections).flat()) {
      const v = form[f.name];
      if (f.type === "number" && v !== "") {
        const num = Number(v);
        if (!Number.isFinite(num)) next[f.name] = "Enter a valid number";
        if (f.min !== undefined && num < f.min) next[f.name] = `Min ${f.min}`;
        if (f.max !== undefined && num > f.max) next[f.name] = `Max ${f.max}`;
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validateAll()) {
      // jump to first error field
      const firstErrorKey = Object.keys(errors)[0] as FormKeys | undefined;
      if (firstErrorKey) {
        const secName = Object.keys(sections).find((s) => sections[s].some((f) => f.name === firstErrorKey));
        if (secName && sectionRefs.current[secName]) sectionRefs.current[secName]?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem('access_token');
      const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;
      
      // Prepare the cost analysis data
      const costAnalysisData = {
        simulation_name: preForm.name,
        simulation_type: preForm.method,
        ...form
      };

      console.log("Submitting Cost Analysis:", costAnalysisData);

      const response = await axios.post(`${apiBaseUrl}/costanalysis/simulation/`, costAnalysisData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
      });

      if (response.status === 200 || response.status === 201) {
        setSubmitSuccess(true);
        // Navigate to results page
        const simulationId = response.data.simulation_id;
        navigate(`/dashboard/simulations/cost-analysis/results/${simulationId}`, {
          state: { simulationNumber: response.data.simulation_number }
        });
      }
    } catch (error: any) {
      console.error('Cost Analysis submission error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to run cost analysis';
      alert(`Error: ${errorMessage}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePreFormChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    const { name, value } = e.target;
    setPreForm((prev) => ({ ...prev, [name]: value }));
  };
  const handlePreFormNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (preForm.method && preForm.name) {
      setShowInputs(true);
    }
  };

  const sectionOrder = useMemo(() => Object.keys(sections), []);

  // Sticky TOC active section observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => (a.boundingClientRect.top < b.boundingClientRect.top ? -1 : 1));
        if (visible[0]) {
          setActiveSection(visible[0].target.getAttribute("id") || sectionOrder[0]);
        }
      },
      { rootMargin: "-150px 0px -60% 0px", threshold: [0, 0.25, 0.5, 0.75, 1] }
    );

    for (const id of sectionOrder) {
      const el = sectionRefs.current[id];
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [sectionOrder]);

  // Export handlers
  const exportJSON = () => {
    downloadText(`cost-analysis-inputs-${new Date().toISOString()}.json`, JSON.stringify(form, null, 2));
  };
  const exportCSV = () => {
    const data = [Object.fromEntries(Object.entries(form))];
    const csv = Papa.unparse(data, { header: true });
    downloadText(`cost-analysis-inputs-${new Date().toISOString()}.csv`, csv);
  };

  // Import handler
  const onImportCSV = (file: File) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        try {
          const rows = res.data as Array<Record<string, string>>;
          if (!rows || rows.length === 0) {
            alert("CSV is empty or invalid");
            return;
          }
          const row = rows[0];
          const next: FormType = { ...form };
          let applied = 0;
          for (const f of Object.values(sections).flat()) {
            const val = row[f.name as string];
            if (val !== undefined) {
              next[f.name] = String(val);
              applied += 1;
            }
          }
          setForm(next);
          alert(`Imported ${applied} fields from CSV`);
        } catch (e) {
          console.error("CSV import error", e);
          alert("Failed to import CSV");
        } finally {
          if (fileInputRef.current) fileInputRef.current.value = "";
        }
      },
      error: (err) => {
        console.error("Papa parse error", err);
        alert("Failed to parse CSV");
        if (fileInputRef.current) fileInputRef.current.value = "";
      },
    });
  };

  if (!showInputs) {
    return (
      <div className="pt-2 sm:pt-6 min-h-screen transition-colors duration-300 bg-transparent">
        <div className="w-full mt-1 sm:mt-4">
          {/* Input Card */}
          <div className="p-3 sm:p-8 rounded-2xl shadow-lg text-gray-900 dark:text-gray-100 bg-white/40 dark:bg-black/30 backdrop-blur-sm border-transparent-200 dark:border-transparent shadow-lg hover:shadow-[0_0_30px_rgba(46,175,125,0.5)] transition-transform mb-6 sm:mb-10 mt-6 ml-4 mr-4">
            <h1 className="text-xl font-bold mb-6">Cost Analysis</h1>
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-end gap-3 sm:gap-6">
              {/* Simulation Method Dropdown */}
              <div className="flex flex-col flex-1 min-w-0 w-full sm:w-auto">
                <label htmlFor="simulation-method" className="font-semibold text-lg mb-2">Simulation Method:</label>
                <CustomDropdown
                  options={SIMULATION_METHODS.map(m => ({ label: m.label, value: m.value }))}
                  value={preForm.method}
                  onChange={(v: string) => setPreForm(prev => ({ ...prev, method: v }))}
                  placeholder="Select Simulation Method"
                />
              </div>
              {/* Simulation Name Input */}
              <div className="flex flex-col flex-1 min-w-0 w-full sm:w-auto">
                <label htmlFor="simulation-name" className="font-semibold text-lg mb-2">Simulation Name:</label>
                <input
                  id="simulation-name"
                  name="name"
                  type="text"
                  value={preForm.name}
                  onChange={handlePreFormChange}
                  className="w-full px-6 py-4 rounded-xl bg-gray-800 text-white text-xl border-0 focus:outline-none focus:ring-2 focus:ring-green-400"
                  required
                  placeholder="Enter simulation name"
                  disabled={!preForm.method}
                />
              </div>
            </div>
            <div className="flex flex-row justify-between items-center mt-8">
              <button
                type="button"
                onClick={() => globalThis.location.href = "/"}
                className="px-6 py-3 rounded-lg bg-blue-600 text-white font-semibold text-lg hover:bg-blue-700"
              >
                Return to Home
              </button>
              <button
                type="button"
                className="px-8 py-3 rounded-lg bg-green-600 text-white font-bold text-lg hover:bg-green-700 transition"
                disabled={!(preForm.method && preForm.name)}
                onClick={handlePreFormNext}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Success Message */}
      {submitSuccess && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-green-800 dark:text-green-200">
                Cost Analysis Completed Successfully!
              </h3>
              <div className="mt-2 text-sm text-green-700 dark:text-green-300">
                <p>Your cost analysis has been processed. You can view the results in the Reports section.</p>
              </div>
            </div>
            <div className="ml-auto pl-3">
              <button
                onClick={() => setSubmitSuccess(false)}
                className="text-green-400 hover:text-green-600"
              >
                <span className="sr-only">Dismiss</span>
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Simulation Info Header - Full width at top */}
      <div className="bg-gradient-to-r from-blue-50 to-green-50 dark:from-blue-900/20 dark:to-green-900/20 p-6 rounded-lg border border-blue-200 dark:border-blue-700 ml-4 mr-4 mt-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          Cost Analysis Simulation
        </h1>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Methodology</h3>
            <p className="text-lg font-semibold text-blue-600 dark:text-blue-400">
              {SIMULATION_METHODS.find(m => m.value === preForm.method)?.label || preForm.method || "Select Method"}
            </p>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Analysis Type</h3>
            <p className="text-lg font-semibold text-green-600 dark:text-green-400">Cost Analysis</p>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Simulation Name</h3>
            <p className="text-lg font-semibold text-purple-600 dark:text-purple-400">
              {preForm.name || "New Cost Analysis"}
            </p>
          </div>
        </div>
      </div>

      {/* Main content area with TOC and form */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6 ml-4 mr-4">
        {/* Sticky TOC */}
        <aside className="lg:sticky lg:top-20 h-max bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-3">
          <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 px-2 mb-2">SECTIONS</div>
          <nav className="flex flex-col gap-1">l
            {sectionOrder.map((id) => (
            <button
              key={id}
              onClick={() => {
                const element = sectionRefs.current[id];
                if (element) {
                  const elementPosition = element.offsetTop;
                  const offsetPosition = elementPosition - 150; // Account for sticky header and navigation
                  window.scrollTo({
                    top: offsetPosition,
                    behavior: "smooth"
                  });
                }
              }}
              className={`text-left px-3 py-2 rounded-lg transition-colors ${
                activeSection === id
                  ? "bg-green-600 text-white"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700"
              }`}
            >
              {id}
            </button>
            ))}
          </nav>
          <div className="h-px bg-gray-200 dark:bg-gray-800 my-3" />
          {/* Import/Export */}
          <div className="flex flex-col gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onImportCSV(f);
              }}
              className="block w-full text-sm text-gray-700 dark:text-gray-200"
            />
            <div className="flex gap-2">
              <button onClick={exportCSV} type="button" className="px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-800 dark:text-gray-100 hover:bg-gray-200 dark:hover:bg-gray-700">
                Export CSV
              </button>
              <button onClick={exportJSON} type="button" className="px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-800 dark:text-gray-100 hover:bg-gray-200 dark:hover:bg-gray-700">
                Export JSON
              </button>
            </div>
          </div>
        </aside>
        <div className="space-y-6">

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {sectionOrder.map((section) => (
            <SectionCard key={section} id={section} title={section}>
              <div ref={(el) => { sectionRefs.current[section] = el; }}></div>
              <Table>
                {(sections[section] || []).map(({ name, label, type = "text", placeholder, unit, min, max, step, options }) => {
                  const err = errors[name];
                  const value = form[name] ?? "";
                  return (
                    <tr key={name} className="border-b border-gray-100 dark:border-gray-800 align-top">
                      <Th>
                        <div className="flex items-start gap-2">
                          <span className="text-gray-800 dark:text-gray-100">{label}</span>
                        </div>
                      </Th>
                      <Td>
                        <div className="flex items-center gap-3">
                          {type === "select" ? (
                            <select
                              name={name}
                              value={value}
                              onChange={handleChange}
                              className={`${inputClasses} ${err ? "border-red-500 focus:ring-red-400" : ""}`}
                            >
                              <option value="">Select currency</option>
                              {options?.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type={type}
                              name={name}
                              placeholder={placeholder ?? ""}
                              value={value}
                              min={min as any}
                              max={max as any}
                              step={step as any}
                              onChange={handleChange}
                              className={`${inputClasses} ${err ? "border-red-500 focus:ring-red-400" : ""}`}
                            />
                          )}
                          {unit && (
                            <span className="text-sm text-gray-600 dark:text-gray-300 whitespace-nowrap">{unit}</span>
                          )}
                        </div>
                        {err && (
                          <div className="mt-1 text-xs text-red-600 dark:text-red-400">{err}</div>
                        )}
                      </Td>
                    </tr>
                  );
                })}
              </Table>
            </SectionCard>
          ))}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="submit"
              className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg shadow disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Running Analysis...
                </>
              ) : (
                "Run Cost Analysis"
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                console.log("Current form values:", form);
                alert("Form values logged to console.");
              }}
              className="px-6 py-3 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 font-semibold rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-200 dark:hover:bg-gray-700"
            >
              Review Inputs
            </button>
            <button
              type="button"
              onClick={() => {
                setForm(defaultForm);
                setErrors({});
                setSubmitSuccess(false);
              }}
              className="px-6 py-3 bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 font-semibold rounded-lg border border-red-200 dark:border-red-700 hover:bg-red-200 dark:hover:bg-red-800"
            >
              Reset Form
            </button>
          </div>
        </form>
        </div>
      </div>
    </div>
  );
};

export default CostAnalysis;