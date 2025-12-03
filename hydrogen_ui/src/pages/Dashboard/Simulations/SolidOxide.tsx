
import { useState, useEffect } from "react";
import { PieChartCard } from "../../../components/PieChartCard";
import { useNavigate, useLocation } from "react-router-dom";
import Papa from "papaparse";
import type { ParseResult } from "papaparse";
import InfoButton from "../../../components/InfoButton";
import { getDefaultDateRange } from "../../../utils/dateUtils";



const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;

type WaterSourceEmission = {
  "Potable Water"?: number;
  "Ground Water"?: number;
  "Sea Water"?: number;
  "Surface Water"?: number;
  "Waste Water"?: number;
  
};

type SolidOxideType = {
  operatingDays: number;
  plantCapacity: number;
  waterConsumption: number;
  electricityConsumption: number;
  thermalConsumption: number;
  embodiedEmission: number;
  naturalGasSource: number;
  heatSourceType: string;
  heatSourceValue: number;
  customValue: number;
  customEF: number;
  oxygenProduction: number;
  hydrogenProduction: number;
  fugitiveEmission: number;
  waterSourceEmission: WaterSourceEmission;
};

const defaultWaterEF = {
  "Surface Water": 0.000551655,
  "Ground Water": 0.001078869,         
  "Sea Water": 0.005601805,            
  "Potable Water": 0.000358576,        
  "Waste Water": 0.001125714,
};

const waterSourceOptions = Object.keys(defaultWaterEF) as (keyof typeof defaultWaterEF)[];

const waterConsumptionBySource: Record<keyof typeof defaultWaterEF, number> = {
  "Surface Water": 21.4355,
  "Ground Water": 21.5712,
  "Sea Water": 40.6925,
  "Potable Water": 21.3358,
  "Waste Water": 0,
};

const isWaterSourceOption = (value?: string): value is keyof typeof defaultWaterEF =>
  typeof value === "string" && waterSourceOptions.includes(value as keyof typeof defaultWaterEF);

const electricityDefaultsByHeatSource = {
  Electricity: 44.5,
  "Natural Gas": 40,
  "Waste Heat": 40,
} as const;

const getDefaultElectricityConsumption = (heatSourceType?: string) =>
  electricityDefaultsByHeatSource[heatSourceType as keyof typeof electricityDefaultsByHeatSource] ?? 40;

const heatSourceValueDefaults = {
  Electricity: 4.5,
  "Natural Gas": 1.08,
  "Waste Heat": 7.5,
} as const;

const getDefaultHeatSourceValue = (heatSourceType?: string) =>
  heatSourceValueDefaults[heatSourceType as keyof typeof heatSourceValueDefaults] ?? 1.08;

const heatSourceEFDefaults = {
  Electricity: 0,
  "Natural Gas": 0.44,
  "Waste Heat": 0,
} as const;

const getDefaultHeatSourceEF = (heatSourceType?: string) =>
  heatSourceEFDefaults[heatSourceType as keyof typeof heatSourceEFDefaults] ?? 0;

// Water Source Row Component
const defaultSolidOxide: SolidOxideType = {
  operatingDays: 300,
  plantCapacity: 150,
  waterConsumption: 0,
  electricityConsumption: getDefaultElectricityConsumption("Natural Gas"),
  thermalConsumption: 4.5,
  embodiedEmission: 0.045,
  naturalGasSource: 1.08,
  heatSourceType: "Natural Gas",
  heatSourceValue: getDefaultHeatSourceValue("Natural Gas"),
  customValue: 0,
  customEF: 0,
  oxygenProduction: 7.98,
  hydrogenProduction: 1,
  fugitiveEmission: 0.034,
  waterSourceEmission: { ...defaultWaterEF },
};


const WaterSourceRow = ({
  src,
  inputClasses,
  getWaterSourceValue,
  setCustomSolidOxide,
}: {
  src: keyof WaterSourceEmission;
  inputClasses: string;
  getWaterSourceValue: (src: keyof WaterSourceEmission) => string | number;
  setCustomSolidOxide: React.Dispatch<React.SetStateAction<SolidOxideType>>;
}) => {
  const handleWaterSourceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextValue = Number.parseFloat(e.target.value);
    setCustomSolidOxide(prev => ({
      ...prev,
      waterSourceEmission: {
        ...prev.waterSourceEmission,
        [src]: Number.isNaN(nextValue) ? undefined : nextValue,
      },
    }));
  };

  return (
    <div className="grid grid-cols-2 gap-2 items-center py-1">
      <span className="text-sm">{src}</span>
      <input
        type="number"
        className={inputClasses + " w-full"}
        placeholder={String(defaultWaterEF[src] ?? 0)}
        value={getWaterSourceValue(src)}
        onChange={handleWaterSourceChange}
      />
    </div>
  );
};

