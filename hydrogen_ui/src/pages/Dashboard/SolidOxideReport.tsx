import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useParams } from "react-router-dom";
import { PieChartCard } from "../../components/PieChartCard";
import { BarChartCard } from "./Analytics";
import { downloadReportAsPDF } from "../../utils/pdfUtils";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL ?? "";

type EmissionHistoryPoint = {
  label: string;
  total: number;
  annual: number;
  id: string | undefined;
  simulation_number: number | undefined;
};

type UnknownId = string | number | null | undefined;

type HistoryDotProps = {
  cx?: number;
  cy?: number;
};

type EmissionTooltipPayload = {
  value?: number;
};

type EmissionTooltipProps = {
  active?: boolean;
  payload?: EmissionTooltipPayload[];
  label?: string | number;
};

type DotRenderer = (props: HistoryDotProps) => React.ReactElement<SVGCircleElement>;
type TooltipRenderer = (props: EmissionTooltipProps) => React.ReactElement | null;

type SolidOxideSimulationListItem = {
  id?: UnknownId;
  pk?: UnknownId;
  simulation_number?: number;
  simulation_no?: number;
  [key: string]: unknown;
};

type EmissionResultPayload = {
  total_emission_per_kg?: number;
  total_emissions?: number;
  total_annual_emission?: number;
  annual_emission?: number;
};

type SolidOxideResultPayload = {
  id?: UnknownId;
  pk?: UnknownId;
  simulation_id?: UnknownId;
  simulation_number?: number;
  simulation_no?: number;
  simulation_name?: string;
  emission_results?: EmissionResultPayload | null;
  emissionResults?: EmissionResultPayload | null;
  total_emissions?: number;
  total_annual_emission?: number;
  [key: string]: unknown;
};

const normalizeIdentifier = (value: UnknownId): string | undefined => {
  if (value === undefined || value === null) return undefined;
  return String(value);
};

const coerceNumber = (value: unknown): number => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

const createHistoryDotRenderer = (
  baseColor: string,
  highlightColor: string,
  predicate: (point?: EmissionHistoryPoint) => boolean
): DotRenderer => {
  return (props: HistoryDotProps = {}) => {
    const { cx = 0, cy = 0 } = props;
    const payload = (props as { payload?: EmissionHistoryPoint }).payload;
    const isCurrent = predicate(payload);
    const radius = isCurrent ? 7 : 4;
    const fill = isCurrent ? highlightColor : baseColor;
    const stroke = isCurrent ? "#0f172a" : "#ffffff";
    return <circle cx={cx} cy={cy} r={radius} fill={fill} stroke={stroke} strokeWidth={isCurrent ? 2 : 1} />;
  };
};

const createActiveDotRenderer = (color: string): DotRenderer => {
  return (props: HistoryDotProps = {}) => {
    const { cx = 0, cy = 0 } = props;
    return <circle cx={cx} cy={cy} r={8} fill={color} stroke="#0f172a" strokeWidth={2} />;
  };
};

const createEmissionTooltipRenderer = (metricLabel: string): TooltipRenderer => {
  return (props: EmissionTooltipProps) => {
    if (!(props?.active && props?.payload?.length)) return null;
    const value = Number(props.payload?.[0]?.value ?? 0);
    return (
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow px-3 py-2">
        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{props?.label ?? ""}</p>
        <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">
          {metricLabel}: <span className="font-bold">{value.toFixed(4)} kgCO₂eq</span>
        </p>
      </div>
    );
  };
};

