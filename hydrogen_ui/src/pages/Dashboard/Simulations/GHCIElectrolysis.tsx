import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import GHCICSVStructureModal from "../../../components/GHCICSVStructureModal";
import CustomDropdown from "../../../components/CustomDropdown";
import { getDefaultDateRange } from "../../../utils/dateUtils";

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;

type FrequencyOption = "hourly" | "daily" | "weekly" | "monthly";

type HydrogenInterval = {
  id: string;
  label: string;
  start: Date;
  end: Date;
};

type TimeRangeState = {
  hourlyStart: string;
  hourlyEnd: string;
  dailyStart: string;
  dailyEnd: string;
  weeklyStart: string;
  weeklyEnd: string;
  monthlyStart: string;
  monthlyEnd: string;
};

type RangeInfo = {
  startDate: Date | null;
  endDate: Date | null;
  startDateStr: string | null;
  endDateStr: string | null;
};

const toISODate = (date: Date) => date.toISOString().split("T")[0];

const parseDateValue = (value: string | null, mode: "start" | "end" = "start") => {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  if (mode === "start") {
    parsed.setHours(0, 0, 0, 0);
  } else {
    parsed.setHours(23, 59, 59, 999);
  }
  return parsed;
};

const parseDateTimeValue = (value: string | null, mode: "start" | "end") => {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  parsed.setMinutes(0, 0, 0);
  return parsed;
};