const WaterSourceSection = ({
  waterSource,
  onWaterSourceChange,
  customSolidOxide,
  setCustomSolidOxide,
  inputClasses,
  currentWaterEF,
}: {
  waterSource: keyof typeof defaultWaterEF;
  onWaterSourceChange: (src: keyof typeof defaultWaterEF) => void;
  customSolidOxide: SolidOxideType;
  setCustomSolidOxide: React.Dispatch<React.SetStateAction<SolidOxideType>>;
  inputClasses: string;
  currentWaterEF: number;
}) => {
  const getWaterSourceValue = (src: keyof WaterSourceEmission) =>
    customSolidOxide.waterSourceEmission?.[src] ?? "";

  return (
    <section className="mt-10">
      <div className="flex flex-col gap-2 mb-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Water Source</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Choose a single feed-water stream. Water consumption updates automatically, and you can still fine-tune emission factors below.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label htmlFor="water-source-select" className="text-sm font-medium">Active Source</label>
            <select
              id="water-source-select"
              className="px-3 py-2 rounded bg-white dark:bg-gray-800 border"
              value={waterSource}
              onChange={e => onWaterSourceChange(e.target.value as keyof typeof defaultWaterEF)}
            >
              {waterSourceOptions.map(src => (
                <option key={src} value={src}>{src}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="text-sm text-gray-600 dark:text-gray-400">
          Active EF: {currentWaterEF.toFixed(6)} kg CO₂eq/kg H₂ · Suggested water consumption: {waterConsumptionBySource[waterSource]?.toFixed(3)} kg/kg H₂
        </div>
      </div>

      <div className="bg-gray-100 dark:bg-gray-900 shadow-md rounded-lg border border-gray-300 dark:border-gray-800 p-4">
        <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-gray-600 dark:text-gray-300 mb-3">
          <span>Source</span>
          <span>EF (kg CO₂eq/kg H₂)</span>
        </div>
        {waterSourceOptions.map(src => (
          <WaterSourceRow
            key={src}
            src={src}
            inputClasses={inputClasses}
            getWaterSourceValue={getWaterSourceValue}
            setCustomSolidOxide={setCustomSolidOxide}
          />
        ))}
      </div>
    </section>
  );
};



const SolidOxide= () => {
  // Fetch all simulations for autofill dropdown
  useEffect(() => {
    const fetchAllSimulations = async () => {
      try {
        const token = localStorage.getItem("access_token");
        if (!token) return;
        const response = await fetch(`${apiBaseUrl}/SolidOxidesimulation/list/`, {
          headers: { "Authorization": `Bearer ${token}` },
        });
        if (response.ok) {
          const sims = await response.json();
          setAllSimulations(sims);
        }
      } catch (err) {
        console.error("Error fetching SolidOxide simulations:", err);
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
  const isEditing = !Number.isNaN(Number(simulationId)) && simulationId !== 'SolidOxide';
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

  // Section selection state for SolidOxide and GHCI
  const [sectionSelection] = useState<{ SolidOxide: boolean; ghci: boolean }>({
    SolidOxide: true,
    ghci: true,
  });
  
  const [customSolidOxide, setCustomSolidOxide] = useState<SolidOxideType>({
    ...defaultSolidOxide,
    waterSourceEmission: { ...defaultWaterEF },
  });
  const [waterSource, setWaterSource] = useState<keyof typeof defaultWaterEF>("Waste Water");
  
  const [customEnergyGridMix, setCustomEnergyGridMix] = useState<{ [key: string]: { value?: number; ef?: number } }>(
    {}
  );
  const [isLoadingSimulation, setIsLoadingSimulation] = useState(false);
  const [loadSimulationId, setLoadSimulationId] = useState<string>("");
  const [isLoadingSimulationData, setIsLoadingSimulationData] = useState(false);
  const [showEnergyGridPieChart, setShowEnergyGridPieChart] = useState(false);

  // Update operatingDays in customSolidOxide when date range changes
  useEffect(() => {
    const days = calcOperatingDays(operatingStartDate, operatingEndDate);
    setCustomSolidOxide((prev) => ({ ...prev, operatingDays: days }));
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
          const response = await fetch(`${apiBaseUrl}/SolidOxidesimulation/input/${simulationId}/`, {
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

            // Load SolidOxide input data
            if (data.SolidOxide_input) {
              const SolidOxideData = data.SolidOxide_input;
              console.log('Setting SolidOxide data:', SolidOxideData);
              
              setCustomSolidOxide({
                ...defaultSolidOxide,

                operatingDays: SolidOxideData?.operating_days || 300,
                plantCapacity: SolidOxideData?.plant_capacity || 150,

                waterConsumption: SolidOxideData?.water_consumption || 21.4355,
                electricityConsumption:
                  SolidOxideData?.electricity_consumption ??
                  getDefaultElectricityConsumption(SolidOxideData?.heat_source_type),
                thermalConsumption: SolidOxideData?.thermal_consumption || 4.5,
                embodiedEmission: SolidOxideData?.embodied_emission || 0.045,
              });

              if (isWaterSourceOption(SolidOxideData.water_source)) {
                setWaterSource(SolidOxideData.water_source);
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

  const loadSolidOxideData = (SolidOxideData: any) => {
  setCustomSolidOxide({
    operatingDays: SolidOxideData.operating_days || 300,
    plantCapacity: SolidOxideData.plant_capacity || 150,
    waterConsumption: SolidOxideData.water_consumption || 0,
    electricityConsumption:
      SolidOxideData.electricity_consumption ??
      getDefaultElectricityConsumption(SolidOxideData.heat_source_type),
    thermalConsumption: SolidOxideData.thermal_consumption || 4.5,
    embodiedEmission: SolidOxideData.embodied_emission || 0.045,
    naturalGasSource: SolidOxideData.natural_gas_source || 1.08,
    heatSourceType: SolidOxideData.heat_source_type || "Natural Gas",
                heatSourceValue:
                  SolidOxideData.heat_source_value ??
                  getDefaultHeatSourceValue(SolidOxideData?.heat_source_type),
    customValue: SolidOxideData.custom_heat_value || 0,
    customEF: SolidOxideData.custom_heat_ef || 0,
    oxygenProduction: SolidOxideData.oxygen_production || 7.98,
    hydrogenProduction: SolidOxideData.hydrogen_production || 1,
    fugitiveEmission: SolidOxideData.fugitive_emission || 0.02,
    waterSourceEmission: { ...(SolidOxideData.water_source_emission || defaultWaterEF) },
  });
  if (isWaterSourceOption(SolidOxideData.water_source)) {
    setWaterSource(SolidOxideData.water_source);
  }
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
    const formattedSourceMix: { [key: string]: { percentage?: number; ef?: number } } = {};
    for (const key of Object.keys(sourceMix)) {
      // If it's a number, it's the old format (just percentage)
      if (typeof sourceMix[key] === 'number') {
        formattedSourceMix[key] = { percentage: sourceMix[key] };
      } else if (typeof sourceMix[key] === 'object' && sourceMix[key] !== null) {
        // New format with percentage and ef
        formattedSourceMix[key] = {
          percentage: sourceMix[key].percentage,
          ef: sourceMix[key].ef
        };
      }
    }
    setCustomEnergySourceMix(formattedSourceMix);
  };

  const findSimulationByNumber = async (simulationId: string, token: string) => {
    const listResponse = await fetch(`${apiBaseUrl}/SolidOxidesimulation/list/`, {
      headers: { "Authorization": `Bearer ${token}` },
    });
    
    if (listResponse.ok) {
      const simulations = await listResponse.json();
      const targetSim = simulations.find((sim: any) => 
        sim.simulation_number === Number.parseInt(simulationId) || sim.id === simulationId
      );
      
      if (targetSim) {
        return fetch(`${apiBaseUrl}/SolidOxidesimulation/input/${targetSim.id}/`, {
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
    if (data.SolidOxide_input) loadSolidOxideData(data.SolidOxide_input);
    if (isWaterSourceOption(data.water_source)) setWaterSource(data.water_source);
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
      let response = await fetch(`${apiBaseUrl}/SolidOxidesimulation/input/${simulationId}/`, {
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

 
  const SolidOxideUnits: { [key in keyof SolidOxideType]: string } = {
    operatingDays: "Days",
    plantCapacity: "Kg H₂/Day",
    waterConsumption: "kg",
    electricityConsumption: "kWh",
    thermalConsumption: "kWh/kg H₂",
    embodiedEmission: "kg CO₂eq/kg H₂",
    naturalGasSource: "kg",
    heatSourceType: "",
    heatSourceValue: "kg",
    customValue: "kg",
    customEF: "kg CO₂eq",
    oxygenProduction: "kg/day",
    hydrogenProduction: "kg/day",
    fugitiveEmission: "kg CO₂eq/kg H₂",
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

  const energySourceEmissionFactors: Record<keyof typeof defaultEnergySourceMix, number> = {
    grid: 0.87,
    biomass: 0.15,
    coal: 0.97,
    hydroelectric: 0.024,
    natural_gas: 0.44,
    nuclear: 0.006,
    oil: 0.72,
    solar: 0.053,
    wind: 0.011,
  };

  const [customEnergySourceMix, setCustomEnergySourceMix] = useState<{ [key: string]: { percentage?: number; ef?: number } }>(
    Object.keys(defaultEnergySourceMix).reduce((acc, key) => {
      acc[key] = { percentage: undefined, ef: undefined };
      return acc;
    }, {} as { [key: string]: { percentage?: number; ef?: number } })
  );

  
  
  const getWaterEF = (src: keyof WaterSourceEmission) =>
    (customSolidOxide.waterSourceEmission?.[src] ?? defaultWaterEF[src]) ?? 0;

  const currentWaterEF = getWaterEF(waterSource);

  const energySourceKeys = Object.keys(defaultEnergySourceMix) as (keyof typeof defaultEnergySourceMix)[];
  const getEnergySourcePercentage = (src: keyof typeof defaultEnergySourceMix) =>
    customEnergySourceMix[src]?.percentage ?? defaultEnergySourceMix[src] ?? 0;
  const getEnergySourceEF = (src: keyof typeof defaultEnergySourceMix) =>
    customEnergySourceMix[src]?.ef ?? energySourceEmissionFactors[src] ?? 0;
  const weightedEnergySourceEF = energySourceKeys.reduce<number>((sum, src) => {
    const percentage = getEnergySourcePercentage(src);
    const ef = getEnergySourceEF(src);
    return sum + (Number.isFinite(percentage) ? percentage / 100 : 0) * ef;
  }, 0);
  const electricityConsumptionValue =
    customSolidOxide.electricityConsumption ?? defaultSolidOxide.electricityConsumption;
  const electricityEmission = electricityConsumptionValue * weightedEnergySourceEF;


  const tableWrapperClasses = "overflow-x-auto overflow-y-visible shadow-md rounded-lg";
  const tableClasses = "min-w-full border-collapse";
  const thClasses =
    "text-left px-4 py-3 text-sm font-medium text-gray-700 bg-gray-100 dark:bg-gray-800 dark:text-gray-100";
  const tdClasses = "px-4 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100";
  const inputClasses =
    "border border-gray-300 dark:border-gray-700 rounded px-2 py-1 w-1/2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-300 dark:focus:ring-blue-700";


  const handleWaterSourceSelection = (src: keyof typeof defaultWaterEF) => {
    setWaterSource(src);
    const suggested = waterConsumptionBySource[src];
    if (typeof suggested === "number") {
      setCustomSolidOxide(prev => ({
        ...prev,
        waterConsumption: Number.parseFloat(suggested.toFixed(4)),
      }));
    }
  };



  // ---------- CSV IMPORT HELPERS ----------
  const toNumber = (val?: string) => {
    if (val == null) return undefined;
    const cleaned = String(val).trim().replace(",", ".");
    if (cleaned === "") return undefined;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : undefined;
  };

  const SD_KEY_MAP: Record<string, string> = {
    biomass: "Biomass",
    coal: "Coal",
    hydroelectric: "Hydroelectric",
    oil_gas: "Oil & Gas",
    nuclear: "Nuclear",
    solar: "Solar",
    wind: "Wind",
  };

  const parseSolidOxideInputs = (row: Record<string, string>, next: Partial<SolidOxideType>) => {
    for (const k of [
      "waterConsumption",
      "electricityConsumption",
      "thermalConsumption",
      "embodiedEmission",
      "fugitiveEmission",
    ] as (keyof SolidOxideType)[]) {
      const v = toNumber(row[k as string]);
      if (v !== undefined) (next as Record<string, unknown>)[k] = v;
    }
  };
  const parseWaterSourceEmission = (row: Record<string, string>, next: Partial<SolidOxideType>) => {
    const assignValue = (src: keyof WaterSourceEmission, value: number) => {
      next.waterSourceEmission = {
        ...(next.waterSourceEmission ?? { ...(customSolidOxide.waterSourceEmission ?? defaultWaterEF) }),
        [src]: value,
      };
    };

    const ws = row["waterSource"]?.trim();
    const wse = toNumber(row["waterSourceEmission"]);
    if (ws && isWaterSourceOption(ws)) {
      handleWaterSourceSelection(ws);
      if (wse !== undefined) {
        assignValue(ws, wse);
      }
    }

    for (const src of waterSourceOptions) {
      const key = `ef_${src.replaceAll(" ", "_")}`;
      const vef = toNumber(row[key]);
      if (vef !== undefined) {
        assignValue(src, vef);
      }
    }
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
    const nextESM: { [key: string]: { percentage?: number; ef?: number } } = { ...customEnergySourceMix };
    let esmSum = 0;
    for (const src of Object.keys(defaultEnergySourceMix)) {
      const v = toNumber(row[`mix_${src}`]);
      const ef = toNumber(row[`mix_${src}_ef`]);
      if (v !== undefined || ef !== undefined) {
        nextESM[src] = {
          percentage: v ?? nextESM[src]?.percentage,
          ef: ef ?? nextESM[src]?.ef
        };
        if (v !== undefined) {
          esmSum += v;
          esmProvided = true;
        }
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
          
          const next: Partial<SolidOxideType> = { 
            ...customSolidOxide,
            waterSourceEmission: { ...(customSolidOxide.waterSourceEmission ?? defaultWaterEF) },
          };


          parseSolidOxideInputs(row, next);
          parseWaterSourceEmission(row, next);
          const nextEnergyGridMix = parseEnergyGridMix(row);
          const { esmProvided, esmSum, nextESM } = parseEnergySourceMix(row);

          setCustomSolidOxide(next as SolidOxideType);
          setCustomEnergyGridMix(nextEnergyGridMix);
          setCustomEnergySourceMix(nextESM);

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

      // Calculate heat source EF based on type and custom EF
      const getHeatSourceEF = () => {
        if (customSolidOxide.customEF && customSolidOxide.customEF > 0) {
          return customSolidOxide.customEF;
        }
        return getDefaultHeatSourceEF(customSolidOxide.heatSourceType);
      };

      const heatSourceEF = getHeatSourceEF();

      const SolidOxideValues = {
        operating_days: customSolidOxide.operatingDays ?? defaultSolidOxide.operatingDays,
        plant_capacity: customSolidOxide.plantCapacity ?? defaultSolidOxide.plantCapacity,
        oxygen_production: customSolidOxide.oxygenProduction ?? 0,
        hydrogen_production: customSolidOxide.hydrogenProduction ?? 1,
        water_consumption: customSolidOxide.waterConsumption ?? defaultSolidOxide.waterConsumption,
        electricity_consumption:
          customSolidOxide.electricityConsumption ??
          getDefaultElectricityConsumption(customSolidOxide.heatSourceType),
        thermal_consumption: customSolidOxide.thermalConsumption ?? defaultSolidOxide.thermalConsumption,
        embodied_emission: customSolidOxide.embodiedEmission ?? defaultSolidOxide.embodiedEmission,
        fugitive_emission: customSolidOxide.fugitiveEmission ?? defaultSolidOxide.fugitiveEmission,
        water_source: waterSource,
        water_source_emission: currentWaterEF,
        heat_source_type: customSolidOxide.heatSourceType,
        heat_source_value: customSolidOxide.heatSourceValue,
        heat_source_emission: heatSourceEF, // Send the EF value (emission factor)
        custom_heat_value: customSolidOxide.customValue,
        custom_heat_ef: customSolidOxide.customEF,
        natural_gas_source: customSolidOxide.heatSourceValue,
      };
      

      
      let simulationName = "";
      try {
        simulationName = globalThis.history.state?.usr?.simulationName ?? "";
      } catch {}
      const simulationData = {
        mode: "custom", // Always use custom mode since all fields are editable
        SolidOxide_input: SolidOxideValues,
        water_source_emission: customSolidOxide.waterSourceEmission,
        EnergyGridMix: EnergyGridMix.map((src) => ({
          name: src.name,
          value: customEnergyGridMix[src.name]?.value ?? src.value,
          ef: customEnergyGridMix[src.name]?.ef ?? src.ef,
        })),
        energySourceMix: Object.keys(defaultEnergySourceMix).map((src) => ({
          name: src,
          percentage: customEnergySourceMix[src]?.percentage ?? defaultEnergySourceMix[src],
          ef: customEnergySourceMix[src]?.ef ?? energySourceEmissionFactors[src as keyof typeof defaultEnergySourceMix],
        })),
        method: methodId || 1, // Use passed method ID or fallback to 1
        name: simulationName,
      };


      console.log("📤 Sending simulation data:", simulationData);

      const response = await fetch(`${apiBaseUrl}/SolidOxidesimulation/SolidOxide/`, {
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

      navigate(`/dashboard/simulations/SolidOxide/results/${simulationId}`, {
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
          SolidOxide Electrolysis Simulation
        </h1>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Methodology</h3>
            <p className="text-lg font-semibold text-blue-600 dark:text-blue-400">{methodName || "SolidOxide Electrolysis"}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Hydrogen Purity</h3>
            <p className="text-lg font-semibold text-green-600 dark:text-green-400">{purity || "99.999%"}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Simulation Name</h3>
            <p className="text-lg font-semibold text-purple-600 dark:text-purple-400">{simulationName || "New SolidOxide Simulation"}</p>
          </div>
        </div>
      </div>

      {/* Section Selection */}
      {/* Load Existing Simulation */}
      <section>
        <h2 className="text-lg font-semibold mb-4">Load Previous Simulation</h2>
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
              const defaultWaterSource = "Waste Water";
              const suggestedWaterConsumption = waterConsumptionBySource[defaultWaterSource];
              const defaultOperatingDays = defaultSolidOxide.operatingDays; // 300
              
              // Calculate date range that results in the default operating days
              const today = new Date();
              const startDate = today.toISOString().split('T')[0];
              const endDate = new Date(today);
              endDate.setDate(today.getDate() + defaultOperatingDays - 1); // -1 because inclusive
              const endDateString = endDate.toISOString().split('T')[0];
              
              setWaterSource(defaultWaterSource);
              // Set dates first, then useEffect will calculate operatingDays
              setOperatingStartDate(startDate);
              setOperatingEndDate(endDateString);
              // Set other values, but let useEffect handle operatingDays from dates
              setCustomSolidOxide({
                ...defaultSolidOxide,
                waterSourceEmission: { ...defaultWaterEF },
                waterConsumption: typeof suggestedWaterConsumption === "number" 
                  ? Number.parseFloat(suggestedWaterConsumption.toFixed(4))
                  : defaultSolidOxide.waterConsumption,
              });
              setCustomEnergyGridMix({});
              setCustomEnergySourceMix(
                Object.keys(defaultEnergySourceMix).reduce((acc, key) => {
                  acc[key] = { percentage: undefined, ef: undefined };
                  return acc;
                }, {} as { [key: string]: { percentage?: number; ef?: number } })
              );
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
        <input id="csv-import" type="file" accept="text/csv,.csv" onChange={handleCsvImport} className="mb-3" />
      </section>

      {/* SolidOxide Inputs, Source Detailing, and Energy Source Mix */}
      {sectionSelection.SolidOxide && (
        <>
          <section>
            <h2 className="text-lg font-semibold mb-4">SolidOxide Simulation Inputs</h2>
            <div className={tableWrapperClasses + " bg-gray-100 dark:bg-gray-800"}>
              <table className={tableClasses}>
                <thead>
                  <tr>
                    <th className={thClasses}>Parameter</th>
                    <th className={thClasses}>Value</th>
                  </tr>
                </thead>
                <tbody>

                  {/* OPERATING DAYS */}
                  <tr className="bg-white dark:bg-gray-900">
                    <td className="px-4 py-3 font-medium">
                      Operating Days
                      <InfoButton 
                        title="Operating Days" 
                        content="Total plant operating days per year" 
                      />
                    </td>

                    <td className="px-4 py-3">

                      <div className="flex flex-col gap-2">

                        {/* date range */}
                        <div className="flex items-center gap-2 w-full">
                          <input
                            type="date"
                            className={inputClasses + " w-1/2"}
                            value={operatingStartDate}
                            onChange={(e) => setOperatingStartDate(e.target.value)}
                          />
                          <span>to</span>
                          <input
                            type="date"
                            className={inputClasses + " w-1/2"}
                            value={operatingEndDate}
                            onChange={(e) => setOperatingEndDate(e.target.value)}
                          />

                          <span className="text-xs text-gray-400">
                            ({customSolidOxide.operatingDays} days)
                          </span>
                        </div>

                        {/* manual override */}
                        <div className="flex items-center gap-2">
                          <span>Or enter manually:</span>

                          <input
                            type="number"
                            className={inputClasses + " w-32"}
                            value={customSolidOxide.operatingDays}
                            onChange={(e) =>
                              setCustomSolidOxide({
                                ...customSolidOxide,
                                operatingDays: Number(e.target.value) || 0,
                              })
                            }
                          />
                        </div>
                      </div>

                    </td>
                  </tr>


                  {/* PLANT CAPACITY */}
                  <tr className="bg-white dark:bg-gray-900">
                    <td className="px-4 py-3 font-medium">Plant Capacity</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 w-1/2">
                        <input
                          type="number"
                          className={inputClasses}
                          value={customSolidOxide.plantCapacity}
                          onChange={(e) =>
                            setCustomSolidOxide({
                              ...customSolidOxide,
                              plantCapacity: Number(e.target.value),
                            })
                          }
                        />
                        <span className="text-xs">Kg H₂/Day</span>
                      </div>
                    </td>
                  </tr>


                  {/* WATER */}
                  <tr className="bg-white dark:bg-gray-900">
                    <td className="px-4 py-3 font-medium">Water Consumption</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 w-1/2">
                        <input
                          type="number"
                          className={inputClasses}
                          value={customSolidOxide.waterConsumption}
                          onChange={(e) =>
                            setCustomSolidOxide({
                              ...customSolidOxide,
                              waterConsumption: Number(e.target.value),
                            })
                          }
                        />
                        <span className="text-xs">kg</span>
                      </div>
                    </td>
                  </tr>


                  {/* ELECTRICITY */}
                  <tr className="bg-white dark:bg-gray-900">
                    <td className="px-4 py-3 font-medium">Electricity Consumption</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 w-1/2">
                        <input
                          type="number"
                          className={inputClasses}
                          value={customSolidOxide.electricityConsumption}
                          onChange={(e) =>
                            setCustomSolidOxide({
                              ...customSolidOxide,
                              electricityConsumption: Number(e.target.value),
                            })
                          }
                        />
                        <span className="text-xs">kWh</span>
                      </div>
                    </td>
                  </tr>


                  {/* THERMAL */}
                  <tr className="bg-white dark:bg-gray-900">
                    <td className="px-4 py-3 font-medium">Thermal Consumption</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 w-1/2">
                        <input
                          type="number"
                          className={inputClasses}
                          value={customSolidOxide.thermalConsumption}
                          onChange={(e) =>
                            setCustomSolidOxide({
                              ...customSolidOxide,
                              thermalConsumption: Number(e.target.value),
                            })
                          }
                        />
                        <span className="text-xs">kWh/kg H₂</span>
                      </div>
                    </td>
                  </tr>


                  {/* EMBODIED */}
                  <tr className="bg-white dark:bg-gray-900">
                    <td className="px-4 py-3 font-medium">Embodied Emission</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 w-1/2">
                        <input
                          type="number"
                          className={inputClasses}
                          value={customSolidOxide.embodiedEmission}
                          onChange={(e) =>
                            setCustomSolidOxide({
                              ...customSolidOxide,
                              embodiedEmission: Number(e.target.value),
                            })
                          }
                        />
                        <span className="text-xs">kg CO₂eq/kg H₂</span>
                      </div>
                    </td>
                  </tr>


                  {/* FUGITIVE EMISSIONS */}
                  <tr className="bg-white dark:bg-gray-900">
                    <td className="px-4 py-3 font-medium">
                      Fugitive Emission
                      <InfoButton
                        title="Fugitive Emission"
                        content="Unintended releases (e.g., leaks from stack seals or piping) expressed per kg of hydrogen produced."
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 w-1/2">
                        <input
                          type="number"
                          className={inputClasses}
                          value={customSolidOxide.fugitiveEmission}
                          onChange={(e) =>
                            setCustomSolidOxide({
                              ...customSolidOxide,
                              fugitiveEmission: Number(e.target.value),
                            })
                          }
                        />
                        <span className="text-xs">kg CO₂eq/kg H₂</span>
                      </div>
                    </td>
                  </tr>

                </tbody>


              </table>
            </div>
          </section>
          <WaterSourceSection
            waterSource={waterSource}
            onWaterSourceChange={handleWaterSourceSelection}
            customSolidOxide={customSolidOxide}
            setCustomSolidOxide={setCustomSolidOxide}
            inputClasses={inputClasses}
            currentWaterEF={currentWaterEF}
          />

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
              {/* Show operatingDays value inside the table container, bottom right, styled same as SolidOxide Inputs */}
              <div className="pt-2 pr-4 text-right align-bottom">
                <span className="text-sm text-gray-700 dark:text-gray-300 font-semibold whitespace-nowrap">Operating Days: {customSolidOxide.operatingDays} {SolidOxideUnits.operatingDays}</span>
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
                    <th className={thClasses}>EF (kg CO₂eq/kWh)</th>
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
                            value={customEnergySourceMix[src]?.percentage ?? defaultEnergySourceMix[src]}
                            className={inputClasses}
                            onChange={(e) =>
                              setCustomEnergySourceMix({
                                ...customEnergySourceMix,
                                [src]: {
                                  ...customEnergySourceMix[src],
                                  percentage: Number.parseFloat(e.target.value),
                                },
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
                            className={inputClasses}
                            placeholder={String(energySourceEmissionFactors[src as keyof typeof defaultEnergySourceMix])}
                            value={customEnergySourceMix[src]?.ef ?? energySourceEmissionFactors[src as keyof typeof defaultEnergySourceMix]}
                            onChange={(e) =>
                              setCustomEnergySourceMix({
                                ...customEnergySourceMix,
                                [src]: {
                                  ...customEnergySourceMix[src],
                                  ef: Number.parseFloat(e.target.value),
                                },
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
              {/* Show operatingDays value inside the table container, bottom right, styled same as SolidOxide Inputs */}
              <div className="pt-2 pr-4 text-right align-bottom">
                <span className="text-sm text-gray-700 dark:text-gray-300 font-semibold whitespace-nowrap">Operating Days: {customSolidOxide.operatingDays} {SolidOxideUnits.operatingDays}</span>
              </div>
              <div className="px-4 pb-4 text-sm text-gray-600 dark:text-gray-300">
                Weighted EF: {weightedEnergySourceEF.toFixed(4)} kg CO₂eq/kWh · Estimated Electricity Emission: {electricityEmission.toFixed(4)} kg CO₂eq/kg H₂
              </div>
            </div>
          </section>
        </>
      )}
      {/* Natural Gas Source Block */}
      <section className="mt-10">
      <h2 className="text-lg font-semibold mb-4">Heat Source</h2>

      <div className="overflow-x-auto shadow-md rounded-lg bg-gray-100 dark:bg-gray-900 border border-gray-300 dark:border-gray-800">
        <table className="min-w-full border-collapse">
          
          <thead>
            <tr className="bg-gray-200 dark:bg-gray-800">
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-200">Heat Source</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-200">Value</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-200">Custom Value</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-200">Unit</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-200">Emission Factor</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-200">Custom EF</th>
            </tr>
          </thead>

          <tbody>
            <tr className="bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 transition">
              
              {/* SELECT */}
              <td className="px-4 py-3 text-gray-900 dark:text-gray-200">
                <select
                  className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-md px-3 py-2 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  value={customSolidOxide.heatSourceType}
                  onChange={(e) => {
                    const nextType = e.target.value;
                    setCustomSolidOxide(prev => ({
                      ...prev,
                      heatSourceType: nextType,
                      electricityConsumption: getDefaultElectricityConsumption(nextType),
                      heatSourceValue: getDefaultHeatSourceValue(nextType),
                    }));
                  }}
                >
                  <option value="Electricity">Electricity</option>
                  <option value="Natural Gas">Natural Gas</option>
                  <option value="Waste Heat">Waste Heat</option>
                </select>
              </td>

              {/* VALUE */}
              <td className="px-4 py-3">
                <input
                  type="number"
                  className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-md px-3 py-2 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  value={customSolidOxide.heatSourceValue}
                  onChange={(e) =>
                    setCustomSolidOxide({
                      ...customSolidOxide,
                      heatSourceValue: Number.parseFloat(e.target.value),
                    })
                  }
                />
              </td>

              {/* CUSTOM VALUE */}
              <td className="px-4 py-3">
                <input
                  type="number"
                  className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-md px-3 py-2 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  value={customSolidOxide.customValue}
                  onChange={(e) =>
                    setCustomSolidOxide({
                      ...customSolidOxide,
                      customValue: Number.parseFloat(e.target.value),
                    })
                  }
                />
              </td>

              {/* UNIT */}
              <td className="px-4 py-3 text-gray-800 dark:text-gray-300 font-medium">kg</td>

              {/* EMISSION FACTOR */}
              <td className="px-4 py-3 text-gray-900 dark:text-gray-200 font-medium">
                {getDefaultHeatSourceEF(customSolidOxide.heatSourceType).toFixed(2)}
              </td>

              {/* CUSTOM EF */}
              <td className="px-4 py-3">
                <input
                  type="number"
                  className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-md px-3 py-2 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  value={customSolidOxide.customEF}
                  onChange={(e) =>
                    setCustomSolidOxide({
                      ...customSolidOxide,
                      customEF: Number.parseFloat(e.target.value),
                    })
                  }
                />
              </td>

            </tr>
          </tbody>
        </table>

        {/* OPERATING DAYS FOOTER */}
        <div className="pt-2 pb-2 pr-4 text-right bg-gray-100 dark:bg-gray-900">
          <span className="text-sm text-gray-700 dark:text-gray-300 font-semibold">
            Operating Days: {customSolidOxide.operatingDays} Days
          </span>
        </div>
      </div>
    </section>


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

export default SolidOxide;

