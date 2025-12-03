import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import { downloadReportAsPDF } from '../../utils/pdfUtils';

const GHCISolidOxideReport: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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
        const response = await axios.get(`${apiBaseUrl}/ghcisimulations/simulation/${simId}/results/`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setData(response.data);
      } catch (err: any) {
        console.error('Failed to load GHCI Solid Oxide simulation report:', err);
        setError('Failed to load GHCI Solid Oxide simulation report.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [simId]);

  const formatNumber = (num: number | string) => {
    if (typeof num === "string") {
      num = Number.parseFloat(num);
    }
    if (typeof num === "number" && !Number.isNaN(num)) {
      // For very small numbers, show more decimal places to avoid showing 0.0000
      if (Math.abs(num) < 0.0001 && num !== 0) {
        return num.toFixed(8);
      }
      return num.toFixed(4);
    }
    return "N/A";
  };
  if (!simId) return <div className="p-8">No simulation selected.</div>;
  if (loading) return <div className="p-8">Loading...</div>;
  if (error) return <div className="p-8 text-red-600">{error}</div>;

  // Map simulation data to report format
  const reportData = data ? {
    simulationName: `Simulation ${data.simulation_number || 'N/A'}`,
    methodology: 'GHCI Solid Oxide Electrolysis',
    hydrogenPurity: 99.9, // Default for GHCI
    totalEmissions: data.total_emission ?? 0,
    eligibility: (data.total_emission || 0) <= 2 ? 'Eligible' : 'Not Eligible',
    inputData: {
      electricityUsage: data.electricity_input?.grid_electricity ?? 0,
      waterUsage: data.water_consumption?.total_water_consumption ?? 0,
      embodiedEmission: data.material_emission ?? 0,
      thermalEnergy: data.thermal_energy ?? 0
    },
    energyMix: {
      solar: data.energy_grid_mix?.solar ?? 0,
      wind: data.energy_grid_mix?.wind ?? 0,
      naturalGas: data.energy_grid_mix?.natural_gas ?? 0,
      nuclear: data.energy_grid_mix?.nuclear ?? 0
    },
    sourceEmissions: {
      gridEmission: data.grid_emission ?? 0,
      electricityEmission: data.electricity_emission ?? 0,
      steamEmission: data.steam_emission ?? 0,
      materialEmission: data.material_emission ?? 0,
      feedStockEmission: data.feed_stock_emission ?? 0,
      coProductEmission: data.coproduct_emission ?? 0
    },
    scopeEmissions: {
      scope1: 0, // Not available in GHCI data
      scope2: data.electricity_emission ?? 0,
      scope3: data.material_emission ?? 0
    },
    costData: {},
    financialMetrics: {},
    simulationHistory: []
  } : null;

  if (!reportData) {
    return <div className="p-8 text-red-600">Invalid or missing report data.</div>;
  }

  const handleDownloadPDF = async () => {
    await new Promise(resolve => setTimeout(resolve, 500));
    const filename = `GHCI_SolidOxide_Report_${reportData.simulationName.replaceAll(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
    await downloadReportAsPDF('ghci-solidoxide-report-content', {
      filename,
      includeGraphs: true,
    });
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-800 dark:text-gray-100 mb-2">GHCI Assessment Report</h1>
          <p className="text-lg text-gray-600 dark:text-gray-400">Executive Summary for Simulation: <strong className="text-gray-900 dark:text-gray-100">{reportData.simulationName}</strong></p>
        </div>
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
      <div id="ghci-solidoxide-report-content">
      
      {/* Executive Summary */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8 mb-8 transition-colors duration-300">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">Executive Summary</h2>
        <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
          This report provides a comprehensive analysis of the Green Hydrogen Certificate of India (GHCI) assessment for the {reportData.simulationName}.
          The simulation, based on a <strong>{reportData.methodology}</strong> methodology with <strong>{reportData.hydrogenPurity}%</strong> hydrogen purity,
          demonstrates a total emission of <strong>{formatNumber(reportData.totalEmissions)} kg CO₂e/kg H₂</strong>. 
          The GHCI eligibility status is <strong className={reportData.eligibility === 'Eligible' ? 'text-green-600' : 'text-red-600'}>{reportData.eligibility}</strong> based on the threshold of ≤2 kg CO₂e/kg H₂. The primary driver for emissions is the grid electricity usage and thermal energy consumption,
          which relies heavily on the energy mix composition. To improve environmental performance and achieve GHCI eligibility,
          it is recommended to transition to a higher percentage of renewable energy sources in the energy mix and optimize 
          operational efficiency to reduce total emissions below the 2 kg CO₂e/kg H₂ threshold.
        </p>
      </div>

      {/* GHCI Eligibility Status */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8 mb-8 transition-colors duration-300">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">GHCI Eligibility Status</h2>
        <div className={`p-6 rounded-lg ${reportData.eligibility === 'Eligible' ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800' : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'}`}>
          <div className="flex items-center">
            <div className={`w-6 h-6 rounded-full mr-4 ${reportData.eligibility === 'Eligible' ? 'bg-green-500' : 'bg-red-500'}`}></div>
            <div>
              <h3 className={`text-2xl font-bold ${reportData.eligibility === 'Eligible' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                {reportData.eligibility}
              </h3>
              <p className="text-lg text-gray-600 dark:text-gray-400 mt-2">
                Total Emission: {formatNumber(reportData.totalEmissions)} kg CO₂e/kg H₂ 
                {reportData.eligibility === 'Eligible' ? ' (Within threshold)' : ' (Exceeds threshold of ≤2 kg CO₂e/kg H₂)'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Simulation Details */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8 mb-8 transition-colors duration-300">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">1. Simulation Details</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full rounded-lg overflow-hidden">
            <thead className="bg-gray-100 dark:bg-gray-700">
              <tr>
                <th className="py-3 px-4 text-left text-gray-700 dark:text-gray-200">Parameter</th>
                <th className="py-3 px-4 text-left text-gray-700 dark:text-gray-200">Value</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              <tr>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">Analysis Type</td>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">GHCI Assessment</td>
              </tr>
              <tr>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">Hydrogen Production Methodology</td>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">{reportData.methodology}</td>
              </tr>
              <tr>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">Hydrogen Purity</td>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">{reportData.hydrogenPurity}%</td>
              </tr>
              <tr>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">GHCI Eligibility</td>
                <td className={`py-4 px-4 font-semibold ${reportData.eligibility === 'Eligible' ? 'text-green-600' : 'text-red-600'}`}>
                  {reportData.eligibility}
                </td>
              </tr>
              <tr>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">Data Source</td>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">User-Provided Data</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* GHCI Assessment Results */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8 mb-8 transition-colors duration-300">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">2. GHCI Assessment Results</h2>

        {/* Emission Results */}
        <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-300 mb-2">Emission Results</h3>
        <div className="overflow-x-auto mb-6">
          <table className="min-w-full rounded-lg overflow-hidden">
            <thead className="bg-gray-100 dark:bg-gray-700">
              <tr>
                <th className="py-3 px-4 text-left text-gray-700 dark:text-gray-200">Source-wise Emissions</th>
                <th className="py-3 px-4 text-left text-gray-700 dark:text-gray-200">Emissions (kg CO₂e/kg H₂)</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              <tr>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">Grid Emission</td>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">{formatNumber(reportData.sourceEmissions.gridEmission)}</td>
              </tr>
              <tr>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">Electricity Emission</td>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">{formatNumber(reportData.sourceEmissions.electricityEmission)}</td>
              </tr>
              <tr>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">Steam Emission</td>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">{formatNumber(reportData.sourceEmissions.steamEmission)}</td>
              </tr>
              <tr>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">Material Emission</td>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">{formatNumber(reportData.sourceEmissions.materialEmission)}</td>
              </tr>
              <tr>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">Feed Stock Emission</td>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">{formatNumber(reportData.sourceEmissions.feedStockEmission)}</td>
              </tr>
              <tr>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">Co-Product Emission</td>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">{formatNumber(reportData.sourceEmissions.coProductEmission)}</td>
              </tr>
              <tr className="font-bold bg-gray-50 dark:bg-gray-700">
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">Total Emission</td>
                <td className="py-4 px-4 text-gray-900 dark:text-gray-100">{formatNumber(reportData.totalEmissions)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      </div>
    </div>
  );
};

export default GHCISolidOxideReport;
