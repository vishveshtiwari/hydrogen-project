import React, { useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import { PieChartCard } from '../../components/PieChartCard';
import { BarChartCard } from './Analytics';
import { downloadReportAsPDF } from '../../utils/pdfUtils';

const PEMReport: React.FC = () => {
  // All hooks must be at the top, before any conditional returns
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showBarChart, setShowBarChart] = useState(true);
  const [showPieChart, setShowPieChart] = useState(true);
  const [showAnnualGraph, setShowAnnualGraph] = useState(true);
  const [showTotalGraph, setShowTotalGraph] = useState(true);
  const [emissionHistory, setEmissionHistory] = useState<{ label: string; total: number; annual: number }[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const location = useLocation();

  // Extract sim id from query string
  const params = new URLSearchParams(location.search);
  const simId = params.get('sim');

  useEffect(() => {
    const fetchData = async () => {
      if (!simId) return;
      setLoading(true);
      setError(null);
      try {
        const token = localStorage.getItem('access_token');
        const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;
        const response = await axios.get(`${apiBaseUrl}/pemsimulation/results/${simId}/`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setData(response.data);

        // Fetch last simulations list for history (limit to last 8)
        setHistoryLoading(true);
        setHistoryError(null);
        try {
          const listResp = await axios.get(`${apiBaseUrl}/pemsimulation/list/`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const rawList: any[] = Array.isArray(listResp.data) ? listResp.data : (listResp.data?.results || []);
          // Sort descending by simulation_number / id fallback
          const sorted = [...rawList].sort((a, b) => {
            const aNum = Number(a.simulation_number ?? a.simulation_no ?? a.id ?? 0);
            const bNum = Number(b.simulation_number ?? b.simulation_no ?? b.id ?? 0);
            return bNum - aNum;
          });
          const slice = sorted.slice(0, 8);
          // Fetch each simulation's results in parallel
          const fetchSimulationResult = async (sim: any) => {
            try {
              return await axios.get(`${apiBaseUrl}/pemsimulation/results/${sim.id || sim.pk || sim.simulation_number}/`, {
                headers: { Authorization: `Bearer ${token}` }
              });
            } catch (err) {
              return { error: err };
            }
          };
          const detailResponses = await Promise.all(
            slice.map(fetchSimulationResult)
          );
          const history = detailResponses
            .map((r: any, idx) => {
              if (r.error) return null;
              const d = r.data || {};
              const label = d.simulation_name || `#${d.simulation_number || slice[idx].simulation_number || slice[idx].id}`;
              // Fix: prefer d.emission_results?.total_emission_per_kg, then d.total_emissions
              const total = Number(
                d.emission_results?.total_emission_per_kg ??
                d.total_emissions ??
                0
              );
              // Fix: fetch annual emission from emission_results.total_annual_emission
              const annual = Number(
                d.emission_results?.total_annual_emission ??
                d.total_annual_emission ??
                d.emission_results?.annual_emission ??
                0
              );
              return { label, total, annual };
            })
            .filter(Boolean) as { label: string; total: number; annual: number }[];
          // Reverse to chronological (oldest to newest) for line chart
          const reversedHistory = [...history].reverse();
          setEmissionHistory(reversedHistory);
        } catch (error_: any) {
          console.warn('Failed to load emission history', error_);
          setHistoryError(error_.message || 'Failed to load emission history');
        } finally {
          setHistoryLoading(false);
        }
      } catch (err: any) {
        console.error('Failed to load PEM simulation report:', err);
        setError('Failed to load PEM simulation report.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [simId]);

  

  // Map simulation data to report format
  const reportData = data?.emission_results ? {
    simulationName: `Simulation ${data.simulation_number}`,
    methodology: 'PEM',
    hydrogenPurity: data.hydrogen_purity ?? 99.9,
    totalEmissions: data.emission_results.total_emission_per_kg ?? 0,
    lcoh: 0, // Not available in current data structure
    inputData: {
      electricityUsage: data.electricity_consumption ?? 0,
      waterUsage: 0, // Not directly available
      embodiedEmission: data.emission_results.embodied_re ?? 0
    },
    energyMix: {
      solar: data.energy_source_mix?.solar ?? 0,
      wind: data.energy_source_mix?.wind ?? 0,
      naturalGas: data.energy_source_mix?.natural_gas ?? 0,
      nuclear: data.energy_source_mix?.nuclear ?? 0
    },
    sourceEmissions: {
      hydrogenProduction: data.emission_results.fugitive_emission ?? 0,
      electricity: data.emission_results.electricity ?? 0,
      embodied: data.emission_results.embodied_re ?? 0,
      storage: 0 // Not available
    },
    scopeEmissions: {
      scope1: data.emission_results.scope1 ?? 0,
      scope2: data.emission_results.scope2 ?? 0,
      scope3: data.emission_results.scope3 ?? 0
    },
    costData: {},
    financialMetrics: {},
    simulationHistory: [] // Not implemented here
  } : null;

  // Early returns (after hooks are declared)
  if (!simId) return <div className="p-8">No simulation selected.</div>;
  if (loading) return <div className="p-8">Loading...</div>;
  if (error) return <div className="p-8 text-green-600">{error}</div>;

  // Map simulation data to report format (reportData already built above)

  // Calculate renewable percentage from energy mix
  // Removed unused variable 'renewablePercentage'

  if (!reportData) {
    return <div className="p-8 text-green-600">Invalid or missing report data.</div>;
  }

  const handleDownloadPDF = async () => {
    // Wait for any current rendering to complete
    await new Promise(resolve => setTimeout(resolve, 500));
    const filename = `PEM_Report_${reportData.simulationName.replaceAll(' ', '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
    await downloadReportAsPDF('pem-report-content', {
      filename,
      includeGraphs: true,
      graphElementIds: ['annual-emissions-graph', 'total-emissions-graph'],
      hideToggles: true, // Hide toggle controls in PDF for cleaner look
    });
  };

  return (
    <div className="min-h-screen bg-transparent mt-6">
      
  <div id="pem-report-content" className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Chart/Graph Visibility Controls - moved to each section */}
        {/* Header Section */}
        <div className="text-center mb-12">
          <div className="flex justify-between items-start mb-6">
            <div className="flex-1"></div>
            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full">
              <svg className="w-8 h-8 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <div className="flex-1 flex justify-end">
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

        {/* Executive Summary */}
        <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-200 dark:border-gray-700 p-8 mb-8 transition-all duration-300 hover:shadow-2xl">
          <div className="flex items-center mb-6">
            <div className="w-1 h-8 bg-gradient-to-b from-green-500 to-green-600 rounded-full mr-4"></div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Executive Summary</h2>
          </div>
          <div className="bg-gradient-to-r from-green-50 to-indigo-50 dark:from-green-900/20 dark:to-indigo-900/20 rounded-2xl p-6 border border-green-200 dark:border-green-800">
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed text-lg">
              This report provides a comprehensive analysis of the Life Cycle Assessment (LCA) and Cost Analysis for the <strong className="text-green-600 dark:text-green-400">{reportData.simulationName}</strong>.
              The simulation, based on a <strong className="text-green-600 dark:text-green-400">{reportData.methodology}</strong> methodology with <strong className="text-green-600 dark:text-green-400">{reportData.hydrogenPurity}%</strong> hydrogen purity,
              demonstrates a total emission of <strong className="text-green-600 dark:text-green-400">{reportData.totalEmissions} kgCO₂eq</strong>. The primary driver for emissions is the electricity usage,
              which relies heavily on non-renewable sources. The Levelized Cost of Hydrogen (LCOH) is calculated at <strong className="text-green-600 dark:text-green-400">${reportData.lcoh}/KgH₂</strong>.
              To improve both environmental and economic performance, it is recommended to transition to a higher percentage of renewable energy sources
              in the energy mix and optimize operational efficiency to greenuce O&M costs. This will directly impact the total emissions and project profitability.
            </p>
          </div>
        </div>
        {/* Simulation Details */}
        <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-200 dark:border-gray-700 p-8 mb-8 transition-all duration-300 hover:shadow-2xl">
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
                <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Analysis Type</td>
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100">LCA Analysis & Cost Analysis</td>
                </tr>
                <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Hydrogen Production Methodology</td>
                  <td className="py-4 px-6">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                      {reportData.methodology}
                    </span>
                  </td>
                </tr>
                <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Hydrogen Purity</td>
                  <td className="py-4 px-6">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                      {reportData.hydrogenPurity}%
                    </span>
                  </td>
                </tr>
                <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Data Source</td>
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100">User-Provided Data</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        {/* LCA Assessment Results */}
        <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-200 dark:border-gray-700 p-8 mb-8 transition-all duration-300 hover:shadow-2xl">
          <div className="flex items-center mb-6">
            <div className="w-1 h-8 bg-gradient-to-b from-green-500 to-green-600 rounded-full mr-4"></div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">2. LCA Assessment Results</h2>
          </div>
          
          {/* Input Data */}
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
                  <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Electricity Usage</td>
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-mono">{reportData.inputData.electricityUsage.toLocaleString()}</td>
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100">Kwh</td>
                  </tr>
                  <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Water Usage</td>
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-mono">{reportData.inputData.waterUsage}</td>
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100">Kg</td>
                  </tr>
                  <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Embodied Emission</td>
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-mono">{reportData.inputData.embodiedEmission}</td>
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100">kgCO₂eq</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          {/* Grid & Energy Mix */}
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
                  <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Solar</td>
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-mono">{reportData.energyMix.solar}%</td>
                  </tr>
                  <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Wind</td>
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-mono">{reportData.energyMix.wind}%</td>
                  </tr>
                  <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Natural Gas</td>
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-mono">{reportData.energyMix.naturalGas}%</td>
                  </tr>
                  <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Nuclear</td>
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-mono">{reportData.energyMix.nuclear}%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Emission Results */}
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
                  <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Hydrogen Production</td>
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-mono">{reportData.sourceEmissions.hydrogenProduction}</td>
                  </tr>
                  <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Electricity</td>
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-mono">{reportData.sourceEmissions.electricity}</td>
                  </tr>
                  <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Embodied</td>
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-mono">{reportData.sourceEmissions.embodied}</td>
                  </tr>
                  <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Storage</td>
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-mono">{reportData.sourceEmissions.storage}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            {/* Bar Chart for Emissions by Source */}
            <div className="flex justify-end mb-4">
              <label className="flex items-center gap-3">
                <div className="relative">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={showBarChart}
                    onChange={e => setShowBarChart(e.target.checked)}
                    aria-label="Toggle Emissions Bar Chart"
                  />
                  <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 rounded-full peer-checked:bg-green-600 peer-focus:ring-2 peer-focus:ring-green-300 transition-colors" />
                  <div className="absolute left-0.5 top-0.5 w-5 h-5 bg-white rounded-full shadow transform peer-checked:translate-x-5 transition-transform" />
                </div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Show Emissions Bar Chart</span>
              </label>
            </div>
            {showBarChart && (
              <BarChartCard
                title="Emissions by Source"
                unit="kgCO₂eq"
                data={[
                  { name: 'Hydrogen Production', value: reportData.sourceEmissions.hydrogenProduction ?? 0 },
                  { name: 'Electricity', value: reportData.sourceEmissions.electricity ?? 0 },
                  { name: 'Embodied', value: reportData.sourceEmissions.embodied ?? 0 },
                  { name: 'Storage', value: reportData.sourceEmissions.storage ?? 0 },
                ]}
                showGrid={true}
              />
            )}
          </div>

          {/* Scope-wise Emissions */}
          <div>
            <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-200 mb-4 flex items-center">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
              Scope-wise Emissions
            </h3>
            <div className="overflow-x-auto">
              <table className="min-w-full rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700">
                <thead className="bg-gradient-to-r from-green-50 to-green-100 dark:from-green-900 dark:to-green-800">
                  <tr>
                    <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">Scope</th>
                    <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">Emissions (kgCO₂eq)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Scope 1</td>
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-mono">{reportData.scopeEmissions.scope1}</td>
                  </tr>
                  <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Scope 2</td>
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-mono">{reportData.scopeEmissions.scope2}</td>
                  </tr>
                  <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Scope 3</td>
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-mono">{reportData.scopeEmissions.scope3}</td>
                  </tr>
                  <tr className="bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600 font-bold">
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100">Total</td>
                    <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-mono text-lg">{reportData.totalEmissions}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          {/* Pie Chart for Scope-wise Emissions */}
          <div className="flex justify-end mb-4 mt-6">
            <label className="flex items-center gap-3">
              <div className="relative">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={showPieChart}
                  onChange={e => setShowPieChart(e.target.checked)}
                  aria-label="Toggle Scope-wise Pie Chart"
                />
                <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 rounded-full peer-checked:bg-green-600 peer-focus:ring-2 peer-focus:ring-green-300 transition-colors" />
                <div className="absolute left-0.5 top-0.5 w-5 h-5 bg-white rounded-full shadow transform peer-checked:translate-x-5 transition-transform" />
              </div>
              <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Show Scope-wise Pie Chart</span>
            </label>
          </div>
          {showPieChart && (
            <PieChartCard
              title="Scope-wise Emissions Distribution"
              unit="kgCO₂eq"
              data={[
                { name: 'Scope 1', value: reportData.scopeEmissions.scope1 ?? 0 },
                { name: 'Scope 2', value: reportData.scopeEmissions.scope2 ?? 0 },
                { name: 'Scope 3', value: reportData.scopeEmissions.scope3 ?? 0 },
              ]}
            />
          )}
        </div>
      </div>

      {/* Historical Emissions Section - Annual Emissions Graph */}
      <div id="annual-emissions-graph" className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-200 dark:border-gray-700 p-8 mb-8 transition-all duration-300 hover:shadow-2xl">
        <div className="flex items-center mb-6">
          <div className="w-1 h-8 bg-gradient-to-b from-green-500 to-green-600 rounded-full mr-4"></div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Annual Emissions (Last 8)</h2>
        </div>
        <div className="flex justify-end mb-4">
          <label className="flex items-center gap-3">
            <div className="relative">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={showAnnualGraph}
                onChange={e => setShowAnnualGraph(e.target.checked)}
                aria-label="Toggle Annual Emissions Graph"
              />
              <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 rounded-full peer-checked:bg-sky-500 peer-focus:ring-2 peer-focus:ring-sky-300 transition-colors" />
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
              <div style={{ width: '100%', minHeight: 260, height: '40vw', maxHeight: 420 }}>
                {/* Legend */}
                <div className="flex gap-6 mb-2 items-center">
                  <span className="flex items-center gap-2 text-sm">
                    <span className="inline-block w-5 h-2 rounded bg-sky-500"></span>
                    <span className="text-gray-700 dark:text-gray-200">Annual Emissions</span>
                  </span>
                </div>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={emissionHistory.map(d => ({ ...d, annual: Number(d.annual.toFixed(4)) }))}
                    margin={{ top: 20, right: 30, left: 10, bottom: 10 }}
                  >
                    <CartesianGrid stroke="#e5e7eb33" strokeDasharray="3 3" />
                    <XAxis dataKey="label" stroke="#6b7280" tick={{ fontSize: 12 }} angle={-20} textAnchor="end" height={60} />
                    <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} tickFormatter={(v: number) => v.toFixed(2)} />
                    <Tooltip
                      wrapperStyle={{ zIndex: 30 }}
                      contentStyle={{
                        backgroundColor: 'var(--tw-bg-opacity, #f3f4f6)',
                        border: '1px solid #d1d5db',
                        borderRadius: '8px',
                        padding: '8px 10px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.12)'
                      }}
                      formatter={(value: number) => [value.toFixed(4) + ' kgCO₂e', 'Annual Emissions']}
                    />
                    <Line type="monotone" dataKey="annual" stroke="#0ea5e9" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 7 }} name="Annual Emissions" />
                  </LineChart>
                </ResponsiveContainer>
                <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">Trend line shows annual emissions across the most recent simulations.</p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Historical Emissions Section - Total Emissions Graph */}
      <div id="total-emissions-graph" className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-200 dark:border-gray-700 p-8 mb-8 transition-all duration-300 hover:shadow-2xl">
        <div className="flex items-center mb-6">
          <div className="w-1 h-8 bg-gradient-to-b from-green-500 to-green-600 rounded-full mr-4"></div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Total Emissions (Last 8)</h2>
        </div>
        <div className="flex justify-end mb-4">
          <label className="flex items-center gap-3">
            <div className="relative">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={showTotalGraph}
                onChange={e => setShowTotalGraph(e.target.checked)}
                aria-label="Toggle Total Emissions Graph"
              />
              <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 rounded-full peer-checked:bg-green-600 peer-focus:ring-2 peer-focus:ring-green-300 transition-colors" />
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
              <div style={{ width: '100%', minHeight: 260, height: '40vw', maxHeight: 420 }}>
                {/* Legend */}
                <div className="flex gap-6 mb-2 items-center">
                  <span className="flex items-center gap-2 text-sm">
                    <span className="inline-block w-5 h-2 rounded bg-green-600"></span>
                    <span className="text-gray-700 dark:text-gray-200">Total Emissions</span>
                  </span>
                </div>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={emissionHistory.map(d => ({ ...d, total: Number(d.total.toFixed(4)) }))}
                    margin={{ top: 20, right: 30, left: 10, bottom: 10 }}
                  >
                    <CartesianGrid stroke="#e5e7eb33" strokeDasharray="3 3" />
                    <XAxis dataKey="label" stroke="#6b7280" tick={{ fontSize: 12 }} angle={-20} textAnchor="end" height={60} />
                    <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} tickFormatter={(v: number) => v.toFixed(2)} />
                    <Tooltip
                      wrapperStyle={{ zIndex: 30 }}
                      contentStyle={{
                        backgroundColor: 'var(--tw-bg-opacity, #f3f4f6)',
                        border: '1px solid #d1d5db',
                        borderRadius: '8px',
                        padding: '8px 10px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.12)'
                      }}
                      formatter={(value: number) => [value.toFixed(4) + ' kgCO₂e', 'Total Emissions']}
                    />
                    <Line type="monotone" dataKey="total" stroke="#16a34a" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 7 }} name="Total Emissions" />
                  </LineChart>
                </ResponsiveContainer>
                <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">Trend line shows total emissions across the most recent simulations.</p>
              </div>
            )}
          </>
        )}
      </div>

    </div>
  );
};

export default PEMReport;