const DEFAULT_REPORT_DATA = {
  simulationName: "Solid Oxide Simulation",
  simulationNumber: 1422,
  methodology: "SOEC",
  hydrogenPurity: 99.9,
  lcoh: 5.8,
  totalEmissionPerKg: 35.332025,
  totalAnnualEmissions: 1589941.125,
  inputData: {
    electricityUsage: 52800,
    waterUsage: 9200,
    thermalEnergy: 1100,
    embodiedEmission: 0.045,
  },
  energyMix: {
    solar: 32,
    wind: 21,
    grid: 37,
    biomass: 10,
  },
  sourceEmissions: {
    water: 0.011825,
    electricity: 34.8,
    thermal: 0.4752,
    embodiedSOEC: 0.045,
    embodiedR: 0,
  },
  scopeEmissions: {
    scope1: 0.4752,
    scope2: 34.8,
    scope3: 0.045,
  },
} as const;

const SolidOxideReport: React.FC = () => {
  const [showBarChart, setShowBarChart] = useState(true);
  const [showPieChart, setShowPieChart] = useState(true);
  const [showAnnualGraph, setShowAnnualGraph] = useState(true);
  const [showTotalGraph, setShowTotalGraph] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [emissionHistory, setEmissionHistory] = useState<EmissionHistoryPoint[]>([]);
  const { simulationId: routeSimulationId } = useParams<{ simulationId?: string }>();

  const reportData = DEFAULT_REPORT_DATA;

  const summaryHighlights = useMemo(
    () => [
      {
        label: "Total Emission per kg H₂",
        value: `${reportData.totalEmissionPerKg.toFixed(3)} kgCO₂eq`,
        detail: "Captured across production, utilities, and embodied load",
      },
      {
        label: "Annual Footprint",
        value: `${reportData.totalAnnualEmissions.toLocaleString()} kgCO₂eq`,
        detail: "Based on continuous SOEC operation",
      },
      {
        label: "LCOH Benchmark",
        value: `$${reportData.lcoh.toFixed(2)}/KgH₂`,
        detail: "Modeled for 85% utilization",
      },
    ],
    [reportData]
  );

  const inputRows = [
    { label: "Electricity Usage", value: reportData.inputData.electricityUsage.toLocaleString(), unit: "kWh/day" },
    { label: "Water Usage", value: reportData.inputData.waterUsage.toLocaleString(), unit: "kg/day" },
    { label: "Thermal Energy", value: reportData.inputData.thermalEnergy.toLocaleString(), unit: "kWh/day" },
    { label: "Embodied Emission", value: reportData.inputData.embodiedEmission, unit: "kgCO₂eq/kg H₂" },
  ];

  const energyMixRows = [
    { label: "Solar", value: `${reportData.energyMix.solar}%` },
    { label: "Wind", value: `${reportData.energyMix.wind}%` },
    { label: "Grid Purchase", value: `${reportData.energyMix.grid}%` },
    { label: "Biomass", value: `${reportData.energyMix.biomass}%` },
  ];

  const sourceRows = [
    { label: "Water Preparation", value: reportData.sourceEmissions.water },
    { label: "Electricity", value: reportData.sourceEmissions.electricity },
    { label: "Thermal", value: reportData.sourceEmissions.thermal },
    { label: "Embodied (SOEC Stack)", value: reportData.sourceEmissions.embodiedSOEC },
    { label: "Embodied (Replacement)", value: reportData.sourceEmissions.embodiedR },
  ];

  const scopeRows = [
    { label: "Scope 1", value: reportData.scopeEmissions.scope1 },
    { label: "Scope 2", value: reportData.scopeEmissions.scope2 },
    { label: "Scope 3", value: reportData.scopeEmissions.scope3 },
  ];

  useEffect(() => {
    const fetchHistory = async () => {
      setHistoryLoading(true);
      setHistoryError(null);
      try {
        const token = localStorage.getItem("access_token");
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const listResp = await axios.get<
          SolidOxideSimulationListItem[] | { results?: SolidOxideSimulationListItem[] }
        >(`${apiBaseUrl}/SolidOxidesimulation/list/`, { headers });
        const rawList = Array.isArray(listResp.data)
          ? listResp.data
          : listResp.data?.results || [];
        const sorted = [...rawList].sort((a, b) => {
          const aNum = Number(a.simulation_number ?? a.simulation_no ?? a.id ?? 0);
          const bNum = Number(b.simulation_number ?? b.simulation_no ?? b.id ?? 0);
          return bNum - aNum;
        });
        const slice = sorted.slice(0, 8);
        const detailResponses = await Promise.all(
          slice.map(async (sim): Promise<{ data: SolidOxideResultPayload; fallback: SolidOxideSimulationListItem } | null> => {
            const identifier = sim.id ?? sim.pk ?? sim.simulation_number;
            if (!identifier) return null;
            try {
              const res = await axios.get<SolidOxideResultPayload>(
                `${apiBaseUrl}/SolidOxidesimulation/results/${identifier}/`,
                { headers }
              );
              return { data: res.data, fallback: sim };
            } catch (err) {
              console.warn("Failed to load Solid Oxide history result", err);
              return null;
            }
          })
        );
        const history = detailResponses
          .map((entry, idx) => {
            if (!entry) return null;
            const payload = entry.data ?? {};
            const emissionResults = entry.data?.emission_results ?? entry.data?.emissionResults ?? null;
            const fallbackItem = entry.fallback;
            const labelSource =
              payload.simulation_name ??
              `#${
                payload.simulation_number ??
                fallbackItem?.simulation_number ??
                payload.simulation_no ??
                fallbackItem?.simulation_no ??
                idx + 1
              }`;
            const label = labelSource;
            const total = coerceNumber(
              emissionResults?.total_emission_per_kg ??
                emissionResults?.total_emissions ??
                payload.total_emissions ??
                0
            );
            const annual = coerceNumber(
              emissionResults?.total_annual_emission ??
                emissionResults?.annual_emission ??
                payload.total_annual_emission ??
                0
            );
            const rawId =
              payload.id ??
              payload.pk ??
              payload.simulation_id ??
              fallbackItem?.id ??
              fallbackItem?.pk ??
              fallbackItem?.simulation_number;
            const id = normalizeIdentifier(rawId);
            const rawSimulationNumber =
              payload.simulation_number ??
              fallbackItem?.simulation_number ??
              payload.simulation_no ??
              fallbackItem?.simulation_no;
            const simulation_number =
              rawSimulationNumber !== undefined && rawSimulationNumber !== null
                ? Number(rawSimulationNumber)
                : undefined;
            return { label, total, annual, id, simulation_number };
          })
          .filter((item): item is EmissionHistoryPoint => item !== null);
        const chronological = history.slice().reverse();
        setEmissionHistory(chronological);
      } catch (err) {
        console.error("Failed to load Solid Oxide emission history", err);
        setHistoryError("Unable to load Solid Oxide emission history.");
      } finally {
        setHistoryLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const normalizedRouteId = routeSimulationId ? routeSimulationId.toString() : "";
  const normalizedCurrentLabel = reportData.simulationName?.toLowerCase().trim() || "";
  const currentSimulationNumber = reportData.simulationNumber ?? 0;

  const isCurrentHistoryPoint = useCallback(
    (point?: EmissionHistoryPoint) => {
      if (!point) return false;
      if (normalizedRouteId && point.id && normalizedRouteId === point.id) {
        return true;
      }
      if (currentSimulationNumber && point.simulation_number === currentSimulationNumber) {
        return true;
      }
      const pointLabel = point.label?.toLowerCase().trim();
      if (normalizedCurrentLabel && pointLabel === normalizedCurrentLabel) {
        return true;
      }
      if (currentSimulationNumber && pointLabel === `#${currentSimulationNumber}`.toLowerCase()) {
        return true;
      }
      return false;
    },
    [normalizedRouteId, normalizedCurrentLabel, currentSimulationNumber]
  );

  const annualDotRenderer = useMemo(
    () => createHistoryDotRenderer("#0ea5e9", "#fbbf24", isCurrentHistoryPoint),
    [isCurrentHistoryPoint]
  );
  const totalDotRenderer = useMemo(
    () => createHistoryDotRenderer("#16a34a", "#fbbf24", isCurrentHistoryPoint),
    [isCurrentHistoryPoint]
  );
  const annualActiveDotRenderer = useMemo(() => createActiveDotRenderer("#0ea5e9"), []);
  const totalActiveDotRenderer = useMemo(() => createActiveDotRenderer("#16a34a"), []);
  const annualTooltipRenderer = useMemo(() => createEmissionTooltipRenderer("Annual Emissions"), []);
  const totalTooltipRenderer = useMemo(() => createEmissionTooltipRenderer("Total Emissions"), []);

  const handleDownloadPDF = async () => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const safeName = reportData.simulationName.replaceAll(" ", "_");
    const filename = `Solid_Oxide_Report_${safeName}_${new Date().toISOString().split("T")[0]}.pdf`;
    await downloadReportAsPDF("solid-oxide-report-content", {
      filename,
      includeGraphs: false,
      hideToggles: true,
    });
  };

  return (
    <div className="min-h-screen bg-transparent mt-6">
      <div id="solid-oxide-report-content" className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="text-center mb-12">
          <div className="flex justify-between items-start mb-6">
            <div className="flex-1"></div>
            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full">
              <svg className="w-8 h-8 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
            </div>
            <div className="flex-1 flex justify-end" data-hide-in-pdf="true">
              <button
                onClick={handleDownloadPDF}
                className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300 flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Download PDF
              </button>
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-4">LCA Assessment Report</h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
            Executive Summary for <span className="font-semibold text-green-600 dark:text-green-400">{reportData.simulationName}</span>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {summaryHighlights.map(card => (
            <div
              key={card.label}
              className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-200 dark:border-gray-700 p-6 transition-all duration-300 hover:shadow-2xl"
            >
              <p className="text-sm uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">{card.label}</p>
              <p className="text-3xl font-semibold text-gray-900 dark:text-white mb-2">{card.value}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">{card.detail}</p>
            </div>
          ))}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-200 dark:border-gray-700 p-8 mb-10">
          <div className="flex items-center mb-6">
            <div className="w-1 h-8 bg-gradient-to-b from-green-500 to-green-600 rounded-full mr-4"></div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Executive Summary</h2>
          </div>
          <div className="bg-gradient-to-r from-green-50 to-indigo-50 dark:from-green-900/20 dark:to-indigo-900/20 rounded-2xl p-6 border border-green-100 dark:border-green-700">
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed text-lg">
              The Solid Oxide Electrolysis Cell (SOEC) pathway delivers <span className="font-semibold text-green-600 dark:text-green-400">{reportData.totalEmissionPerKg.toFixed(3)} kgCO₂eq</span> per kilogram
              of hydrogen. Electricity remains the dominant contributor, while embodied stack emissions and thermal management are minor but non-negligible. Annualized,
              the facility emits <span className="font-semibold text-green-600 dark:text-green-400">{reportData.totalAnnualEmissions.toLocaleString()} kgCO₂eq</span>, aligning closely with PEM and Alkaline benchmarks.
              Prioritizing renewable procurement and stack refurbishment planning would close the remaining performance gap.
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-200 dark:border-gray-700 p-8 mb-10">
          <div className="flex items-center mb-6">
            <div className="w-1 h-8 bg-gradient-to-b from-green-500 to-green-600 rounded-full mr-4"></div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">1. Simulation Details</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-green-700 dark:to-green-600">
                <tr>
                  <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">Parameter</th>
                  <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                <tr>
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Analysis Type</td>
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100">LCA Assessment</td>
                </tr>
                <tr>
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Hydrogen Methodology</td>
                  <td className="py-4 px-6">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                      {reportData.methodology}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Hydrogen Purity</td>
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100">{reportData.hydrogenPurity}%</td>
                </tr>
                <tr>
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Data Source</td>
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100">User-Provided / SOEC Baseline</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-200 dark:border-gray-700 p-8 mb-10">
          <div className="flex items-center mb-6">
            <div className="w-1 h-8 bg-gradient-to-b from-green-500 to-green-600 rounded-full mr-4"></div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">2. LCA Assessment Results</h2>
          </div>

          <div className="mb-8">
            <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-200 mb-4 flex items-center">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
              Input Data
            </h3>
            <div className="overflow-x-auto">
              <table className="min-w-full rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700">
                <thead className="bg-gradient-to-r from-green-50 to-green-100 dark:from-green-900 dark:to-green-800">
                  <tr>
                    <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">Input</th>
                    <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">Value</th>
                    <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">Unit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {inputRows.map(row => (
                    <tr key={row.label}>
                      <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">{row.label}</td>
                      <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-mono">{row.value}</td>
                      <td className="py-4 px-6 text-gray-900 dark:text-gray-100">{row.unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mb-8">
            <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-200 mb-4 flex items-center">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
              Grid & Energy Mix
            </h3>
            <div className="overflow-x-auto">
              <table className="min-w-full rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700">
                <thead className="bg-gradient-to-r from-green-50 to-green-100 dark:from-green-900 dark:to-green-800">
                  <tr>
                    <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">Energy Source</th>
                    <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">Percentage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {energyMixRows.map(row => (
                    <tr key={row.label}>
                      <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">{row.label}</td>
                      <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-mono">{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mb-8">
            <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-200 mb-4 flex items-center">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
              Source-wise Emissions
            </h3>
            <div className="overflow-x-auto mb-6">
              <table className="min-w-full rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700">
                <thead className="bg-gradient-to-r from-green-50 to-green-100 dark:from-green-900 dark:to-green-800">
                  <tr>
                    <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">Source</th>
                    <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">Emissions (kgCO₂eq)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {sourceRows.map(row => (
                    <tr key={row.label}>
                      <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">{row.label}</td>
                      <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-mono">{row.value}</td>
                    </tr>
                  ))}
                  <tr className="bg-gray-100 dark:bg-gray-700 font-bold">
                    <td className="py-4 px-6">Total Emission per kg H₂</td>
                    <td className="py-4 px-6">{reportData.totalEmissionPerKg.toFixed(3)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="flex justify-end mb-4">
              <label className="flex items-center gap-3">
                <div className="relative">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={showBarChart}
                    onChange={e => setShowBarChart(e.target.checked)}
                    aria-label="Toggle source emission chart"
                  />
                  <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 rounded-full peer-checked:bg-green-600 transition-colors" />
                  <div className="absolute left-0.5 top-0.5 w-5 h-5 bg-white rounded-full shadow transform peer-checked:translate-x-5 transition-transform" />
                </div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Show Source Chart</span>
              </label>
            </div>
            {showBarChart && (
              <BarChartCard
                title="Emissions by Source"
                unit="kgCO₂eq"
                data={[
                  { name: "Water", value: reportData.sourceEmissions.water },
                  { name: "Electricity", value: reportData.sourceEmissions.electricity },
                  { name: "Thermal", value: reportData.sourceEmissions.thermal },
                  { name: "Embodied SOEC", value: reportData.sourceEmissions.embodiedSOEC },
                  { name: "Embodied R", value: reportData.sourceEmissions.embodiedR },
                ]}
                showGrid
              />
            )}
          </div>

          <div>
            <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-200 mb-4 flex items-center">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
              Scope-wise Emissions
            </h3>
            <div className="overflow-x-auto mb-6">
              <table className="min-w-full rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700">
                <thead className="bg-gradient-to-r from-green-50 to-green-100 dark:from-green-900 dark:to-green-800">
                  <tr>
                    <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">Scope</th>
                    <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">Emissions (kgCO₂eq)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {scopeRows.map(row => (
                    <tr key={row.label}>
                      <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">{row.label}</td>
                      <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-mono">{row.value}</td>
                    </tr>
                  ))}
                  <tr className="bg-gray-100 dark:bg-gray-700 font-bold">
                    <td className="py-4 px-6">Total</td>
                    <td className="py-4 px-6">{reportData.totalEmissionPerKg.toFixed(3)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="flex justify-end mb-4">
              <label className="flex items-center gap-3">
                <div className="relative">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={showPieChart}
                    onChange={e => setShowPieChart(e.target.checked)}
                    aria-label="Toggle scope emission chart"
                  />
                  <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 rounded-full peer-checked:bg-green-600 transition-colors" />
                  <div className="absolute left-0.5 top-0.5 w-5 h-5 bg-white rounded-full shadow transform peer-checked:translate-x-5 transition-transform" />
                </div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Show Scope Chart</span>
              </label>
            </div>
            {showPieChart && (
              <PieChartCard
                title="Scope-wise Emissions"
                unit="kgCO₂eq"
                data={scopeRows.map(row => ({ name: row.label, value: row.value }))}
              />
            )}
          </div>
        </div>

        {/* Historical Emissions - Annual */}
        <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-200 dark:border-gray-700 p-8 mb-10">
          <div className="flex items-center mb-6">
            <div className="w-1 h-8 bg-gradient-to-b from-green-500 to-green-600 rounded-full mr-4"></div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">3a. Annual Emissions (Last 8)</h2>
          </div>
          <div className="flex justify-end mb-4">
            <label className="flex items-center gap-3">
              <div className="relative">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={showAnnualGraph}
                  onChange={(e) => setShowAnnualGraph(e.target.checked)}
                  aria-label="Toggle Annual Emissions Graph"
                />
                <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 rounded-full peer-checked:bg-sky-500 transition-colors" />
                <div className="absolute left-0.5 top-0.5 w-5 h-5 bg-white rounded-full shadow transform peer-checked:translate-x-5 transition-transform" />
              </div>
              <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Show Annual Emissions Graph</span>
            </label>
          </div>
          {showAnnualGraph && (
            <>
              {historyLoading && (
                <div className="text-gray-600 dark:text-gray-300">Loading emission history...</div>
              )}
              {historyError && !historyLoading && (
                <div className="text-red-600 dark:text-red-400 text-sm mb-4">{historyError}</div>
              )}
              {!historyLoading && !historyError && emissionHistory.length < 2 && (
                <div className="text-gray-600 dark:text-gray-300">Not enough historical data to display a trend.</div>
              )}
              {!historyLoading && !historyError && emissionHistory.length >= 2 && (
                <div id="solid-oxide-annual-chart" style={{ width: "100%", minHeight: 260, height: "40vw", maxHeight: 420 }}>
                  <div className="flex gap-6 mb-2 items-center">
                    <span className="flex items-center gap-2 text-sm">
                      <span className="inline-block w-5 h-2 rounded bg-sky-500"></span>
                      <span className="text-gray-700 dark:text-gray-200">Annual Emissions</span>
                    </span>
                    <span className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                      <span className="inline-block w-4 h-4 rounded-full bg-amber-500"></span>
                      <span>Current Simulation</span>
                    </span>
                  </div>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={emissionHistory.map((d) => ({ ...d, annual: Number(d.annual.toFixed(4)) }))}
                      margin={{ top: 20, right: 30, left: 10, bottom: 10 }}
                    >
                      <CartesianGrid stroke="#e5e7eb33" strokeDasharray="3 3" />
                      <XAxis dataKey="label" stroke="#6b7280" tick={{ fontSize: 12 }} angle={-20} textAnchor="end" height={60} />
                      <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} tickFormatter={(v: number) => v.toFixed(2)} />
                      <Tooltip
                        content={annualTooltipRenderer}
                      />
                      <Line
                        type="monotone"
                        dataKey="annual"
                        stroke="#0ea5e9"
                        strokeWidth={3}
                        dot={annualDotRenderer}
                        activeDot={annualActiveDotRenderer}
                        name="Annual Emissions"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </>
          )}
        </div>

        {/* Historical Emissions - Total */}
        <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-200 dark:border-gray-700 p-8 mb-10">
          <div className="flex items-center mb-6">
            <div className="w-1 h-8 bg-gradient-to-b from-green-500 to-green-600 rounded-full mr-4"></div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">3b. Total Emissions (Last 8)</h2>
          </div>
          <div className="flex justify-end mb-4">
            <label className="flex items-center gap-3">
              <div className="relative">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={showTotalGraph}
                  onChange={(e) => setShowTotalGraph(e.target.checked)}
                  aria-label="Toggle Total Emissions Graph"
                />
                <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 rounded-full peer-checked:bg-green-600 transition-colors" />
                <div className="absolute left-0.5 top-0.5 w-5 h-5 bg-white rounded-full shadow transform peer-checked:translate-x-5 transition-transform" />
              </div>
              <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Show Total Emissions Graph</span>
            </label>
          </div>
          {showTotalGraph && (
            <>
              {historyLoading && (
                <div className="text-gray-600 dark:text-gray-300">Loading emission history...</div>
              )}
              {historyError && !historyLoading && (
                <div className="text-red-600 dark:text-red-400 text-sm mb-4">{historyError}</div>
              )}
              {!historyLoading && !historyError && emissionHistory.length < 2 && (
                <div className="text-gray-600 dark:text-gray-300">Not enough historical data to display a trend.</div>
              )}
              {!historyLoading && !historyError && emissionHistory.length >= 2 && (
                <div id="solid-oxide-total-chart" style={{ width: "100%", minHeight: 260, height: "40vw", maxHeight: 420 }}>
                  <div className="flex gap-6 mb-2 items-center">
                    <span className="flex items-center gap-2 text-sm">
                      <span className="inline-block w-5 h-2 rounded bg-green-600"></span>
                      <span className="text-gray-700 dark:text-gray-200">Total Emissions</span>
                    </span>
                    <span className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                      <span className="inline-block w-4 h-4 rounded-full bg-amber-500"></span>
                      <span>Current Simulation</span>
                    </span>
                  </div>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={emissionHistory.map((d) => ({ ...d, total: Number(d.total.toFixed(4)) }))}
                      margin={{ top: 20, right: 30, left: 10, bottom: 10 }}
                    >
                      <CartesianGrid stroke="#e5e7eb33" strokeDasharray="3 3" />
                      <XAxis dataKey="label" stroke="#6b7280" tick={{ fontSize: 12 }} angle={-20} textAnchor="end" height={60} />
                      <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} tickFormatter={(v: number) => v.toFixed(2)} />
                      <Tooltip
                        content={totalTooltipRenderer}
                      />
                      <Line
                        type="monotone"
                        dataKey="total"
                        stroke="#16a34a"
                        strokeWidth={3}
                        dot={totalDotRenderer}
                        activeDot={totalActiveDotRenderer}
                        name="Total Emissions"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </>
          )}
        </div>

        <div className="p-6 bg-green-50 dark:bg-green-900/30 rounded-2xl border border-green-100 dark:border-green-800">
          <h3 className="text-2xl font-bold text-green-700 dark:text-green-300">Total Annual Emission (kgCO₂eq)</h3>
          <p className="text-3xl font-mono mt-2 text-gray-900 dark:text-white">{reportData.totalAnnualEmissions.toLocaleString()}</p>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">Includes production, utilities, and embodied stack replacements.</p>
        </div>
      </div>
    </div>
  );
};

export default SolidOxideReport;
