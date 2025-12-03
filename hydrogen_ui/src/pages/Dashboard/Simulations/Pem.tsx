import { useState, useEffect } from "react";
import CSVStructureModal from '../../../components/CSVStructureModal';
import { PieChartCard } from "../../../components/PieChartCard";
import { useNavigate, useLocation } from "react-router-dom";
import Papa from "papaparse";
import type { ParseResult } from "papaparse";
import InfoButton from "../../../components/InfoButton";
import { getDefaultDateRange } from "../../../utils/dateUtils";

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;

type WaterSourceEmission = {
  "Waste Water"?: number;
  "Sea Water"?: number;
  "Ground Water"?: number;
  "Tap Water"?: number;
};

type PemType = {
  operatingDays: number;
  plantCapacity: number;
  oxygenProduction: number;
  hydrogenProduction: number;
  waterConsumption: number;
  electricityConsumption: number;
  embodiedEmission: number;
  fugitiveEmission: number;
  waterSourceEmission: WaterSourceEmission;
};

const defaultPem: PemType = {
  operatingDays: 0,
  plantCapacity: 0,
  oxygenProduction: 8,
  hydrogenProduction: 1,
  waterConsumption: 10.8,
  electricityConsumption: 55.7,
  embodiedEmission: 0.02205,
  fugitiveEmission: 0.034340091,
  waterSourceEmission: {
    "Waste Water": 0.001182,
    "Sea Water": 0.005585,
    "Ground Water": 0.0010875,
    "Tap Water": 0.0003575,
  },
};

// Water Source Row Component
const WaterSourceRow = ({ 
  src, 
  mixPlaceholder, 
  inputClasses, 
  getWaterSourceValue, 
  waterSourceMix, 
  setCustomPem, 
  setWaterSourceMix 
}: {
  src: keyof WaterSourceEmission;
  mixPlaceholder: string;
  inputClasses: string;
  getWaterSourceValue: (src: keyof WaterSourceEmission) => string | number;
  waterSourceMix: Record<keyof WaterSourceEmission, number>;
  setCustomPem: React.Dispatch<React.SetStateAction<PemType>>;
  setWaterSourceMix: React.Dispatch<React.SetStateAction<Record<keyof WaterSourceEmission, number>>>;
}) => {
  const handleWaterSourceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCustomPem((prev) => ({
      ...prev,
      waterSourceEmission: {
        ...prev.waterSourceEmission,
        [src]: Number.parseFloat(e.target.value),
      },
    }));
  };
  
  const handleWaterMixChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setWaterSourceMix((prev) => ({
      ...prev,
      [src]: Number.parseFloat(e.target.value),
    }));
  };

  return (
    <div className="grid grid-cols-3 gap-2 items-center">
      <span className="text-sm">{src}</span>
      {/* Per-source EF (custom or default placeholder) */}
      <input
        type="number"
        className={inputClasses + " w-full"}
        placeholder={String(defaultPem.waterSourceEmission[src] ?? "")}
        value={getWaterSourceValue(src)}
        onChange={handleWaterSourceChange}
      />
      {/* Mix % */}
      <input
        type="number"
        className={inputClasses + " w-full"}
        placeholder={mixPlaceholder}
        value={waterSourceMix[src] ?? 0}
        onChange={handleWaterMixChange}
      />
    </div>
  );
};