const isoWeekString = (dateValue: string | Date | null) => {
  if (!dateValue) return "";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${weekNo.toString().padStart(2, "0")}`;
};

const weekInputToDate = (value: string | null) => {
  if (!value) return null;
  const [yearPart, weekPart] = value.split("-W");
  const year = Number.parseInt(yearPart, 10);
  const week = Number.parseInt(weekPart, 10);
  if (!year || !week) return null;
  const simple = new Date(year, 0, 1 + (week - 1) * 7);
  const dayOfWeek = simple.getDay();
  const ISOweekStart = new Date(simple);
  const diff = (dayOfWeek <= 4 ? dayOfWeek - 1 : dayOfWeek - 8);
  ISOweekStart.setDate(simple.getDate() - diff);
  ISOweekStart.setHours(0, 0, 0, 0);
  return ISOweekStart;
};

const monthInputToDate = (value: string | null, mode: "start" | "end") => {
  if (!value) return null;
  const [yearStr, monthStr] = value.split("-");
  const year = Number.parseInt(yearStr, 10);
  const monthIndex = Number.parseInt(monthStr, 10) - 1;
  if (Number.isNaN(year) || Number.isNaN(monthIndex)) return null;
  if (mode === "start") {
    const start = new Date(year, monthIndex, 1);
    start.setHours(0, 0, 0, 0);
    return start;
  }
  const end = new Date(year, monthIndex + 1, 0);
  end.setHours(23, 59, 59, 999);
  return end;
};

const formatDateLabel = (date: Date, options?: Intl.DateTimeFormatOptions) => {
  return date.toLocaleDateString("en-US", options ?? { month: "short", day: "numeric", year: "numeric" });
};

const deriveRangeInfo = (frequency: FrequencyOption, ranges: TimeRangeState): RangeInfo => {
  let startDate: Date | null = null;
  let endDate: Date | null = null;

  if (frequency === "hourly") {
    startDate = parseDateTimeValue(ranges.hourlyStart, "start");
    endDate = parseDateTimeValue(ranges.hourlyEnd, "end");
    if (startDate && endDate && endDate < startDate) {
      [startDate, endDate] = [endDate, startDate];
    }
  } else if (frequency === "daily") {
    startDate = parseDateValue(ranges.dailyStart, "start");
    endDate = parseDateValue(ranges.dailyEnd, "end");
  } else if (frequency === "weekly") {
    const weekStart = weekInputToDate(ranges.weeklyStart);
    const weekEnd = weekInputToDate(ranges.weeklyEnd);
    startDate = weekStart;
    if (weekEnd) {
      const end = new Date(weekEnd);
      end.setDate(end.getDate() + 6);
      end.setHours(23, 59, 59, 999);
      endDate = end;
    }
  } else if (frequency === "monthly") {
    startDate = monthInputToDate(ranges.monthlyStart, "start");
    endDate = monthInputToDate(ranges.monthlyEnd, "end");
  }

  if (startDate && endDate && endDate < startDate) {
    [startDate, endDate] = [endDate, startDate];
  }

  const startDateStr = startDate ? toISODate(startDate) : null;
  const endDateStr = endDate ? toISODate(endDate) : null;

  return { startDate, endDate, startDateStr, endDateStr };
};

const buildHydrogenIntervals = (frequency: FrequencyOption, rangeInfo: RangeInfo): HydrogenInterval[] => {
  const { startDate, endDate } = rangeInfo;
  if (!startDate || !endDate || endDate <= startDate) return [];
  const intervals: HydrogenInterval[] = [];

  if (frequency === "hourly") {
    let cursor = new Date(startDate);
    cursor.setMinutes(0, 0, 0);
    const limit = new Date(endDate);
    limit.setMinutes(0, 0, 0);
    while (cursor < limit) {
      const next = new Date(cursor);
      next.setHours(next.getHours() + 1);
      intervals.push({
        id: `hour-${cursor.toISOString()}`,
        label: `${cursor.toLocaleString("en-US", { month: "short", day: "numeric" })} ${cursor.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} - ${next.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`,
        start: new Date(cursor),
        end: next
      });
      cursor = next;
    }
    return intervals;
  }

  if (frequency === "daily") {
    let cursor = new Date(startDate);
    cursor.setHours(0, 0, 0, 0);
    const limit = new Date(endDate);
    limit.setHours(0, 0, 0, 0);
    while (cursor <= limit) {
      intervals.push({
        id: `day-${cursor.toISOString().split("T")[0]}`,
        label: formatDateLabel(cursor),
        start: new Date(cursor),
        end: new Date(cursor)
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    return intervals;
  }

  if (frequency === "weekly") {
    let cursor = new Date(startDate);
    cursor.setHours(0, 0, 0, 0);
    while (cursor <= endDate) {
      const weekStart = new Date(cursor);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);
      const label = `Week ${isoWeekString(weekStart)} (${formatDateLabel(weekStart, { month: "short", day: "numeric" })} - ${formatDateLabel(weekEnd, { month: "short", day: "numeric" })})`;
      intervals.push({
        id: `week-${weekStart.toISOString().split("T")[0]}`,
        label,
        start: weekStart,
        end: weekEnd
      });
      cursor.setDate(cursor.getDate() + 7);
    }
    return intervals;
  }

  if (frequency === "monthly") {
    const cursor = new Date(startDate);
    cursor.setDate(1);
    while (cursor <= endDate) {
      const monthStart = new Date(cursor);
      const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0);
      monthEnd.setHours(23, 59, 59, 999);
      const label = `${monthStart.toLocaleString("en-US", { month: "long" })} ${monthStart.getFullYear()}`;
      intervals.push({
        id: `month-${monthStart.getFullYear()}-${(monthStart.getMonth() + 1).toString().padStart(2, "0")}`,
        label,
        start: monthStart,
        end: monthEnd
      });
      cursor.setMonth(cursor.getMonth() + 1);
      cursor.setDate(1);
    }
    return intervals;
  }

  return intervals;
};

const FREQUENCY_CONFIG: Record<FrequencyOption, {
  startField: keyof TimeRangeState;
  endField: keyof TimeRangeState;
  startLabel: string;
  endLabel: string;
  inputType: string;
  step?: number;
}> = {
  hourly: {
    startField: "hourlyStart",
    endField: "hourlyEnd",
    startLabel: "Start Hour",
    endLabel: "End Hour",
    inputType: "datetime-local",
    step: 3600
  },
  daily: {
    startField: "dailyStart",
    endField: "dailyEnd",
    startLabel: "Start Date",
    endLabel: "End Date",
    inputType: "date"
  },
  weekly: {
    startField: "weeklyStart",
    endField: "weeklyEnd",
    startLabel: "Start Week",
    endLabel: "End Week",
    inputType: "week"
  },
  monthly: {
    startField: "monthlyStart",
    endField: "monthlyEnd",
    startLabel: "Start Month",
    endLabel: "End Month",
    inputType: "month"
  }
};

// Component now handles multiple GHCI electrolysis types
const GHCIElectrolysis = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { simulationType = "pem", purity = "99.999%", simulationName = "", methodology = "Electrolysis" } = location.state || {};
  const [simulationId, setSimulationId] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedDefaultSet, setSelectedDefaultSet] = useState("1");
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  // Remove mode-based conditional rendering - always allow editing

  // Helper function to get display names
  const getSimulationTypeDisplay = (type: string) => {
    const typeMap: { [key: string]: string } = {
      'pem': 'PEM Electrolysis',
      'alkaline': 'Alkaline Electrolysis', 
      'solid_oxide': 'Solid Oxide Electrolysis'
    };
    return typeMap[type] || type;
  };

  const getMethodologyDisplay = (method: string) => {
    const methodMap: { [key: string]: string } = {
      'ghci-electrolysis': 'Electrolysis',
      'ghci-biomass': 'Biomass Gasification'
    };
    return methodMap[method] || method;
  };

  // State for all form data
  const defaultDates = getDefaultDateRange();
  const [formData, setFormData] = useState({
    // Common fields
    simulation_name: simulationName,
    start_date: defaultDates.startDate,
    end_date: defaultDates.endDate,
    hydrogen_production: 24, // in tons
    plant_capacity: 0, // in MW

    // Water Consumption - Empty initially
    water_type_ef: "",
    water_type_emission_factor: 0,
    water_treatment_material_ef: 0,
    electrolyzer_raw_water_consumption: 0,
    cooling_raw_water_consumption: 0,

    // Electricity Input - Empty initially
    water_treatment_electricity: 0,
    electrolyzer_electricity: 0,
    drying_purification: 0,
    compression_electricity: 0,
    indian_grid_ef: 0,
    non_re_captive_power_ef: 0,
    td_losses: 0,

    // Energy Supply - Empty initially
    renewable_energy: 0,
    grid_electricity: 0,
    nonre_captive_power: 0,

    // Meter Reading Option
    meter_reading: 0,
    electricity_mode: "total", // "total" or "meter"

    // Non RE Captive Power - Empty initially
    grid_connected: false,
    fuel_quantity: "",
    fuel_quantity_value: 0,

    // Thermal Energy (Solid Oxide only) - Empty initially
    thermal_energy_consumption: 0,
    thermal_energy: 0,
    thermal_energy_source: "",
    thermal_fuel_quantity: "",
    thermal_fuel_quantity_value: 0,

    // New Solid Oxide field - Empty initially
    fuel_ef: 0
  });

  const defaultHourlyStart = `${defaultDates.startDate}T00:00`;
  const defaultHourlyEnd = `${defaultDates.endDate}T23:00`;
  const defaultWeeklyStart = isoWeekString(defaultDates.startDate);
  const defaultWeeklyEnd = isoWeekString(defaultDates.endDate);
  const defaultMonthlyStart = defaultDates.startDate.slice(0, 7);
  const defaultMonthlyEnd = defaultDates.endDate.slice(0, 7);

  const [frequencyMode, setFrequencyMode] = useState<FrequencyOption>("daily");
  const [timeRange, setTimeRange] = useState<TimeRangeState>({
    hourlyStart: defaultHourlyStart,
    hourlyEnd: defaultHourlyEnd,
    dailyStart: defaultDates.startDate,
    dailyEnd: defaultDates.endDate,
    weeklyStart: defaultWeeklyStart,
    weeklyEnd: defaultWeeklyEnd,
    monthlyStart: defaultMonthlyStart,
    monthlyEnd: defaultMonthlyEnd
  });
  const [intervalValues, setIntervalValues] = useState<Record<string, number>>({});
  const hydrogenCsvInputRef = useRef<HTMLInputElement | null>(null);
  const [hydrogenCsvFileName, setHydrogenCsvFileName] = useState("");

  const rangeInfo = useMemo(() => deriveRangeInfo(frequencyMode, timeRange), [frequencyMode, timeRange]);
  const intervals = useMemo(() => buildHydrogenIntervals(frequencyMode, rangeInfo), [frequencyMode, rangeInfo]);

  useEffect(() => {
    if (!rangeInfo.startDateStr || !rangeInfo.endDateStr) return;
    setFormData(prev => {
      if (prev.start_date === rangeInfo.startDateStr && prev.end_date === rangeInfo.endDateStr) {
        return prev;
      }
      return {
        ...prev,
        start_date: rangeInfo.startDateStr ?? prev.start_date,
        end_date: rangeInfo.endDateStr ?? prev.end_date
      };
    });
  }, [rangeInfo.startDateStr, rangeInfo.endDateStr]);

  useEffect(() => {
    setIntervalValues(prev => {
      const next: Record<string, number> = {};
      for (const interval of intervals) {
        if (prev[interval.id] !== undefined) {
          next[interval.id] = prev[interval.id];
        }
      }
      const prevKeys = Object.keys(prev);
      const nextKeys = Object.keys(next);
      const sameLength = prevKeys.length === nextKeys.length;
      if (sameLength) {
        const unchanged = nextKeys.every(key => prev[key] === next[key]);
        if (unchanged) {
          return prev;
        }
      }
      return next;
    });
  }, [intervals]);

  const hydrogenTotalKg = useMemo(() => {
    return intervals.reduce((sum, interval) => sum + (intervalValues[interval.id] ?? 0), 0);
  }, [intervals, intervalValues]);

  const hydrogenTotalTons = hydrogenTotalKg / 1000;

  const hasBreakdownValues = useMemo(() => {
    return intervals.some(interval => intervalValues[interval.id] !== undefined);
  }, [intervals, intervalValues]);

  useEffect(() => {
    if (!hasBreakdownValues) return;
    setFormData(prev => {
      if (Math.abs((prev.hydrogen_production ?? 0) - hydrogenTotalTons) < 1e-6) {
        return prev;
      }
      return { ...prev, hydrogen_production: hydrogenTotalTons };
    });
  }, [hydrogenTotalTons, hasBreakdownValues]);

  const hydrogenBreakdownCsv = useMemo(() => {
    if (!intervals.length) return "";
    const header = "Interval,Hydrogen Production (kg)";
    const rows = intervals.map(interval => `${interval.label},${intervalValues[interval.id] ?? 0}`);
    return [header, ...rows].join("\n");
  }, [intervals, intervalValues]);

  const currentFrequencyConfig = FREQUENCY_CONFIG[frequencyMode];
  const hydrogenProductionDisplay = hasBreakdownValues ? hydrogenTotalTons : (formData.hydrogen_production || 0);

  const syncTimeRangeWithDates = (start: string, end: string) => {
    setTimeRange(prev => ({
      ...prev,
      dailyStart: start || prev.dailyStart,
      dailyEnd: end || prev.dailyEnd,
      hourlyStart: `${start || prev.dailyStart}T00:00`,
      hourlyEnd: `${end || prev.dailyEnd}T23:00`,
      weeklyStart: isoWeekString(start) || prev.weeklyStart,
      weeklyEnd: isoWeekString(end) || prev.weeklyEnd,
      monthlyStart: (start || prev.dailyStart).slice(0, 7) || prev.monthlyStart,
      monthlyEnd: (end || prev.dailyEnd).slice(0, 7) || prev.monthlyEnd
    }));
  };

  const handleFrequencyChange = (value: FrequencyOption) => {
    setFrequencyMode(value);
  };

  const handleRangeInputChange = (field: keyof TimeRangeState, value: string) => {
    setTimeRange(prev => ({ ...prev, [field]: value }));
  };

  const handleDownloadBreakdownCsv = () => {
    if (!hydrogenBreakdownCsv) return;
    const blob = new Blob([hydrogenBreakdownCsv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `hydrogen_production_${frequencyMode}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleHydrogenCsvImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    setHydrogenCsvFileName(file.name);
    file.text().then(text => {
      const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
      if (lines.length <= 1) {
        return;
      }
      const rows = lines.slice(1);
      setIntervalValues(() => {
        const next: Record<string, number> = {};
        for (let index = 0; index < intervals.length; index++) {
          const interval = intervals[index];
          const row = rows[index];
          if (!row) {
            continue;
          }
          const [, value] = row.split(",");
          const parsed = value ? Number.parseFloat(value.trim()) : Number.NaN;
          if (Number.isFinite(parsed)) {
            next[interval.id] = Math.max(0, parsed);
          }
        }
        return next;
      });
    }).catch(err => {
      console.error("Failed to parse hydrogen CSV", err);
      alert("Unable to read hydrogen production CSV");
    }).finally(() => {
      if (event.target) {
        event.target.value = "";
      }
    });
  };

  // Fuel quantity options (matching backend choices)
  const fuelQuantityOptions = [
    { value: "coal", label: "Coal" },
    { value: "lignite", label: "Lignite" },
    { value: "natural_gas", label: "Natural Gas" }
  ];
  
  // Thermal energy source options (matching backend choices)
  const thermalSourceOptions = [
    { value: "waste_heat", label: "Waste Heat" },
    { value: "solar_thermal", label: "Solar Thermal(CSP)" },
    { value: "boiler", label: "Boiler/Combustion" }
  ];
  
  // Thermal fuel options (matching backend choices)
  const thermalFuelOptions = [
    { value: "coal", label: "Coal" },
    { value: "bio_diesel", label: "BioDiesel" },
    { value: "natural_gas", label: "Natural Gas" },
    { value: "biomass", label: "Biomass" },
    { value: "lignite", label: "Lignite" }
  ];
  
  // Grid connected options
  const gridConnectedOptions = [
    { value: true, label: "Yes" },
    { value: false, label: "No" }
  ];

  const waterTypeLabels: Record<string, string> = {
    recycled: "Waste Water",
    desalinated: "Sea Water",
    ground: "Ground Water",
    surface: "Surface Water",
    tap: "Tap Water"
  };

  const nonReCaptivePowerEfDefaults: Record<string, number> = {
    coal: 0.969,
    natural_gas: 0.451,
    lignite: 1.3
  };

  const formatWaterTypeLabel = (waterTypeCode: string) => {
    if (!waterTypeCode) return "Not set";
    const normalized = waterTypeCode.toLowerCase();
    if (waterTypeLabels[normalized]) {
      return waterTypeLabels[normalized];
    }
    return waterTypeCode
      .replaceAll("_", " ")
      .replaceAll(/\b\w/g, (char) => char.toUpperCase());
  };

  const getNonReCaptivePowerEf = (fuelType: string) => {
    return nonReCaptivePowerEfDefaults[fuelType] ?? nonReCaptivePowerEfDefaults.coal;
  };

  // Default value sets for PEM electrolysis
  const pemDefaultSets = {
    "1": { // Tap Water
      water_type_ef: "tap",
      water_type_emission_factor: 0.000358576,
      water_treatment_material_ef: 0.000516,
      electrolyzer_raw_water_consumption: 15.36,
      cooling_raw_water_consumption: 43,
      water_treatment_electricity: 4.608,
      electrolyzer_electricity: 55.7,
      drying_purification: 0.3,
      compression_electricity: 2,
      indian_grid_ef: 0.729,
      non_re_captive_power_ef: 0.969,
      td_losses: 0.1725,
      renewable_energy: 1431,
      grid_electricity: 0.3264,
      nonre_captive_power: 0,
      grid_connected: true,
      fuel_quantity: "coal",
      fuel_quantity_value: 0.6
    },
    "2": { // Surface Water
      water_type_ef: "surface",
      water_type_emission_factor: 0.000551655,
      water_treatment_material_ef: 0.000909,
      electrolyzer_raw_water_consumption: 15.46,
      cooling_raw_water_consumption: 45.6,
      water_treatment_electricity: 6.3386,
      electrolyzer_electricity: 55.7,
      drying_purification: 0.3,
      compression_electricity: 2,
      indian_grid_ef: 0.729,
      non_re_captive_power_ef: 0.969,
      td_losses: 0.1725,
      renewable_energy: 1431,
      grid_electricity: 0.3264,
      nonre_captive_power: 0,
      grid_connected: true,
      fuel_quantity: "coal",
      fuel_quantity_value: 0.6
    },
    "3": { // Ground Water
      water_type_ef: "ground",
      water_type_emission_factor: 0.001078869,
      water_treatment_material_ef: 0.007376,
      electrolyzer_raw_water_consumption: 15.36,
      cooling_raw_water_consumption: 45.2,
      water_treatment_electricity: 7.68,
      electrolyzer_electricity: 55.7,
      drying_purification: 0.3,
      compression_electricity: 2,
      indian_grid_ef: 0.729,
      non_re_captive_power_ef: 0.969,
      td_losses: 0.1725,
      renewable_energy: 1431,
      grid_electricity: 0.3264,
      nonre_captive_power: 0,
      grid_connected: true,
      fuel_quantity: "coal",
      fuel_quantity_value: 0.6
    },
    "4": { // Sea Water
      water_type_ef: "desalinated",
      water_type_emission_factor: 0.005601805,
      water_treatment_material_ef: 0.003646,
      electrolyzer_raw_water_consumption: 29.2,
      cooling_raw_water_consumption: 46.74,
      water_treatment_electricity: 137.824,
      electrolyzer_electricity: 55.7,
      drying_purification: 0.3,
      compression_electricity: 2,
      indian_grid_ef: 0.729,
      non_re_captive_power_ef: 0.969,
      td_losses: 0.1725,
      renewable_energy: 1431,
      grid_electricity: 0.3264,
      nonre_captive_power: 0,
      grid_connected: true,
      fuel_quantity: "coal",
      fuel_quantity_value: 0.6
    },
    "5": { // Waste Water
      water_type_ef: "recycled",
      water_type_emission_factor: 0.001125714,
      water_treatment_material_ef: 0.001182,
      electrolyzer_raw_water_consumption: 0,
      cooling_raw_water_consumption: 0,
      water_treatment_electricity: 0,
      electrolyzer_electricity: 55.7,
      drying_purification: 0.3,
      compression_electricity: 2,
      indian_grid_ef: 0.729,
      non_re_captive_power_ef: 0.969,
      td_losses: 0.1725,
      renewable_energy: 1431,
      grid_electricity: 0.3264,
      nonre_captive_power: 0,
      grid_connected: true,
      fuel_quantity: "coal",
      fuel_quantity_value: 0.6
    }
  };

  const alkalineDefaultSets = {
    "1": { // Tap Water
      water_type_ef: "tap",
      water_type_emission_factor: 0.000358576,
      water_treatment_material_ef: 0.000516,
      electrolyzer_raw_water_consumption: 18.37,
      cooling_raw_water_consumption: 31,
      water_treatment_electricity: 5.511,
      electrolyzer_electricity: 51,
      drying_purification: 0.3,
      compression_electricity: 2,
      indian_grid_ef: 0.729,
      non_re_captive_power_ef: 0.969,
      td_losses: 0.1725,
      renewable_energy: 11,
      grid_electricity: 63000,
      nonre_captive_power: 500,
      grid_connected: true,
      fuel_quantity: "coal",
      fuel_quantity_value: 0.6
    },
    "2": { // Surface Water
      water_type_ef: "surface",
      water_type_emission_factor: 0.000551655,
      water_treatment_material_ef: 0.000909,
      electrolyzer_raw_water_consumption: 18.48,
      cooling_raw_water_consumption: 32.86,
      water_treatment_electricity: 7.5768,
      electrolyzer_electricity: 51,
      drying_purification: 0.3,
      compression_electricity: 2,
      indian_grid_ef: 0.729,
      non_re_captive_power_ef: 0.969,
      td_losses: 0.1725,
      renewable_energy: 11,
      grid_electricity: 63000,
      nonre_captive_power: 500,
      grid_connected: true,
      fuel_quantity: "coal",
      fuel_quantity_value: 0.6
    },
    "3": { // Ground Water
      water_type_ef: "ground",
      water_type_emission_factor: 0.001078869,
      water_treatment_material_ef: 0.007376,
      electrolyzer_raw_water_consumption: 18.37,
      cooling_raw_water_consumption: 32.55,
      water_treatment_electricity: 9.185,
      electrolyzer_electricity: 51,
      drying_purification: 0.3,
      compression_electricity: 2,
      indian_grid_ef: 0.729,
      non_re_captive_power_ef: 0.969,
      td_losses: 0.1725,
      renewable_energy: 11,
      grid_electricity: 63000,
      nonre_captive_power: 500,
      grid_connected: true,
      fuel_quantity: "coal",
      fuel_quantity_value: 0.6
    },
    "4": { // Sea Water
      water_type_ef: "desalinated",
      water_type_emission_factor: 0.005601805,
      water_treatment_material_ef: 0.003646,
      electrolyzer_raw_water_consumption: 34.1,
      cooling_raw_water_consumption: 32.86,
      water_treatment_electricity: 160.952,
      electrolyzer_electricity: 51,
      drying_purification: 0.3,
      compression_electricity: 2,
      indian_grid_ef: 0.729,
      non_re_captive_power_ef: 0.969,
      td_losses: 0.1725,
      renewable_energy: 11,
      grid_electricity: 63000,
      nonre_captive_power: 500,
      grid_connected: true,
      fuel_quantity: "coal",
      fuel_quantity_value: 0.6
    },
    "5": { // Waste Water
      water_type_ef: "recycled",
      water_type_emission_factor: 0.001125714,
      water_treatment_material_ef: 0.001182,
      electrolyzer_raw_water_consumption: 0,
      cooling_raw_water_consumption: 0,
      water_treatment_electricity: 0,
      electrolyzer_electricity: 51,
      drying_purification: 0.3,
      compression_electricity: 2,
      indian_grid_ef: 0.729,
      non_re_captive_power_ef: 0.969,
      td_losses: 0.1725,
      renewable_energy: 11,
      grid_electricity: 63000,
      nonre_captive_power: 500,
      grid_connected: true,
      fuel_quantity: "coal",
      fuel_quantity_value: 0.6
    }
  };

  // Calculate operating days
  const calculateOperatingDays = () => {
    if (!rangeInfo.startDate || !rangeInfo.endDate) return 0;
    const diffTime = Math.max(rangeInfo.endDate.getTime() - rangeInfo.startDate.getTime(), 0);
    if (diffTime === 0) {
      return 1;
    }
    return Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  };

  // Calculate total water consumption
  const calculateElectrolyzerPlantRequirement = () => {
    return formData.electrolyzer_raw_water_consumption * formData.hydrogen_production;
  };

  const calculateCoolingPlantRequirement = () => {
    return formData.cooling_raw_water_consumption * formData.hydrogen_production;
  };

  const calculateTotalWaterConsumption = () => {
    return calculateElectrolyzerPlantRequirement() + calculateCoolingPlantRequirement();
  };

  // Calculate total electricity consumption
  const calculateTotalElectricityConsumption = () => {
    if (formData.electricity_mode === "meter") {
      return formData.meter_reading || 0;
    }

    return (formData.water_treatment_electricity + formData.electrolyzer_electricity + 
           formData.drying_purification + formData.compression_electricity) * 
           formData.hydrogen_production * 1000;
  };

  // Calculate thermal energy (for Solid Oxide)
  const calculateThermalEnergy = () => {
    return formData.thermal_energy_consumption * formData.hydrogen_production * 1000;
  };

  const calculateBalanceElectricity = () => {
    const renewableElectricity = formData.renewable_energy || 0;
    const gridElectricity = formData.grid_electricity || 0;
    const nonReCaptivePower = formData.nonre_captive_power || 0;
    const totalElectricityConsumption = calculateTotalElectricityConsumption();
    
    return (renewableElectricity + gridElectricity + nonReCaptivePower) - totalElectricityConsumption;
  };

  // Default values based on selections
  const getDefaultFuelEF = (fuelType: string) => {
    const defaults: { [key: string]: number } = {
      'coal': 0.97,
      'lignite': 0.95,
      'natural_gas': 0.44,
      'bio_diesel': 0.72,
      'biomass': 0.15
    };
    return defaults[fuelType] || 0.97;
  };

  const getDefaultThermalFuelEF = (fuelType: string) => {
    const defaults: { [key: string]: number } = {
      'coal': 0.97,
      'lignite': 0.95,
      'natural_gas': 0.44,
      'bio_diesel': 0.72,
      'biomass': 0.15
    };
    return defaults[fuelType] || 0.44;
  };

  // Update form data when dropdowns change
  const handleDropdownChange = (field: string, value: any) => {
    setFormData(prev => {
      const newData = { ...prev, [field]: value };
      
      // Update dependent values based on selection
      if (field === 'fuel_quantity') {
        newData.fuel_quantity_value = getDefaultFuelEF(value);
        newData.non_re_captive_power_ef = getNonReCaptivePowerEf(value);
      } else if (field === 'thermal_fuel_quantity') {
        newData.thermal_fuel_quantity_value = getDefaultThermalFuelEF(value);
      }
      
      return newData;
    });
  };


  const tableWrapperClasses = "overflow-x-auto shadow-md rounded-lg";
  const tableClasses = "min-w-full border-collapse";
  const thClasses = "text-left px-4 py-3 text-sm font-medium text-gray-700 bg-gray-100 dark:bg-gray-800 dark:text-gray-100";
  const tdClasses = "px-4 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100";
  const inputClasses =
    "border border-gray-300 dark:border-gray-700 rounded px-2 py-1 w-1/2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-300 dark:focus:ring-blue-700";
  const handleLoadSimulation = async () => {
    if (!simulationId.trim()) return;
    
    try {
      const token = localStorage.getItem("access_token");
      if (!token) throw new Error("No access token found.");

      const response = await fetch(`${apiBaseUrl}/ghcisimulations/simulation/${simulationId}/`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to load simulation: ${response.status}`);
      }

      const data = await response.json();
      
        // Update form data with loaded simulation values
        setFormData(prev => ({
          ...prev,
          simulation_name: data.name || data.simulation_name,
          start_date: data.start_date,
          end_date: data.end_date,
          hydrogen_production: data.hydrogen_production,
        water_type_ef: data.water_consumption?.water_type || prev.water_type_ef,
        water_type_emission_factor: data.water_consumption?.water_type_emission_factor || prev.water_type_emission_factor,
        water_treatment_material_ef: data.water_consumption?.water_treatment_material_ef || prev.water_treatment_material_ef,
        electrolyzer_raw_water_consumption: data.water_consumption?.electrolyzer_raw_water_consumption || prev.electrolyzer_raw_water_consumption,
        cooling_raw_water_consumption: data.water_consumption?.cooling_raw_water_consumption || prev.cooling_raw_water_consumption,
        water_treatment_electricity: data.electricity_input?.water_treatment_electricity || prev.water_treatment_electricity,
        electrolyzer_electricity: data.electricity_input?.electrolyzer_electricity || prev.electrolyzer_electricity,
        drying_purification: data.electricity_input?.drying_purification_electricity || prev.drying_purification,
        compression_electricity: data.electricity_input?.compression_electricity || prev.compression_electricity,
        indian_grid_ef: data.electricity_input?.indian_grid_ef || prev.indian_grid_ef,
        non_re_captive_power_ef: data.electricity_input?.non_re_captive_power_ef || prev.non_re_captive_power_ef,
        td_losses: data.electricity_input?.td_losses || prev.td_losses,
        renewable_energy: data.energy_supply?.renewable_energy || prev.renewable_energy,
        grid_electricity: data.energy_supply?.grid_electricity || prev.grid_electricity,
        nonre_captive_power: data.energy_supply?.non_re_captive_power || prev.nonre_captive_power,
        electricity_mode: data.energy_supply?.electricity_mode || prev.electricity_mode,
        meter_reading: data.energy_supply?.meter_reading ?? prev.meter_reading,
        grid_connected: data.non_re_captive_power?.grid_connected || prev.grid_connected,
        fuel_quantity: data.non_re_captive_power?.fuel_type || prev.fuel_quantity,
        fuel_quantity_value: data.non_re_captive_power?.fuel_quantity || prev.fuel_quantity_value,
        thermal_energy_consumption: data.thermal_energy?.thermal_energy_consumption || prev.thermal_energy_consumption,
        thermal_energy_source: data.thermal_energy?.source || prev.thermal_energy_source,
        thermal_fuel_quantity: data.thermal_energy?.fuel_type || prev.thermal_fuel_quantity,
        thermal_fuel_quantity_value: data.thermal_energy?.fuel_quantity || prev.thermal_fuel_quantity_value
      }));

      if (data.start_date && data.end_date) {
        syncTimeRangeWithDates(data.start_date, data.end_date);
      }

      setIntervalValues({});
      
      alert("Simulation loaded successfully!");
    } catch (error) {
      console.error("Error loading simulation:", error);
      alert(error instanceof Error ? error.message : "Failed to load simulation");
    }
  };

  // Default value sets for Solid Oxide electrolysis
  const solidOxideDefaultSets = {
    "1": { // Tap Water
      water_type_ef: "tap",
      water_type_emission_factor: 0.000358576,
      water_treatment_material_ef: 0.000516,
      electrolyzer_raw_water_consumption: 18.37,
      cooling_raw_water_consumption: 0, // Not specified in table
      water_treatment_electricity: 5.511,
      electrolyzer_electricity: 38,
      thermal_energy_consumption: 7, // Solid Oxide specific
      thermal_energy: 168000, // Calculated: 7.0 * 24 * 1000
      drying_purification: 0.3,
      compression_electricity: 2,
      indian_grid_ef: 0.729,
      non_re_captive_power_ef: 0.969,
      td_losses: 0.1725,
      renewable_energy: 60876.8,
      grid_electricity: 0,
      nonre_captive_power: 0,
      grid_connected: true,
      fuel_quantity: "coal",
      fuel_quantity_value: 0.6,
      thermal_energy_source: "boiler", // Solid Oxide specific
      thermal_fuel_quantity: "coal", // Solid Oxide specific
      thermal_fuel_quantity_value: 0.22, // Solid Oxide specific
      fuel_ef: 2.99 // Fuel EF for Solid Oxide
    },
    "2": { // Surface Water
      water_type_ef: "surface",
      water_type_emission_factor: 0.000551655,
      water_treatment_material_ef: 0.000909,
      electrolyzer_raw_water_consumption: 18.48,
      cooling_raw_water_consumption: 0, // Not specified in table
      water_treatment_electricity: 7.5768,
      electrolyzer_electricity: 38,
      thermal_energy_consumption: 7, // Solid Oxide specific
      thermal_energy: 168000, // Calculated: 7.0 * 24 * 1000
      drying_purification: 0.3,
      compression_electricity: 2,
      indian_grid_ef: 0.729,
      non_re_captive_power_ef: 0.969,
      td_losses: 0.1725,
      renewable_energy: 60876.8,
      grid_electricity: 0,
      nonre_captive_power: 0,
      grid_connected: true,
      fuel_quantity: "coal",
      fuel_quantity_value: 0.6,
      thermal_energy_source: "boiler", // Solid Oxide specific
      thermal_fuel_quantity: "coal", // Solid Oxide specific
      thermal_fuel_quantity_value: 0.22, // Solid Oxide specific
      fuel_ef: 2.99 // Fuel EF for Solid Oxide
    },
    "3": { // Ground Water
      water_type_ef: "ground",
      water_type_emission_factor: 0.001078869,
      water_treatment_material_ef: 0.007376,
      electrolyzer_raw_water_consumption: 18.48,
      cooling_raw_water_consumption: 0, // Not specified in table
      water_treatment_electricity: 7.5768,
      electrolyzer_electricity: 38,
      thermal_energy_consumption: 7, // Solid Oxide specific
      thermal_energy: 168000, // Calculated: 7.0 * 24 * 1000
      drying_purification: 0.3,
      compression_electricity: 2,
      indian_grid_ef: 0.729,
      non_re_captive_power_ef: 0.969,
      td_losses: 0.1725,
      renewable_energy: 60876.8,
      grid_electricity: 0,
      nonre_captive_power: 0,
      grid_connected: true,
      fuel_quantity: "coal",
      fuel_quantity_value: 0.6,
      thermal_energy_source: "boiler", // Solid Oxide specific
      thermal_fuel_quantity: "coal", // Solid Oxide specific
      thermal_fuel_quantity_value: 0.24, // Solid Oxide specific
      fuel_ef: 2.99 // Fuel EF for Solid Oxide
    },
    "4": { // Sea Water
      water_type_ef: "desalinated",
      water_type_emission_factor: 0.005601805,
      water_treatment_material_ef: 0.003646,
      electrolyzer_raw_water_consumption: 34.1,
      cooling_raw_water_consumption: 0, // Not specified in table
      water_treatment_electricity: 160.952,
      electrolyzer_electricity: 38,
      thermal_energy_consumption: 7, // Solid Oxide specific
      thermal_energy: 168000, // Calculated: 7.0 * 24 * 1000
      drying_purification: 0.3,
      compression_electricity: 2,
      indian_grid_ef: 0.729,
      non_re_captive_power_ef: 0.969,
      td_losses: 0.1725,
      renewable_energy: 60876.8,
      grid_electricity: 0,
      nonre_captive_power: 0,
      grid_connected: true,
      fuel_quantity: "coal",
      fuel_quantity_value: 0.6,
      thermal_energy_source: "boiler", // Solid Oxide specific
      thermal_fuel_quantity: "coal", // Solid Oxide specific
      thermal_fuel_quantity_value: 0.25, // Solid Oxide specific
      fuel_ef: 2.99 // Fuel EF for Solid Oxide
    },
    "5": { // Waste Water
      water_type_ef: "recycled",
      water_type_emission_factor: 0.001125714,
      water_treatment_material_ef: 0.001182,
      electrolyzer_raw_water_consumption: 0,
      cooling_raw_water_consumption: 0, // Not specified in table
      water_treatment_electricity: 0,
      electrolyzer_electricity: 38,
      thermal_energy_consumption: 7, // Solid Oxide specific
      thermal_energy: 168000, // Calculated: 7.0 * 24 * 1000
      drying_purification: 0.3,
      compression_electricity: 2,
      indian_grid_ef: 0.729,
      non_re_captive_power_ef: 0.969,
      td_losses: 0.1725,
      renewable_energy: 60876.8,
      grid_electricity: 0,
      nonre_captive_power: 0,
      grid_connected: true,
      fuel_quantity: "coal",
      fuel_quantity_value: 0.6,
      thermal_energy_source: "boiler", // Solid Oxide specific
      thermal_fuel_quantity: "coal", // Solid Oxide specific
      thermal_fuel_quantity_value: 0.26 // Solid Oxide specific
    }
  };

  const handleLoadDefaults = () => {
    // Load default values based on simulation type and selected set
    if (simulationType === "pem") {
      const selectedDefaults = pemDefaultSets[selectedDefaultSet as keyof typeof pemDefaultSets];
      if (selectedDefaults) {
        setFormData(prev => {
          const next = { ...prev, ...selectedDefaults };
          if (selectedDefaults.fuel_quantity) {
            next.non_re_captive_power_ef = getNonReCaptivePowerEf(selectedDefaults.fuel_quantity);
          }
          return next;
        });
      }
    } else if (simulationType === "alkaline") {
      const selectedDefaults = alkalineDefaultSets[selectedDefaultSet as keyof typeof alkalineDefaultSets];
      if (selectedDefaults) {
        setFormData(prev => {
          const next = { ...prev, ...selectedDefaults };
          if (selectedDefaults.fuel_quantity) {
            next.non_re_captive_power_ef = getNonReCaptivePowerEf(selectedDefaults.fuel_quantity);
          }
          return next;
        });
      }
    } else if (simulationType === "solid_oxide") {
      const selectedDefaults = solidOxideDefaultSets[selectedDefaultSet as keyof typeof solidOxideDefaultSets];
      if (selectedDefaults) {
        setFormData(prev => {
          const next = { ...prev, ...selectedDefaults };
          if (selectedDefaults.fuel_quantity) {
            next.non_re_captive_power_ef = getNonReCaptivePowerEf(selectedDefaults.fuel_quantity);
          }
          return next;
        });
      }
    }
    // No else block - form starts empty and only loads values when user selects a default set
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      console.log("Selected file:", file.name);
      
      // Parse CSV file and update form data
      file.text().then((csv) => {
        const lines = csv.split('\n');
        const headers = lines[0].split(',');
        const data = lines[1]?.split(',') || [];
        
        // Map CSV data to form fields
        const csvData: any = {};
        for (const [index, header] of headers.entries()) {
          const value = data[index]?.trim();
          if (value && !Number.isNaN(Number(value))) {
            csvData[header.trim()] = Number(value);
          } else if (value) {
            csvData[header.trim()] = value;
          }
        }
        
        // Update form data with CSV values
        setFormData(prev => {
          const next = { ...prev, ...csvData };
          if (csvData.fuel_quantity && !csvData.non_re_captive_power_ef) {
            next.non_re_captive_power_ef = getNonReCaptivePowerEf(csvData.fuel_quantity);
          }
          return next;
        });
      });
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => {
      const next = { ...prev, [field]: value };
      if (field === 'fuel_quantity') {
        next.non_re_captive_power_ef = getNonReCaptivePowerEf(value);
      }
      return next;
    });
  };


  // Helper functions to prepare data for API
  const prepareSimulationData = () => {
    const baseData = {
      simulation_name: formData.simulation_name,
      simulation_type: simulationType,
      start_date: formData.start_date,
      end_date: formData.end_date,
      operating_days: calculateOperatingDays(),
      hydrogen_production: formData.hydrogen_production, // in tons
      purity,
      
      // Water Consumption
      water_consumption: {
        water_type: formData.water_type_ef,
        water_type_emission_factor: formData.water_type_emission_factor,
        water_treatment_material_ef: formData.water_treatment_material_ef,
        electrolyzer_raw_water_consumption: calculateElectrolyzerPlantRequirement(),
        cooling_raw_water_consumption: calculateCoolingPlantRequirement(),
        total_water_consumption: calculateTotalWaterConsumption()
      },
      
      // Electricity Input
      electricity_input: {
        water_treatment_electricity: formData.water_treatment_electricity,
        electrolyzer_electricity: formData.electrolyzer_electricity,
        drying_purification_electricity: formData.drying_purification,
        compression_electricity: formData.compression_electricity,
        indian_grid_ef: formData.indian_grid_ef,
        non_re_captive_power_ef: formData.non_re_captive_power_ef,
        td_losses: formData.td_losses,
        ...(simulationType === "solid_oxide" && { 
          thermal_energy_consumption: formData.thermal_energy_consumption,
          fuel_ef: formData.fuel_ef
        })
      },
      
      // Energy Supply
      energy_supply: {
        total_electricity_consumption: calculateTotalElectricityConsumption(),
        renewable_energy: formData.renewable_energy,
        grid_electricity: formData.grid_electricity,
        non_re_captive_power: formData.nonre_captive_power,
        electricity_mode: formData.electricity_mode,
        meter_reading: formData.meter_reading,
        ...(simulationType === "solid_oxide" && { thermal_energy: calculateThermalEnergy() })
      },
      
      // Non RE Captive Power
      non_re_captive_power: {
        grid_connected: formData.grid_connected,
        fuel_type: formData.fuel_quantity,
        fuel_quantity: formData.fuel_quantity_value
      }
      };

      // Add thermal energy data for Solid Oxide
    if (simulationType === "solid_oxide") {
      return {
        ...baseData,
        thermal_energy: {
          source: formData.thermal_energy_source,
          fuel_type: formData.thermal_fuel_quantity,
          fuel_quantity: formData.thermal_fuel_quantity_value
        }
      };
    }

    return baseData;
  };

  const sendSimulationRequest = async (simulationData: any, token: string) => {
      const endpoint = `${apiBaseUrl}/ghcisimulations/simulation/`;
      const response = await fetch(endpoint, {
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

    return await response.json();
  };

  const handleRunSimulation = async () => {
    try {
      const token = localStorage.getItem("access_token");
      if (!token) throw new Error("No access token found.");

      const simulationData = prepareSimulationData();
      console.log("📤 Sending simulation data:", simulationData);
      
      const data = await sendSimulationRequest(simulationData, token);
      console.log("✅ Simulation result:", data);

      const simulationId = data.simulation_id || data.id;
      const simulationNumber = data.simulation_number ?? 1; 
      if (!simulationId) throw new Error("Simulation ID missing in response");
      
      const resultsRoute = `/dashboard/simulations/ghci-${simulationType}-results/${simulationId}`;
      navigate(resultsRoute, { state: {
        ...data,
        simulationNumber,
        simulationType
      }});

    } catch (err) {
      console.error("⚠️ Simulation error:", err);
      alert(err instanceof Error ? err.message : "Unknown error");
    }
  };

  // Autofill dropdown state for previous simulations
  type SimulationSummary = {
    simulation_id?: string | number;
    simulation_number?: string | number;
    simulation_name?: string;
    simulation_type?: string;
  };
  const [allSimulations, setAllSimulations] = useState<SimulationSummary[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [filteredSimulations, setFilteredSimulations] = useState<SimulationSummary[]>([]);

  // Fetch all previous GHCI Electrolysis simulations for autofill
  useEffect(() => {
    const fetchSimulations = async () => {
      try {
        const token = localStorage.getItem("access_token");
        if (!token) return;
        const response = await fetch(`${apiBaseUrl}/ghcisimulations/simulation/list/`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });
        if (!response.ok) throw new Error("Failed to fetch simulations");
        const data = await response.json();
        setAllSimulations(data);
      } catch (err) {
        // Silent fail for UX - log to console for debugging
        console.warn("Failed to fetch simulations:", err);
      }
    };
    fetchSimulations();
  }, []);

  // Filter simulations for autofill
  useEffect(() => {
    if (simulationId.trim()) {
      setFilteredSimulations(
        allSimulations.filter(
          (sim) =>
          sim.simulation_id?.toString().includes(simulationId) ||
          sim.simulation_number?.toString().includes(simulationId) ||
          sim.simulation_name?.toLowerCase().includes(simulationId.toLowerCase())
        )
      );
    } else {
      setFilteredSimulations(allSimulations);
    }
  }, [simulationId, allSimulations]);

  return (
    <div className="space-y-10 bg-transparent text-gray-900 dark:text-gray-100 transition-colors duration-300 mr-4 ml-4 mt-6">
      <GHCICSVStructureModal open={csvModalOpen} onClose={() => setCsvModalOpen(false)} />
      {/* Back button */}
      <button
        onClick={() => navigate("/dashboard/simulations/new-ghci")}
        className="px-4 py-2 bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-100 hover:bg-gray-300 dark:hover:bg-gray-700 rounded transition"
      >
        ← Back to Simulations
      </button>

      {/* Simulation Info Header */}
      <div className="bg-gradient-to-r from-blue-50 to-green-50 dark:from-blue-900/20 dark:to-green-900/20 p-6 rounded-lg border border-blue-200 dark:border-blue-700">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          GHCI Electrolysis Simulation
        </h1>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Methodology</h3>
            <p className="text-lg font-semibold text-blue-600 dark:text-blue-400">{getMethodologyDisplay(methodology)}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Electrolysis Type</h3>
            <p className="text-lg font-semibold text-green-600 dark:text-green-400">{getSimulationTypeDisplay(simulationType)}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Hydrogen Purity</h3>
            <p className="text-lg font-semibold text-purple-600 dark:text-purple-400">{purity}</p>
          </div>
        </div>
        {simulationName && (
          <div className="mt-4 bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Simulation Name</h3>
            <p className="text-lg font-semibold text-gray-900 dark:text-white">{simulationName}</p>
          </div>
        )}
      </div>

      {/* Load Existing Simulation with Autofill Dropdown */}
      <section>
        <h2 className="text-lg font-semibold mb-4">Load Existing Simulation</h2>
        <div className="flex gap-4 items-start">
          <div className="relative" style={{minWidth: '16rem'}}>
            <label htmlFor="simulationId" className="block mb-2 font-medium text-gray-100">Simulation:</label>
            <input
              id="simulationId"
              type="text"
              value={simulationId}
              onChange={e => {
                setSimulationId(e.target.value);
                setShowDropdown(true);
              }}
              placeholder="Enter name or no"
              className="custom-select-menu custom-select-arrow w-full text-lg bg-gray-800 text-gray-100 border-green-400 focus:border-green-500 focus:ring-2 focus:ring-green-500 rounded-xl placeholder-gray-400"
              autoComplete="off"
              onFocus={() => setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
            />
            {/* Autofill dropdown */}
            {showDropdown && simulationId && (
              <div className="absolute left-0 right-0 mt-1 z-10 bg-gray-900 border border-gray-800 rounded-lg shadow-lg max-h-96 overflow-y-auto">
                {filteredSimulations
                  .filter(sim => {
                    const val = simulationId.toLowerCase();
                    // Only show simulations matching the current simulationType
                    const matchesType = sim.simulation_type === simulationType;
                    return matchesType && (
                      sim.simulation_name?.toLowerCase().includes(val) ||
                      (sim.simulation_number != null && String(sim.simulation_number).includes(val))
                    );
                  })
                  .map(sim => (
                    <button
                      key={sim.simulation_id || sim.simulation_number}
                      className="w-full text-left px-4 py-2 mb-1 rounded-lg transition-colors duration-150 font-semibold text-gray-100 hover:bg-gray-800 focus:bg-blue-700 focus:text-white"
                      onMouseDown={() => {
                        setSimulationId(sim.simulation_name ? sim.simulation_name : String(sim.simulation_number));
                        setShowDropdown(false);
                      }}
                      style={{outline: 'none'}}
                    >
                      <span className="block text-lg">{sim.simulation_name ? sim.simulation_name : `Simulation #${sim.simulation_number}`}</span>
                      <span className="block text-xs text-gray-400">#{sim.simulation_number}</span>
                    </button>
                  ))}
              </div>
            )}
          </div>
          <button
            className="px-6 py-3 text-lg font-semibold bg-green-600 text-white rounded-xl hover:bg-green-700 focus:bg-green-800 focus:ring-2 focus:ring-green-500 transition mt-8"
            style={{minWidth: '8rem', width: 'fit-content'}}
            onClick={handleLoadSimulation}
            disabled={!simulationId}
          >
            Load Simulation
          </button>
        </div>
      </section>

      {/* Load Default Values */}
      <div className="space-y-4">
        <div>
          <label htmlFor="default-value-set" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Select Default Value Set:
          </label>
          <CustomDropdown
            value={selectedDefaultSet}
            onChange={(value) => setSelectedDefaultSet(String(value))}
            placeholder="Select default set"
            options={[
              { label: "Set 1: Tap Water", value: "1" },
              { label: "Set 2: Surface Water", value: "2" },
              { label: "Set 3: Ground Water", value: "3" },
              { label: "Set 4: Sea Water", value: "4" },
              { label: "Set 5: Waste Water", value: "5" }
            ]}
          />
        </div>
        <button
          onClick={handleLoadDefaults}
          className="px-6 py-2 bg-green-500 hover:bg-green-600 text-white rounded-md font-medium transition-colors"
        >
          Load Default Values
        </button>
      </div>

      {/* Import Inputs from CSV */}
      <div>
        <h3 className="text-lg font-bold mb-4 text-white">Import Inputs from CSV</h3>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <input
              type="file"
              id="csvFile"
              accept=".csv"
              onChange={handleFileSelect}
              className="hidden"
            />
            <label
              htmlFor="csvFile"
              className="px-6 py-2 bg-gray-400 hover:bg-gray-500 text-black rounded-md font-medium cursor-pointer transition-colors"
            >
              Choose file
            </label>
            <span className="text-gray-300">
              {selectedFile ? selectedFile.name : "No file chosen"}
            </span>
          </div>
          <button
            className="px-6 py-2 bg-theme-primary text-white font-medium rounded hover:bg-green-600 dark:bg-green-700 dark:hover:bg-green-800 transition"
            onClick={() => setCsvModalOpen(true)}
          >
            View/Download CSV Structure
          </button>
        </div>
      </div>

      {/* Input Fields Section */}
        <section>
        <h2 className="text-lg font-semibold mb-4">Input Fields</h2>
          <div className={tableWrapperClasses + ' bg-gray-100 dark:bg-gray-800'}>
            <table className={tableClasses}>
              <thead>
                <tr>
                  <th className={thClasses}>Parameter</th>
                  <th className={thClasses}>Value</th>
                  <th className={thClasses}>Unit</th>
                </tr>
              </thead>
              <tbody>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Frequency</td>
                <td className={tdClasses}>
                  <CustomDropdown
                    value={frequencyMode}
                    onChange={(value) => handleFrequencyChange(value as FrequencyOption)}
                    placeholder="Select frequency"
                    options={[
                      { label: "Hourly", value: "hourly" },
                      { label: "Daily", value: "daily" },
                      { label: "Weekly", value: "weekly" },
                      { label: "Monthly", value: "monthly" }
                    ]}
                  />
                </td>
                <td className={tdClasses}>-</td>
              </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>{currentFrequencyConfig.startLabel}</td>
                <td className={tdClasses}>
                  <input
                    type={currentFrequencyConfig.inputType}
                    value={timeRange[currentFrequencyConfig.startField]}
                    onChange={(e) => handleRangeInputChange(currentFrequencyConfig.startField, e.target.value)}
                    className={inputClasses}
                    disabled={false}
                    step={currentFrequencyConfig.step}
                  />
                </td>
                <td className={tdClasses}>-</td>
              </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>{currentFrequencyConfig.endLabel}</td>
                <td className={tdClasses}>
                  <input
                    type={currentFrequencyConfig.inputType}
                    value={timeRange[currentFrequencyConfig.endField]}
                    onChange={(e) => handleRangeInputChange(currentFrequencyConfig.endField, e.target.value)}
                    className={inputClasses}
                    disabled={false}
                    step={currentFrequencyConfig.step}
                  />
                </td>
                <td className={tdClasses}>-</td>
              </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Operating Days</td>
                <td className={tdClasses}>
                  <span className="text-gray-600 dark:text-gray-400">{calculateOperatingDays()}</span>
                </td>
                <td className={tdClasses}>days</td>
              </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Hydrogen Production</td>
                <td className={tdClasses}>
                  <input
                    type="number"
                    value={formData.hydrogen_production}
                    onChange={(e) => handleInputChange('hydrogen_production', Number.parseFloat(e.target.value))}
                    className={inputClasses}
                    disabled={hasBreakdownValues}
                  />
                  {hasBreakdownValues && (
                    <p className="text-xs text-gray-500 mt-1">Driven by breakdown inputs</p>
                  )}
                </td>
                <td className={tdClasses}>Tons</td>
              </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Across Period Hydrogen Production</td>
                <td className={tdClasses}>
                  <span className="text-gray-600 dark:text-gray-400">
                    {hydrogenProductionDisplay * calculateOperatingDays()}
                  </span>
                </td>
                <td className={tdClasses}>Tons</td>
              </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Plant Capacity</td>
                <td className={tdClasses}>
                  <input
                    type="number"
                    value={formData.plant_capacity}
                    onChange={(e) => handleInputChange('plant_capacity', Number.parseFloat(e.target.value))}
                    className={inputClasses}
                    disabled={false}
                  />
                </td>
                <td className={tdClasses}>MW</td>
              </tr>
              </tbody>
            </table>
          </div>
        </section>

      {/* Hydrogen Production CSV */}
      <section>
        <h2 className="text-lg font-semibold mb-2">Hydrogen Production CSV</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
          Set the frequency and range above, download the interval template, fill hydrogen production (kg) per row, then upload the CSV to populate totals automatically.
        </p>
        <div className="flex flex-wrap gap-3 items-center">
          <button
            className="px-4 py-2 text-sm font-semibold rounded bg-theme-primary text-white disabled:opacity-50"
            onClick={handleDownloadBreakdownCsv}
            disabled={!intervals.length}
          >
            Download CSV Structure
          </button>
          <button
            className="px-4 py-2 text-sm font-semibold rounded bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100 disabled:opacity-50"
            onClick={() => hydrogenCsvInputRef.current?.click()}
            disabled={!intervals.length}
          >
            Upload Hydrogen CSV
          </button>
          <input
            ref={hydrogenCsvInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleHydrogenCsvImport}
          />
          {hydrogenCsvFileName && (
            <span className="text-xs text-gray-500 dark:text-gray-400">Last upload: {hydrogenCsvFileName}</span>
          )}
        </div>
        {intervals.length === 0 && (
          <div className="mt-3 p-4 rounded bg-yellow-50 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-200">
            Provide a valid start and end to enable CSV actions.
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-gray-700 dark:text-gray-300">
          <span>Total Hydrogen Input: {hydrogenTotalKg.toFixed(2)} kg</span>
          <span>Converted Total: {hydrogenProductionDisplay.toFixed(3)} tons</span>
          <span>Across Period: {(hydrogenProductionDisplay * calculateOperatingDays()).toFixed(3)} tons</span>
        </div>
      </section>

      {/* Water Consumption Table */}
      <section>
        <h2 className="text-lg font-semibold mb-4">Water Consumption</h2>
        <div className={tableWrapperClasses + ' bg-gray-100 dark:bg-gray-800'}>
          <table className={tableClasses}>
            <thead>
              <tr>
                <th className={thClasses}>Parameter</th>
                <th className={thClasses}>Value</th>
                <th className={thClasses}>Unit</th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Water Type EF</td>
                <td className={tdClasses}>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <span className="flex-1 px-3 py-2 rounded bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-200">
                      {formatWaterTypeLabel(formData.water_type_ef)}
                    </span>
                    <span className="flex-1 px-3 py-2 rounded bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-200">
                      {typeof formData.water_type_emission_factor === 'number'
                        ? formData.water_type_emission_factor.toFixed(6)
                        : '0.000000'}
                    </span>
                  </div>
                </td>
                <td className={tdClasses}>  kg CO₂/kg H₂</td>
              </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Water Treatment Material EF</td>
                  <td className={tdClasses}>
                      <input
                        type="number"
                    value={formData.water_treatment_material_ef}
                    onChange={(e) => handleInputChange('water_treatment_material_ef', Number.parseFloat(e.target.value))}
                        className={inputClasses}
                    disabled={false}
                  />
                </td>
                <td className={tdClasses}>kg CO₂/kg H₂</td>
              </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Electrolyzer Raw Water Consumption</td>
                <td className={tdClasses}>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={formData.electrolyzer_raw_water_consumption}
                      onChange={(e) => handleInputChange('electrolyzer_raw_water_consumption', Number.parseFloat(e.target.value))}
                      className={inputClasses + " flex-1"}
                      disabled={false}
                      placeholder="Per kg H2"
                    />
                    <span className="text-gray-600 dark:text-gray-400 flex-1 text-center py-2 bg-gray-100 dark:bg-gray-700 rounded px-3">
                      {calculateElectrolyzerPlantRequirement().toFixed(2)}
                    </span>
                  </div>
                </td>
                <td className={tdClasses}>Kg H2O/kg H2 | Kg</td>
              </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Cooling Raw Water Consumption</td>
                <td className={tdClasses}>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={formData.cooling_raw_water_consumption}
                      onChange={(e) => handleInputChange('cooling_raw_water_consumption', Number.parseFloat(e.target.value))}
                      className={inputClasses + " flex-1"}
                      disabled={false}
                      placeholder="Per kg H2"
                    />
                    <span className="text-gray-600 dark:text-gray-400 flex-1 text-center py-2 bg-gray-100 dark:bg-gray-700 rounded px-3">
                      {calculateCoolingPlantRequirement().toFixed(2)}
                    </span>
                  </div>
                </td>
                <td className={tdClasses}>Kg H2O/kg H2 | Kg</td>
              </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Total Water Consumption</td>
                <td className={tdClasses}>
                  <div className="flex gap-2">
                    <span className="text-gray-600 dark:text-gray-400 flex-1 text-center py-2 bg-gray-100 dark:bg-gray-700 rounded px-3">
                      {calculateTotalWaterConsumption().toFixed(2)}
                    </span>
                    <span className="text-gray-600 dark:text-gray-400 flex-1 text-center py-2 bg-gray-100 dark:bg-gray-700 rounded px-3">
                      {calculateTotalWaterConsumption().toFixed(2)}
                    </span>
                    </div>
                  </td>
                <td className={tdClasses}>Kg | Kg</td>
                </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Electricity Input Table */}
      <section>
        <h2 className="text-lg font-semibold mb-4">Electricity Input</h2>
        <div className={tableWrapperClasses + ' bg-gray-100 dark:bg-gray-800'}>
          <table className={tableClasses}>
            <thead>
              <tr>
                <th className={thClasses}>Parameter</th>
                <th className={thClasses}>Value</th>
                <th className={thClasses}>Unit</th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Water Treatment Electricity Consumption</td>
                <td className={tdClasses}>
                  <input
                    type="number"
                    value={formData.water_treatment_electricity}
                    onChange={e => handleInputChange('water_treatment_electricity', Number.parseFloat(e.target.value))}
                    className={inputClasses}
                    disabled={formData.electricity_mode === "meter"}
                    style={formData.electricity_mode === "meter" ? { backgroundColor: '#232936', color: '#888' } : {}}
                  />
                </td>
                <td className={tdClasses}>kWh/Kg H₂</td>
              </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Electrolyzer Electricity Consumption</td>
                <td className={tdClasses}>
                    <input
                      type="number"
                      value={formData.electrolyzer_electricity}
                      onChange={e => handleInputChange('electrolyzer_electricity', Number.parseFloat(e.target.value))}
                      className={inputClasses}
                      disabled={formData.electricity_mode === "meter"}
                      style={formData.electricity_mode === "meter" ? { backgroundColor: '#232936', color: '#888' } : {}}
                    />
                </td>
                <td className={tdClasses}>kWh/Kg H₂</td>
              </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Drying and Purification</td>
                <td className={tdClasses}>
                  <input
                    type="number"
                    value={formData.drying_purification}
                    onChange={e => handleInputChange('drying_purification', Number.parseFloat(e.target.value))}
                    className={inputClasses}
                    disabled={formData.electricity_mode === "meter"}
                    style={formData.electricity_mode === "meter" ? { backgroundColor: '#232936', color: '#888' } : {}}
                  />
                </td>
                <td className={tdClasses}>kWh/Kg H₂</td>
              </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Compression Electricity Consumption</td>
                <td className={tdClasses}>
                  <input
                    type="number"
                    value={formData.compression_electricity}
                    onChange={e => handleInputChange('compression_electricity', Number.parseFloat(e.target.value))}
                    className={inputClasses}
                    disabled={formData.electricity_mode === "meter"}
                    style={formData.electricity_mode === "meter" ? { backgroundColor: '#232936', color: '#888' } : {}}
                  />
                </td>
                <td className={tdClasses}>kWh/Kg H₂</td>
              </tr>
              {simulationType === "solid_oxide" && (
                <tr className="bg-white hover:bg-blue-50 transition">
                  <td className={`${tdClasses} font-medium`}>Thermal Energy Consumption</td>
                  <td className={tdClasses}>
                    <input
                      type="number"
                      value={formData.thermal_energy_consumption}
                      onChange={(e) => handleInputChange('thermal_energy_consumption', Number.parseFloat(e.target.value))}
                          className={inputClasses}
                      disabled={false}
                    />
                    </td>
                  <td className={tdClasses}>kWh/Kg H₂</td>
                  </tr>
              )}
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Indian Grid EF</td>
                    <td className={tdClasses}>
                      <input
                        type="number"
                    value={formData.indian_grid_ef}
                    onChange={(e) => handleInputChange('indian_grid_ef', Number.parseFloat(e.target.value))}
                        className={inputClasses}
                        disabled={false}
                      />
                    </td>
                <td className={tdClasses}>kg CO₂/kWh</td>
                  </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Non RE Captive Power EF</td>
                    <td className={tdClasses}>
                      <input
                    type="number"
                    value={formData.non_re_captive_power_ef}
                    onChange={(e) => handleInputChange('non_re_captive_power_ef', Number.parseFloat(e.target.value))}
                        className={inputClasses}
                        disabled={false}
                      />
                    </td>
                <td className={tdClasses}>kg CO₂/kWh</td>
                  </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>T&D Losses</td>
                    <td className={tdClasses}>
                      <input
                    type="number"
                    value={formData.td_losses}
                    onChange={(e) => handleInputChange('td_losses', Number.parseFloat(e.target.value))}
                        className={inputClasses}
                        disabled={false}
                      />
                    </td>
                <td className={tdClasses}>%</td>
                  </tr>
              {simulationType === "solid_oxide" && (
                <tr className="bg-white hover:bg-blue-50 transition">
                  <td className={`${tdClasses} font-medium`}>Fuel EF</td>
                  <td className={tdClasses}>
                    <input
                      type="number"
                      value={formData.fuel_ef || 0}
                      onChange={(e) => handleInputChange('fuel_ef', Number.parseFloat(e.target.value))}
                      className={inputClasses}
                      disabled={false}
                      step="0.000001"
                    />
                  </td>
                  <td className={tdClasses}>KgCO2e/Kg Fuel</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Energy Supply Table */}
      <section>
        <h2 className="text-lg font-semibold mb-4">Energy Supply</h2>
        <div className={tableWrapperClasses + ' bg-gray-100 dark:bg-gray-800'}>
          <table className={tableClasses}>
            <thead>
              <tr>
                <th className={thClasses}>Parameter</th>
                <th className={thClasses}>Value</th>
                <th className={thClasses}>Unit</th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Electricity Consumption Mode</td>
                <td className={tdClasses}>
                  <div className="w-1/2">
                    <CustomDropdown
                      options={[
                        { value: "total", label: "Total Electricity Consumption" },
                        { value: "meter", label: "Meter Reading" }
                      ]}
                      value={formData.electricity_mode}
                      onChange={val => setFormData(prev => ({ ...prev, electricity_mode: val }))}
                    />
                  </div>
                </td>
                <td className={tdClasses}>-</td>
              </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>
                  {formData.electricity_mode === "meter" ? "Meter Reading" : "Total Electricity Consumption"}
                </td>
                <td className={tdClasses}>
                  {formData.electricity_mode === "meter" ? (
                    <input
                      type="number"
                      value={formData.meter_reading}
                      onChange={e => setFormData(prev => ({ ...prev, meter_reading: Number.parseFloat(e.target.value) }))}
                      className={inputClasses}
                      disabled={false}
                    />
                  ) : (
                    <span className="text-gray-600 dark:text-gray-400">{calculateTotalElectricityConsumption().toFixed(2)}</span>
                  )}
                </td>
                <td className={tdClasses}>kWh</td>
              </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Renewable Energy</td>
                <td className={tdClasses}>
                  <input
                    type="number"
                    value={formData.renewable_energy}
                    onChange={(e) => handleInputChange('renewable_energy', Number.parseFloat(e.target.value))}
                    className={inputClasses}
                    disabled={false}
                  />
                </td>
                <td className={tdClasses}>kWh</td>
              </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Grid Electricity</td>
                <td className={tdClasses}>
                  <input
                    type="number"
                    value={formData.grid_electricity}
                    onChange={(e) => handleInputChange('grid_electricity', Number.parseFloat(e.target.value))}
                    className={inputClasses}
                    disabled={false}
                  />
                </td>
                <td className={tdClasses}>kWh</td>
              </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>NonRE Captive Power</td>
                  <td className={tdClasses}>
                    <input
                      type="number"
                    value={formData.nonre_captive_power}
                    onChange={(e) => handleInputChange('nonre_captive_power', Number.parseFloat(e.target.value))}
                      className={inputClasses}
                      disabled={false}
                    />
                  </td>
                <td className={tdClasses}>kWh</td>
              </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Balance Electricity</td>
                <td className={tdClasses}>
                  <span className="text-gray-600 dark:text-gray-400">{calculateBalanceElectricity().toFixed(2)}</span>
                </td>
                <td className={tdClasses}>kWh</td>
              </tr>
              {simulationType === "solid_oxide" && (
                <tr className="bg-white hover:bg-blue-50 transition">
                  <td className={`${tdClasses} font-medium`}>Thermal Energy</td>
                  <td className={tdClasses}>
                    <span className="text-gray-600 dark:text-gray-400">{calculateThermalEnergy().toFixed(2)}</span>
                  </td>
                  <td className={tdClasses}>kWh</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Non RE Captive Power Table */}
      <section>
        <h2 className="text-lg font-semibold mb-4">Non RE Captive Power</h2>
        <div className={tableWrapperClasses + ' bg-gray-100 dark:bg-gray-800'}>
          <table className={tableClasses}>
            <thead>
              <tr>
                <th className={thClasses}>Parameter</th>
                <th className={thClasses}>Value</th>
                <th className={thClasses}>Unit</th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Grid Connected</td>
                <td className={tdClasses}>
                  <CustomDropdown
                    value={formData.grid_connected.toString()}
                    onChange={(value) => handleInputChange('grid_connected', value === 'true')}
                    options={gridConnectedOptions.map((option) => ({
                      label: option.label,
                      value: option.value.toString()
                    }))}
                    placeholder="Select option"
                  />
                </td>
                <td className={tdClasses}>-</td>
              </tr>
              <tr className="bg-white hover:bg-blue-50 transition">
                <td className={`${tdClasses} font-medium`}>Fuel Quantity</td>
                <td className={tdClasses}>
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <CustomDropdown
                        value={formData.fuel_quantity}
                        onChange={(value) => handleDropdownChange('fuel_quantity', value)}
                        options={fuelQuantityOptions}
                        placeholder="Select fuel"
                      />
                    </div>
                    <input
                      type="number"
                      value={formData.fuel_quantity_value}
                      onChange={(e) => handleInputChange('fuel_quantity_value', Number.parseFloat(e.target.value))}
                      className={inputClasses}
                      disabled={false}
                      placeholder="Value"
                    />
                  </div>
                </td>
                <td className={tdClasses}>Kg/kWh</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Thermal Energy Table - Only for Solid Oxide */}
      {simulationType === "solid_oxide" && (
        <section>
          <h2 className="text-lg font-semibold mb-4">Thermal Energy</h2>
          <div className={tableWrapperClasses + ' bg-gray-100 dark:bg-gray-800'}>
            <table className={tableClasses}>
              <thead>
                <tr>
                  <th className={thClasses}>Parameter</th>
                  <th className={thClasses}>Value</th>
                  <th className={thClasses}>Unit</th>
                </tr>
              </thead>
              <tbody>
                <tr className="bg-white hover:bg-blue-50 transition">
                  <td className={`${tdClasses} font-medium`}>Source</td>
                  <td className={tdClasses}>
                    <CustomDropdown
                      value={formData.thermal_energy_source}
                      onChange={(value) => handleInputChange('thermal_energy_source', value)}
                      options={thermalSourceOptions}
                      placeholder="Select source"
                    />
                  </td>
                  <td className={tdClasses}>-</td>
                </tr>
                <tr className="bg-white hover:bg-blue-50 transition">
                  <td className={`${tdClasses} font-medium`}>Fuel Quantity</td>
                  <td className={tdClasses}>
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <CustomDropdown
                          value={formData.thermal_fuel_quantity}
                          onChange={(value) => handleDropdownChange('thermal_fuel_quantity', value)}
                          options={thermalFuelOptions}
                          placeholder="Select fuel"
                        />
                      </div>
                      <input
                        type="number"
                        value={formData.thermal_fuel_quantity_value}
                        onChange={(e) => handleInputChange('thermal_fuel_quantity_value', Number.parseFloat(e.target.value))}
                        className={inputClasses}
                        disabled={false}
                        placeholder="Value"
                      />
                    </div>
                  </td>
                  <td className={tdClasses}>Kg/kWh</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}


     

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

export default GHCIElectrolysis;