const Pem = () => {
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  // Fetch all PEM simulations for autofill dropdown
  useEffect(() => {
    const fetchAllSimulations = async () => {
      try {
        const token = localStorage.getItem("access_token");
        if (!token) return;
        const response = await fetch(`${apiBaseUrl}/pemsimulation/list/`, {
          headers: { "Authorization": `Bearer ${token}` },
        });
        if (response.ok) {
          const sims = await response.json();
          setAllSimulations(sims);
        }
      } catch (err) {
        console.error("Error fetching PEM simulations:", err);
      }
    };
    fetchAllSimulations();
  }, []);
  // Autofill dropdown state for simulation search
  const [allSimulations, setAllSimulations] = useState<any[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  
  // Get method ID and other data from navigation state
  const methodId = location.state?.methodId;
  const methodName = location.state?.methodName;
  const purity = location.state?.purity;
  const simulationName = location.state?.simulationName;
  
  // Check if we're editing an existing simulation
  const simulationId = location.pathname.split('/').pop();
  const isEditing = !Number.isNaN(Number(simulationId)) && simulationId !== 'pem';
  console.log('URL pathname:', location.pathname);
  console.log('Extracted simulationId:', simulationId);
  console.log('isEditing:', isEditing);

  // Operating days date range state with dynamic defaults
  const defaultDates = getDefaultDateRange();
  const [operatingStartDate, setOperatingStartDate] = useState<string>(defaultDates.startDate);
  const [operatingEndDate, setOperatingEndDate] = useState<string>(defaultDates.endDate);

  // Calculate days from date range (inclusive of both start and end dates)
  const calcOperatingDays = (start: string, end: string) => {
    if (!start || !end) return 0;
    const startDate = new Date(start);
    const endDate = new Date(end);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate < startDate) return 0;
    // Calculate the difference in days and add 1 to include both start and end dates
    const timeDiff = endDate.getTime() - startDate.getTime();
    const daysDiff = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
    return daysDiff + 1; // +1 to make it inclusive of both dates
  };

  // Section selection state for PEM and GHCI
  const [sectionSelection] = useState<{ pem: boolean; ghci: boolean }>({
    pem: true,
    ghci: true,
  });
  // Removed mode state - all fields are now editable by default
  // Legacy single-select (kept for default mode / compatibility)
  const [waterSource, setWaterSource] = useState<keyof WaterSourceEmission>("Waste Water");
  // NEW: Weighted mix for custom mode
  const [waterSourceMix, setWaterSourceMix] = useState<Record<keyof WaterSourceEmission, number>>({
    "Waste Water": 100,
    "Ground Water": 0,
    "Tap Water": 0,
    "Sea Water": 0,
  });
  const [customPem, setCustomPem] = useState<PemType>({ ...defaultPem });
  const [customEnergyGridMix, setCustomEnergyGridMix] = useState<{ [key: string]: { value?: number; ef?: number } }>(
    {}
  );
  const [isLoadingSimulation, setIsLoadingSimulation] = useState(false);
  const [loadSimulationId, setLoadSimulationId] = useState<string>("");
  const [isLoadingSimulationData, setIsLoadingSimulationData] = useState(false);
  const [showEnergyGridPieChart, setShowEnergyGridPieChart] = useState(false);

  // Update operatingDays in customPem when date range changes
  useEffect(() => {
    const days = calcOperatingDays(operatingStartDate, operatingEndDate);
    setCustomPem((prev) => ({ ...prev, operatingDays: days }));
  }, [operatingStartDate, operatingEndDate]);

  // Load existing simulation data when editing
  useEffect(() => {
    console.log('useEffect triggered - isEditing:', isEditing, 'simulationId:', simulationId);
    if (isEditing && simulationId) {
      const loadSimulationData = async () => {
        try {
          console.log('Loading simulation data for ID:', simulationId);
          setIsLoadingSimulation(true);
          const token = localStorage.getItem("access_token");
          const response = await fetch(`${apiBaseUrl}/pemsimulation/input/${simulationId}/`, {
            headers: {
              "Authorization": `Bearer ${token}`,
            },
          });

          if (response.ok) {
            const data = await response.json();
            console.log('Loaded simulation data:', data);
            
            // Set the simulation name
            if (data.simulation_name) {
              // Store in history state for later use
              globalThis.history.replaceState(
                { ...globalThis.history.state, simulationName: data.simulation_name },
                ""
              );
            }

            // Load PEM input data
            if (data.pem_input) {
              const pemData = data.pem_input;
              console.log('Setting PEM data:', pemData);
              setCustomPem({
                operatingDays: pemData.operating_days || 0,
                plantCapacity: pemData.plant_capacity || 0,
                oxygenProduction: pemData.oxygen_production || 8,
                hydrogenProduction: pemData.hydrogen_production || 1,
                waterConsumption: pemData.water_consumption || 10.8,
                electricityConsumption: pemData.electricity_consumption || 55.7,
                embodiedEmission: pemData.embodied_emission || 0.02205,
                fugitiveEmission: pemData.fugitive_emission || 0.034340091,
                waterSourceEmission: pemData.water_source_emission || defaultPem.waterSourceEmission,
              });

              // Set water source
              if (pemData.water_source) {
                setWaterSource(pemData.water_source);
              }

              // Mode is no longer used - all fields are editable by default
            }

            // Load energy grid mix
            if (data.energy_grid_mix) {
              setCustomEnergyGridMix(data.energy_grid_mix);
            }

            // Load energy source mix
            if (data.energy_source_mix) {
              setCustomEnergySourceMix(data.energy_source_mix);
            }
          }
        } catch (error) {
          console.error("Error loading simulation data:", error);
          alert("Failed to load simulation data");
        } finally {
          setIsLoadingSimulation(false);
        }
      };

      loadSimulationData();
    }
  }, [isEditing, simulationId]);

  // Helper functions to reduce complexity
  const loadPemData = (pemData: any) => {
    setCustomPem({
      operatingDays: pemData.operating_days || 0,
      plantCapacity: pemData.plant_capacity || 0,
      oxygenProduction: pemData.oxygen_production || 8,
      hydrogenProduction: pemData.hydrogen_production || 1,
      waterConsumption: pemData.water_consumption || 10.8,
      electricityConsumption: pemData.electricity_consumption || 55.7,
      embodiedEmission: pemData.embodied_emission || 0.02205,
      fugitiveEmission: pemData.fugitive_emission || 0.034340091,
      waterSourceEmission: pemData.water_source_emission || defaultPem.waterSourceEmission,
    });
    if (pemData.water_source) setWaterSource(pemData.water_source);
  };

  const loadEnergyGridMix = (gridMix: any) => {
    const formattedGridMix: { [key: string]: { value?: number; ef?: number } } = {};
    const gridSources = ['biomass', 'coal', 'hydroelectric', 'oil_gas', 'nuclear', 'solar', 'wind'];
    for (const source of gridSources) {
      if (gridMix[source] !== undefined) {
        formattedGridMix[source.charAt(0).toUpperCase() + source.slice(1).replaceAll('_', ' & ')] = {
          value: gridMix[source],
          ef: gridMix[`${source}_ef`] || 0
        };
      }
    }
    setCustomEnergyGridMix(formattedGridMix);
  };

  const loadEnergySourceMix = (sourceMix: any) => {
    const formattedSourceMix: { [key: string]: number | undefined } = {};
    for (const key of Object.keys(sourceMix)) {
      formattedSourceMix[key] = sourceMix[key];
    }
    setCustomEnergySourceMix(formattedSourceMix);
  };

  const findSimulationByNumber = async (simulationId: string, token: string) => {
    const listResponse = await fetch(`${apiBaseUrl}/pemsimulation/list/`, {
      headers: { "Authorization": `Bearer ${token}` },
    });
    
    if (listResponse.ok) {
      const simulations = await listResponse.json();
      const targetSim = simulations.find((sim: any) => 
        sim.simulation_number === Number.parseInt(simulationId) || sim.id === simulationId
      );
      
      if (targetSim) {
        return fetch(`${apiBaseUrl}/pemsimulation/input/${targetSim.id}/`, {
          headers: { "Authorization": `Bearer ${token}` },
        });
      }
    }
    return null;
  };

  const processSimulationData = (data: any) => {
    console.log('Loaded simulation data:', data);
    
    // Set the simulation name
    if (data.simulation_name) {
      globalThis.history.replaceState(
        { ...globalThis.history.state, simulationName: data.simulation_name },
        ""
      );
    }

    // Load all data using helper functions
    if (data.pem_input) loadPemData(data.pem_input);
    if (data.water_source_mix) setWaterSourceMix(data.water_source_mix);
    if (data.operating_days_range) {
      setOperatingStartDate(data.operating_days_range.start || "");
      setOperatingEndDate(data.operating_days_range.end || "");
    }
    if (data.energy_grid_mix) loadEnergyGridMix(data.energy_grid_mix);
    if (data.energy_source_mix) loadEnergySourceMix(data.energy_source_mix);

    alert("Simulation data loaded successfully!");
    setLoadSimulationId("");
  };

  // Function to load simulation data by ID
  const loadSimulationById = async (simulationId: string) => {
    if (!simulationId.trim()) {
      alert("Please enter a simulation ID or number");
      return;
    }

    try {
      setIsLoadingSimulationData(true);
      const token = localStorage.getItem("access_token");
      if (!token) {
        throw new Error("No access token found");
      }
      
      // Try to fetch by ID first, then by simulation number
      let response = await fetch(`${apiBaseUrl}/pemsimulation/input/${simulationId}/`, {
        headers: { "Authorization": `Bearer ${token}` },
      });

      // If not found by ID, try to find by simulation number
      if (!response.ok && response.status === 404) {
        const foundResponse = await findSimulationByNumber(simulationId, token);
        if (!foundResponse) {
          throw new Error("Simulation not found");
        }
        response = foundResponse;
      }

      if (response.ok) {
        const data = await response.json();
        processSimulationData(data);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to load simulation");
      }
    } catch (error) {
      console.error("Error loading simulation data:", error);
      alert(`Failed to load simulation: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsLoadingSimulationData(false);
    }
  };

 
  const waterSourceOptions: (keyof WaterSourceEmission)[] = ["Waste Water", "Ground Water", "Tap Water", "Sea Water"];

  const pemUnits: { [key in keyof PemType]: string } = {
    operatingDays: "days",
    waterConsumption: "kg",
    electricityConsumption: "kWh",
    embodiedEmission: "kg CO₂eq/kg H₂",
    plantCapacity: "kg H₂/day",
    oxygenProduction: "kg",
    hydrogenProduction: "kg",
    fugitiveEmission: "kg",
    waterSourceEmission: "kg CO₂eq/kg H₂",
  };

  const EnergyGridMix = [
    { name: "Biomass", value: 1.48, ef: 0.15 },
    { name: "Coal", value: 73.71, ef: 0.97 },
    { name: "Hydroelectric", value: 8.01, ef: 0.024 },
    { name: "Oil & Gas", value: 2.46, ef: 0.72 },
    { name: "Nuclear", value: 2.76, ef: 0.006 },
    { name: "Solar", value: 6.94, ef: 0.053 },
    { name: "Wind", value: 4.64, ef: 0.011 },
  ];

  const defaultEnergySourceMix: { [key: string]: number } = {
    grid: 100,
    biomass: 0,
    coal: 0,
    hydroelectric: 0,
    natural_gas: 0,
    nuclear: 0,
    oil: 0,
    solar: 0,
    wind: 0,
  };

  const [customEnergySourceMix, setCustomEnergySourceMix] = useState<{ [key: string]: number | undefined }>(
    Object.keys(defaultEnergySourceMix).reduce((acc, key) => {
      acc[key] = undefined;
      return acc;
    }, {} as { [key: string]: number | undefined })
  );

  // Helpers for weighted water EF
  const getWaterEF = (src: keyof WaterSourceEmission) =>
    (customPem.waterSourceEmission[src] ?? defaultPem.waterSourceEmission[src]) ?? 0;

  const mixSum = (["Waste Water", "Ground Water", "Tap Water", "Sea Water"] as (keyof WaterSourceEmission)[]).reduce(
    (acc, s) => acc + (waterSourceMix[s] ?? 0),
    0
  );

  const weightedWaterEF =
    mixSum > 0
      ? (["Waste Water", "Ground Water", "Tap Water", "Sea Water"] as (keyof WaterSourceEmission)[]).reduce(
          (acc, s) => acc + getWaterEF(s) * (waterSourceMix[s] ?? 0),
          0
        ) / mixSum
      : 0;

  const tableWrapperClasses = "overflow-x-auto overflow-y-visible shadow-md rounded-lg";
  const tableClasses = "min-w-full border-collapse";
  const thClasses =
    "text-left px-4 py-3 text-sm font-medium text-gray-700 bg-gray-100 dark:bg-gray-800 dark:text-gray-100";
  const tdClasses = "px-4 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100";
  const inputClasses =
    "border border-gray-300 dark:border-gray-700 rounded px-2 py-1 w-1/2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-300 dark:focus:ring-blue-700";

  // Removed handleModeChange - all fields are now editable by default

  const handleChange = (key: keyof PemType, value: number) => {
    if (key === "waterSourceEmission") return;
    setCustomPem({ ...customPem, [key]: value });
  };

  const getInputValue = (key: string) => {
  const getStringValue = (value: unknown) => {
    if (value === undefined) return "";
    if (typeof value === 'object' && value !== null) {
      return JSON.stringify(value);
    }
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      return String(value);
    }
    return "";
  };
    
    // Always return the current custom values
    const value = (customPem as Record<string, unknown>)[key];
    return getStringValue(value);
  };

  const getPlaceholderValue = (key: string) => {
    // Always show default values as placeholders
    const value = (defaultPem as Record<string, unknown>)[key];
    if (value === undefined) return "";
    if (typeof value === 'object' && value !== null) {
      return JSON.stringify(value);
    }
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      return String(value);
    }
    return "";
  };

  const getWaterSourceValue = (src: keyof WaterSourceEmission) => {
    // Always return the current custom values
    return customPem.waterSourceEmission[src] ?? "";
  };


  // ---------- CSV IMPORT HELPERS ----------
  const toNumber = (val?: string) => {
    if (val == null) return undefined;
    const cleaned = String(val).trim().replace(",", ".");
    if (cleaned === "") return undefined;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : undefined;
  };

  const validWaterSource = (v?: string): v is keyof WaterSourceEmission =>
    v === "Waste Water" || v === "Sea Water" || v === "Ground Water" || v === "Tap Water";

  const SD_KEY_MAP: Record<string, string> = {
    biomass: "Biomass",
    coal: "Coal",
    hydroelectric: "Hydroelectric",
    oil_gas: "Oil & Gas",
    nuclear: "Nuclear",
    solar: "Solar",
    wind: "Wind",
  };

  const parsePemInputs = (row: Record<string, string>, next: Partial<PemType>) => {
    for (const k of [
      "operatingDays",
      "waterConsumption",
      "electricityConsumption",
      "embodiedEmission",
      "plantCapacity",
      "oxygenProduction",
      "hydrogenProduction",
      "fugitiveEmission",
    ] as (keyof PemType)[]) {
      const v = toNumber(row[k as string]);
      if (v !== undefined) (next as Record<string, unknown>)[k] = v;
    }
  };

  const parseWaterSourceEmission = (row: Record<string, string>, next: Partial<PemType>) => {
    const ws = row["waterSource"]?.trim();
    const wse = toNumber(row["waterSourceEmission"]);
    if (validWaterSource(ws)) {
      setWaterSource(ws);
      if (wse !== undefined) {
        next.waterSourceEmission = { ...next.waterSourceEmission, [ws]: wse };
      }
    } else if (wse !== undefined && ws) {
      console.warn(`Unknown waterSource '${ws}'. Using currently selected source: ${waterSource}`);
      next.waterSourceEmission = { ...next.waterSourceEmission, [waterSource]: wse };
    }

    for (const src of ["Waste Water", "Ground Water", "Tap Water", "Sea Water"]) {
      const key = `ef_${src.replaceAll(" ", "_")}`;
      const vef = toNumber(row[key]);
      if (vef !== undefined) {
        next.waterSourceEmission = { ...next.waterSourceEmission, [src]: vef };
      }
    }
  };

  const parseWaterSourceMix = (row: Record<string, string>) => {
    let mixProvided = false;
    let mixTotal = 0;
    const nextMix: Record<keyof WaterSourceEmission, number> = { "Waste Water": 0, "Ground Water": 0, "Tap Water": 0, "Sea Water": 0 };
    for (const src of ["Waste Water", "Ground Water", "Tap Water", "Sea Water"] as (keyof WaterSourceEmission)[]) {
      const key = `waterMix_${src.replaceAll(" ", "_")}`;
      const v = toNumber(row[key]);
      if (v !== undefined) {
        nextMix[src] = v;
        mixProvided = true;
        mixTotal += v;
      }
    }
    return { mixProvided, mixTotal, nextMix };
  };

  const parseEnergyGridMix = (row: Record<string, string>) => {
    let nextEnergyGridMix = { ...customEnergyGridMix };
    for (const [csvKey, displayName] of Object.entries(SD_KEY_MAP)) {
      const v = toNumber(row[`${csvKey}_value`]);
      const ef = toNumber(row[`${csvKey}_ef`]);
      if (v !== undefined || ef !== undefined) {
        nextEnergyGridMix = {
          ...nextEnergyGridMix,
          [displayName]: {
            value: v ?? nextEnergyGridMix[displayName]?.value,
            ef: ef ?? nextEnergyGridMix[displayName]?.ef,
          },
        };
      }
    }
    return nextEnergyGridMix;
  };

  const parseEnergySourceMix = (row: Record<string, string>) => {
    let esmProvided = false;
    const nextESM: { [key: string]: number | undefined } = { ...customEnergySourceMix };
    let esmSum = 0;
    for (const src of Object.keys(defaultEnergySourceMix)) {
      const v = toNumber(row[`mix_${src}`]);
      if (v !== undefined) {
        nextESM[src] = v;
        esmSum += v;
        esmProvided = true;
      }
    }
    return { esmProvided, esmSum, nextESM };
  };

  const handleCsvImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results: ParseResult<Record<string, string>>) => {
        try {
          const rows = results.data;
          if (!Array.isArray(rows) || rows.length === 0) {
            alert("CSV is empty or invalid.");
            return;
          }
          const row = rows[0];
          const next: Partial<PemType> = {
            ...customPem,
            waterSourceEmission: { ...customPem.waterSourceEmission },
          };

          parsePemInputs(row, next);
          parseWaterSourceEmission(row, next);
          const { mixProvided, mixTotal, nextMix } = parseWaterSourceMix(row);
          const nextEnergyGridMix = parseEnergyGridMix(row);
          const { esmProvided, esmSum, nextESM } = parseEnergySourceMix(row);

          setCustomPem(next as PemType);
          setCustomEnergyGridMix(nextEnergyGridMix);
          setCustomEnergySourceMix(nextESM);
          
          if (mixProvided) {
            setWaterSourceMix(nextMix);
            if (Math.round(mixTotal * 100) / 100 !== 100) {
              alert(`Note: Water Source Mix adds up to ${mixTotal}, expected 100.`);
            }
          }

          e.target.value = "";
          if (esmProvided && Math.round(esmSum * 100) / 100 !== 100) {
            alert(`Note: Energy Source Mix adds up to ${esmSum}, expected 100.`);
          }
        } catch (err: any) {
          console.error("CSV import error:", err);
          alert(`Failed to process CSV: ${err?.message ?? err}`);
        }
      },
      error: (err) => {
        console.error("Papa parse error:", err);
        alert(`Failed to parse CSV: ${err?.message ?? err}`);
      },
    });
  };

  const handleRunSimulation = async () => {
    try {
      if (!methodId) {
        throw new Error("Production method not selected. Please go back and select a methodology.");
      }
      
      const token = localStorage.getItem("access_token");
      if (!token) throw new Error("No access token found.");

      const pemValues = {
        operating_days: customPem.operatingDays ?? defaultPem.operatingDays,
        operating_days_range:
          operatingStartDate && operatingEndDate
            ? { start: operatingStartDate, end: operatingEndDate }
            : undefined,
        water_consumption: customPem.waterConsumption ?? defaultPem.waterConsumption,
        electricity_consumption: customPem.electricityConsumption ?? defaultPem.electricityConsumption,
        embodied_emission: customPem.embodiedEmission ?? defaultPem.embodiedEmission,
        plant_capacity: customPem.plantCapacity ?? defaultPem.plantCapacity,
        oxygen_production: customPem.oxygenProduction ?? defaultPem.oxygenProduction,
        hydrogen_production: customPem.hydrogenProduction ?? defaultPem.hydrogenProduction,
        fugitive_emission: customPem.fugitiveEmission ?? defaultPem.fugitiveEmission,
        water_source: waterSource,
        water_source_emission: weightedWaterEF,
      };

      // Get simulationName from navigation state if present
      let simulationName = "";
      try {
        simulationName = globalThis.history.state?.usr?.simulationName ?? "";
      } catch {}
      const simulationData = {
        mode: "custom", // Always use custom mode since all fields are editable
        pem_input: pemValues,
        EnergyGridMix: EnergyGridMix.map((src) => ({
          name: src.name,
          value: customEnergyGridMix[src.name]?.value ?? src.value,
          ef: customEnergyGridMix[src.name]?.ef ?? src.ef,
        })),
        energySourceMix: Object.keys(defaultEnergySourceMix).map((src) => ({
          name: src,
          percentage: customEnergySourceMix[src] ?? defaultEnergySourceMix[src],
        })),
        method: methodId || 1, // Use passed method ID or fallback to 1
        name: simulationName,
      };


      console.log("📤 Sending simulation data:", simulationData);

      const response = await fetch(`${apiBaseUrl}/pemsimulation/pem/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(simulationData),
      });

        if (!response.ok) {
        const text = await response.text();
        throw new Error(`Backend error: ${response.status} ${text}`);
      }

      const data = await response.json();
      console.log("✅ Simulation result:", data);

      const simulationId = data.simulation_id ?? data.id;
      const simulationNumber = data.simulation_number ?? 1;
      if (!simulationId) throw new Error("Simulation ID missing in response");

      navigate(`/dashboard/simulations/pem/results/${simulationId}`, {
        state: {
          ...data,
          simulationNumber,
        },
      });
    } catch (err) {
      console.error("⚠️ Simulation error:", err);
      alert(err instanceof Error ? err.message : "Unknown error");
    }
  };

  if (isLoadingSimulation) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">Loading simulation data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10 bg-transparent text-gray-900 dark:text-gray-100 transition-colors duration-300 ml-4 mr-4">
      <CSVStructureModal open={csvModalOpen} onClose={() => setCsvModalOpen(false)} />
      {/* Back button and method info */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <button
          onClick={() => navigate("/dashboard/simulations/new")}
          className="px-4 py-2 bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-100 hover:bg-gray-300 dark:hover:bg-gray-700 rounded transition"
        >
          ← Back to Simulations
        </button>
      </div>

      {/* Simulation Info Header */}
      <div className="bg-gradient-to-r from-blue-50 to-green-50 dark:from-blue-900/20 dark:to-green-900/20 p-6 rounded-lg border border-blue-200 dark:border-blue-700">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          PEM Electrolysis Simulation
        </h1>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Methodology</h3>
            <p className="text-lg font-semibold text-blue-600 dark:text-blue-400">{methodName || "PEM Electrolysis"}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Hydrogen Purity</h3>
            <p className="text-lg font-semibold text-green-600 dark:text-green-400">{purity || "99.999%"}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Simulation Name</h3>
            <p className="text-lg font-semibold text-purple-600 dark:text-purple-400">{simulationName || "New PEM Simulation"}</p>
          </div>
        </div>
      </div>

      {/* Section Selection */}
      {/* Load Existing Simulation */}
      <section>
        <h2 className="text-lg font-semibold mb-4">Load Existing Simulation</h2>
        <div className="flex gap-4 items-start">
          <div className="relative" style={{minWidth: '16rem'}}>
            <label htmlFor="load-simulation-id" className="block mb-2 font-medium text-gray-100">Simulation:</label>
            <input
              id="load-simulation-id"
              type="text"
              value={loadSimulationId}
              onChange={e => {
                setLoadSimulationId(e.target.value);
                setShowDropdown(true);
              }}
              placeholder="Enter name or no"
              className="custom-select-menu custom-select-arrow w-full text-lg bg-gray-800 text-gray-100 border-green-400 focus:border-green-500 focus:ring-2 focus:ring-green-500 rounded-xl placeholder-gray-400"
              autoComplete="off"
              onFocus={() => setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
            />
            {/* Autofill dropdown */}
            {showDropdown && loadSimulationId && (
              <div className="absolute left-0 right-0 mt-1 z-10 bg-gray-900 border border-gray-800 rounded-lg shadow-lg max-h-96 overflow-y-auto">
                {allSimulations
                  .filter(sim => {
                    const val = loadSimulationId.toLowerCase();
                    return (
                      sim.name?.toLowerCase().includes(val) ||
                      (sim.simulation_number != null && String(sim.simulation_number).includes(val))
                    );
                  })
                  .map(sim => (
                    <button
                      key={sim.id}
                      className="w-full text-left px-4 py-2 mb-1 rounded-lg transition-colors duration-150 font-semibold text-gray-100 hover:bg-gray-800 focus:bg-blue-700 focus:text-white"
                      onMouseDown={() => {
                        setLoadSimulationId(sim.name ? sim.name : String(sim.simulation_number));
                        setShowDropdown(false);
                      }}
                      style={{outline: 'none'}}
                    >
                      <span className="block text-lg">{sim.name ? sim.name : `Simulation #${sim.simulation_number}`}</span>
                      <span className="block text-xs text-gray-400">#{sim.simulation_number}</span>
                    </button>
                  ))}
              </div>
            )}
          </div>
          <button
            className="px-6 py-3 text-lg font-semibold bg-green-600 text-white rounded-xl hover:bg-green-700 focus:bg-green-800 focus:ring-2 focus:ring-green-500 transition mt-8"
            style={{minWidth: '8rem', width: 'fit-content'}}
            onClick={() => {
              // Find simulation by name or number
              const sim = allSimulations.find(s =>
                s.name === loadSimulationId || String(s.simulation_number) === loadSimulationId
              );
              setShowDropdown(false);
              if (sim) {
                loadSimulationById(sim.id);
              } else {
                loadSimulationById(loadSimulationId);
              }
            }}
            disabled={!loadSimulationId || isLoadingSimulationData}
          >
            {isLoadingSimulationData ? "Loading..." : "Load Simulation"}
          </button>
        </div>
      </section>

      {/* Load Default Values */}
      <section>
        <div className="flex gap-4 items-center">
          <button
            onClick={() => {
              setCustomPem({ ...defaultPem });
              setWaterSourceMix({
                "Waste Water": 100,
                "Ground Water": 0,
                "Tap Water": 0,
                "Sea Water": 0,
              });
              setCustomEnergyGridMix({});
              setCustomEnergySourceMix(
                Object.keys(defaultEnergySourceMix).reduce((acc, key) => {
                  acc[key] = undefined;
                  return acc;
                }, {} as { [key: string]: number | undefined })
              );
              setOperatingStartDate("");
              setOperatingEndDate("");
            }}
            className="px-6 py-2 bg-green-700 text-white font-medium rounded hover:bg-green-800 dark:bg-green-700 dark:hover:bg-green-800 transition"
          >
            Load Default Values
          </button>
        </div>
      </section>

      {/* CSV Import (no template UI) */}
      <section>
        <label htmlFor="csv-import" className="block mb-2 font-medium">Import Inputs from CSV</label>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            id="csv-import"
            type="file"
            accept="text/csv,.csv"
            onChange={handleCsvImport}
            className="sm:flex-1"
          />
          <button
            className="px-6 py-2 bg-theme-primary text-white font-medium rounded hover:bg-green-600 dark:bg-green-700 dark:hover:bg-green-800 transition"
            onClick={() => setCsvModalOpen(true)}
          >
            View/Download CSV Structure
          </button>
        </div>
      </section>

      {/* PEM Inputs, Source Detailing, and Energy Source Mix */}
      {sectionSelection.pem && (
        <>
          <section>
            <h2 className="text-lg font-semibold mb-4">PEM Simulation Inputs</h2>
            <div className={tableWrapperClasses + " bg-gray-100 dark:bg-gray-800"}>
              <table className={tableClasses}>
                <thead>
                  <tr>
                    <th className={thClasses}>Parameter</th>
                    <th className={thClasses}>Value</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(defaultPem).map(([key]) => (
                    <tr key={key} className="bg-white hover:bg-blue-50 transition">
                      <td className={`${tdClasses} font-medium capitalize`}>
                        <div className="flex items-center gap-2">
                          <span>{key.replaceAll(/([A-Z])/g, " $1")}</span>
                          {key === "operatingDays" && (
                            <InfoButton 
                              content="The number of days the plant operates per year. This affects total production and emissions calculations. You can either enter dates or manually input the number of days."
                              title="Operating Days"
                            />
                          )}
                          {key === "plantCapacity" && (
                            <InfoButton 
                              content="The total capacity of the hydrogen production plant in kg H₂ per day. This is the maximum daily production capacity."
                              title="Plant Capacity"
                            />
                          )}
                          {key === "oxygenProduction" && (
                            <InfoButton 
                              content="The oxygen production rate in kg O₂ per day. This is a key parameter for emissions calculations."
                              title="Oxygen Production"
                            />
                          )}
                          {key === "hydrogenProduction" && (
                            <InfoButton 
                              content="The actual hydrogen production rate in kg H₂ per day. This should be less than or equal to the plant capacity."
                              title="Hydrogen Production"
                            />
                          )}
                          {key === "waterConsumption" && (
                            <InfoButton 
                              content="Water consumption rate in kg water per kg H₂ produced. Typical values range from 9-11 kg water/kg H₂."
                              title="Water Consumption"
                            />
                          )}
                          {key === "electricityConsumption" && (
                            <InfoButton 
                              content="Electricity consumption rate in kWh per kg H₂ produced. This is a key parameter for emissions calculations."
                              title="Electricity Consumption"
                            />
                          )}
                          {key === "embodiedEmission" && (
                            <InfoButton 
                              content="The embodied emissions from the production plant and equipment, measured in kg CO₂e per kg H₂ produced. These are typically short-lived carbon emissions that occur during plant construction."
                              title="Embodied Emission"
                            />
                          )}
                          {key === "fugitiveEmission" && (
                            <InfoButton 
                              content="The fugitive emissions from leaks and other unintentional releases from the production plant, measured in kg CO₂e per kg H₂ produced. These are often harder to quantify and can occur in various stages of the production process."
                              title="Fugitive Emission"
                            />
                          )}
                          {key === "waterSourceEmission" && (
                            <InfoButton 
                              content="The emission factors for the various water sources used in the production process, measured in kg CO₂e per kg H₂ produced. These are used to calculate the weighted emission factor for the water sources."
                              title="Water Source Emission"
                            />
                          )}
                        </div>
                      </td>
                      <td className={tdClasses}>
                        {(() => {
                          if (key === "operatingDays") {
                            return (
                              <div className="flex flex-col gap-2">
                                <div className="flex items-center gap-2 w-full">
                                  <input
                                    type="date"
                                    className={inputClasses + " w-1/2 rounded"}
                                    value={operatingStartDate}
                                    onChange={e => setOperatingStartDate(e.target.value)}
                                    max={operatingEndDate || undefined}
                                  />
                                  <span className="w-auto text-center">to</span>
                                  <input
                                    type="date"
                                    className={inputClasses + " w-1/2 rounded"}
                                    value={operatingEndDate}
                                    onChange={e => setOperatingEndDate(e.target.value)}
                                    min={operatingStartDate || undefined}
                                  />
                                  <span className="text-xs text-gray-500 dark:text-gray-400 w-auto">({customPem.operatingDays || 0} days)</span>
                                </div>
                                <div className="text-xs text-gray-500 dark:text-gray-400">Selecting a date range will auto-fill the days.</div>
                                <div className="flex items-center gap-2 mt-1">
                                  <span>Or enter manually:</span>
                                  <input
                                    type="number"
                                    className={inputClasses + " w-32 rounded"}
                                    value={customPem.operatingDays || 0}
                                    // min={0}
                                    maxLength={5}
                                    onChange={e => handleChange("operatingDays", Number.parseInt(e.target.value) || 0)}
                                  />
                                  <span className="text-xs text-gray-500 dark:text-gray-400">days</span>
                                </div>
                              </div>
                            );
                          }
                          
                          if (key === "waterSourceEmission") {
                            return (
                          <div className="flex flex-col gap-2 w-full sm:w-1/2">
                            {/* Header row */}
                            <div className="grid grid-cols-3 gap-2 text-xs text-gray-600 dark:text-gray-300">
                              <span>Source</span>
                              <span>EF (kg CO₂eq/kg H₂)</span>
                              <span>Mix (%)</span>
                            </div>
                            {waterSourceOptions.map((src) => {
                              const mixPlaceholder = src === "Waste Water" ? "100" : "0";
                              return (
                                <WaterSourceRow
                                  key={src}
                                  src={src}
                                  mixPlaceholder={mixPlaceholder}
                                  inputClasses={inputClasses}
                                  getWaterSourceValue={getWaterSourceValue}
                                  waterSourceMix={waterSourceMix}
                                  setCustomPem={setCustomPem}
                                  setWaterSourceMix={setWaterSourceMix}
                                />
                              );
                            })}
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              Weighted EF: {weightedWaterEF.toFixed(6)} kg CO₂eq/kg H₂ (Mix sum: {mixSum}%)
                            </div>
                          </div>
                            );
                          }
                          
                          return (
                            <div className="flex items-center gap-2 w-full sm:w-1/2">
                              <input
                                type="number"
                                placeholder={getPlaceholderValue(key)}
                                value={getInputValue(key)}
                                className={inputClasses + " w-full"}
                                onChange={(e) => handleChange(key as keyof PemType, Number.parseFloat(e.target.value))}
                              />
                              <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">{pemUnits[key as keyof PemType]}</span>
                            </div>
                          );
                        })()}
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td colSpan={2} className="pt-2 pr-4 text-right align-bottom">
                      <span className="text-sm text-gray-700 dark:text-gray-300 font-semibold whitespace-nowrap">Operating Days: {customPem.operatingDays} {pemUnits.operatingDays}</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Energy Grid Mix */}
          <section>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">Energy Grid Mix</h2>
              <button
                onClick={() => setShowEnergyGridPieChart(!showEnergyGridPieChart)}
                className="px-6 py-3 bg-gradient-to-r from-green-700 to-green-800 text-white font-semibold rounded-lg shadow-lg hover:from-green-800 hover:to-green-900 hover:shadow-xl transform hover:scale-105 transition-all duration-200 flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {showEnergyGridPieChart ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
                  )}
                </svg>
                {showEnergyGridPieChart ? 'View Table' : 'View Pie Chart'}
              </button>
            </div>
            
            {showEnergyGridPieChart ? (
              <PieChartCard
                title=""
                unit="%"
                data={EnergyGridMix.map((src) => ({ 
                  name: src.name, 
                  value: customEnergyGridMix[src.name]?.value ?? src.value, 
                  unit: "%",
                  ef: customEnergyGridMix[src.name]?.ef ?? src.ef
                }))}
              />
            ) : (
              <div className={tableWrapperClasses + " bg-gray-100 dark:bg-gray-800"}>
              <table className={tableClasses}>
                <thead>
                  <tr>
                    <th className={thClasses}>Source</th>
                    <th className={thClasses}>Percentage (%)</th>
                    <th className={thClasses}>EF (kg CO₂eq/kWh)</th>
                  </tr>
                </thead>
                <tbody>
                  {EnergyGridMix.map((src) => (
                    <tr key={src.name} className="bg-white hover:bg-blue-50 transition">
                      <td className={tdClasses}>
                        <div className="flex items-center gap-2">
                          <span>{src.name.replaceAll(/([A-Z])/g, " $1")}</span>
                          {src.name === "Biomass" && (
                            <InfoButton 
                              content="The electricity production rate in kWh per kg H₂ produced. This is a key parameter for emissions calculations."
                              title="Grid Electricity"
                            />
                          )}
                          {src.name === "Coal" && (
                            <InfoButton 
                              content="The electricity production rate in kWh per kg H₂ produced. This is a key parameter for emissions calculations."
                              title="Grid Electricity"
                            />
                          )}
                          {src.name === "Hydroelectric" && (
                            <InfoButton 
                              content="The electricity production rate in kWh per kg H₂ produced. This is a key parameter for emissions calculations."
                              title="Grid Electricity"
                            />
                          )}
                          {src.name === "Oil & Gas" && (
                            <InfoButton 
                              content="The electricity production rate in kWh per kg H₂ produced. This is a key parameter for emissions calculations."
                              title="Grid Electricity"
                            />
                          )}
                          {src.name === "Nuclear" && (
                            <InfoButton 
                              content="The electricity production rate in kWh per kg H₂ produced. This is a key parameter for emissions calculations."
                              title="Grid Electricity"
                            />
                          )}
                          {src.name === "Solar" && (
                            <InfoButton 
                              content="The electricity production rate in kWh per kg H₂ produced. This is a key parameter for emissions calculations."
                              title="Grid Electricity"
                            />
                          )}
                          {src.name === "Wind" && (
                            <InfoButton 
                              content="The electricity production rate in kWh per kg H₂ produced. This is a key parameter for emissions calculations."
                              title="Grid Electricity"
                            />
                          )}
                        </div>
                      </td>
                      <td className={tdClasses}>
                        <div className="flex items-center gap-2 w-full sm:w-1/2">
                          <input
                            type="number"
                            className={inputClasses + " w-full"}
                            placeholder={String(src.value)}
                            value={customEnergyGridMix[src.name]?.value ?? src.value}
                            onChange={(e) =>
                              setCustomEnergyGridMix({
                                ...customEnergyGridMix,
                                [src.name]: { ...customEnergyGridMix[src.name], value: Number.parseFloat(e.target.value) },
                              })
                            }
                          />
                          <span className="text-xs text-gray-500 dark:text-gray-400">%</span>
                        </div>
                      </td>
                      <td className={tdClasses}>
                        <div className="flex items-center gap-2 w-full sm:w-1/2">
                          <input
                            type="number"
                            className={inputClasses + " w-full"}
                            placeholder={String(src.ef)}
                            value={customEnergyGridMix[src.name]?.ef ?? src.ef}
                            onChange={(e) =>
                              setCustomEnergyGridMix({
                                ...customEnergyGridMix,
                                [src.name]: { ...customEnergyGridMix[src.name], ef: Number.parseFloat(e.target.value) },
                              })
                            }
                          />
                          <span className="text-xs text-gray-500 dark:text-gray-400">kg CO₂eq/kWh</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {/* Show operatingDays value inside the table container, bottom right, styled same as PEM Inputs */}
              <div className="pt-2 pr-4 text-right align-bottom">
                <span className="text-sm text-gray-700 dark:text-gray-300 font-semibold whitespace-nowrap">Operating Days: {customPem.operatingDays} {pemUnits.operatingDays}</span>
              </div>
            </div>
            )}
          </section>

          {/* Energy Source Mix */}
          <section>
            <h2 className="text-lg font-semibold mb-4">Energy Source Mix</h2>
            <div className={tableWrapperClasses + " bg-gray-100 dark:bg-gray-800"}>
              <table className={tableClasses}>
                <thead>
                  <tr>
                    <th className={thClasses}>Source</th>
                    <th className={thClasses}>Percentage (%)</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.keys(defaultEnergySourceMix).map((src) => (
                    <tr key={src} className="bg-white hover:bg-blue-50 transition">
                      <td className={tdClasses}>
                        <div className="flex items-center gap-2">
                          <span>{src.charAt(0).toUpperCase() + src.slice(1)}</span>
                          {src === "grid" && (
                            <InfoButton 
                              content="The percentage of electricity sourced from the grid. This represents the main electricity supply for hydrogen production."
                              title="Grid Electricity"
                            />
                          )}
                          {src === "biomass" && (
                            <InfoButton 
                              content="The percentage of electricity sourced from biomass energy. Biomass is renewable but has specific emission factors."
                              title="Biomass Energy"
                            />
                          )}
                          {src === "coal" && (
                            <InfoButton 
                              content="The percentage of electricity sourced from coal. Coal has high emission factors and is considered a high-carbon energy source."
                              title="Coal Energy"
                            />
                          )}
                          {src === "hydroelectric" && (
                            <InfoButton 
                              content="The percentage of electricity sourced from hydroelectric power. This is a renewable energy source with low emissions."
                              title="Hydroelectric Energy"
                            />
                          )}
                          {src === "natural_gas" && (
                            <InfoButton 
                              content="The percentage of electricity sourced from natural gas. Natural gas has lower emissions than coal but higher than renewables."
                              title="Natural Gas Energy"
                            />
                          )}
                          {src === "nuclear" && (
                            <InfoButton 
                              content="The percentage of electricity sourced from nuclear power. Nuclear has very low operational emissions but high infrastructure requirements."
                              title="Nuclear Energy"
                            />
                          )}
                          {src === "oil" && (
                            <InfoButton 
                              content="The percentage of electricity sourced from oil. Oil has high emission factors and is considered a high-carbon energy source."
                              title="Oil Energy"
                            />
                          )}
                          {src === "solar" && (
                            <InfoButton 
                              content="The percentage of electricity sourced from solar power. Solar is a renewable energy source with very low emissions."
                              title="Solar Energy"
                            />
                          )}
                          {src === "wind" && (
                            <InfoButton 
                              content="The percentage of electricity sourced from wind power. Wind is a renewable energy source with very low emissions."
                              title="Wind Energy"
                            />
                          )}
                        </div>
                      </td>
                      <td className={tdClasses}>
                        <div className="flex items-center gap-2 w-1/2">
                          <input
                            type="number"
                            placeholder={String(defaultEnergySourceMix[src])}
                            value={customEnergySourceMix[src] ?? defaultEnergySourceMix[src]}
                            className={inputClasses}
                            onChange={(e) =>
                              setCustomEnergySourceMix({
                                ...customEnergySourceMix,
                                [src]: Number.parseFloat(e.target.value),
                              })
                            }
                          />
                          <span className="text-xs text-gray-500 dark:text-gray-400">%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {/* Show operatingDays value inside the table container, bottom right, styled same as PEM Inputs */}
              <div className="pt-2 pr-4 text-right align-bottom">
                <span className="text-sm text-gray-700 dark:text-gray-300 font-semibold whitespace-nowrap">Operating Days: {customPem.operatingDays} {pemUnits.operatingDays}</span>
              </div>
            </div>
          </section>
        </>
      )}

      {/* Run Simulation */}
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

export default Pem;
