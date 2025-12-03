import { useEffect, useState } from "react";
import axios from "axios";
import { useLocation } from "react-router-dom";
import { downloadReportAsPDF } from "../../utils/pdfUtils";

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;

const CostAnalysisReport = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reportData, setReportData] = useState<any>(null);
  const location = useLocation();

  // Extract sim id from query string
  const params = new URLSearchParams(location.search);
  const simId = params.get('sim');

  useEffect(() => {
    console.log('CostAnalysisReport: simId', simId);
    if (!simId) return;
    setLoading(true);
    setError(null);
    setReportData(null);
    const fetchReport = async () => {
      try {
        const token = localStorage.getItem("access_token");
        const response = await axios.get(`${apiBaseUrl}/costanalysis/simulation/${simId}/`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        console.log('CostAnalysisReport: API response', response.data);
        setReportData(response.data);
      } catch (err: any) {
        // Log the error for diagnostics and provide a useful message to the UI
        console.error("Failed to load Cost Analysis simulation report.", err);
        const message =
          err?.response?.data?.detail ||
          err?.message ||
          "Failed to load Cost Analysis simulation report.";
        setError(message);
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [simId]);

  if (!simId) {
    return (
      <div className="p-8 text-green-600">No simulation selected.</div>
    );
  }

  if (loading) return <div className="p-8">Loading...</div>;
  if (error) return <div className="p-8 text-green-600">{error}</div>;
  if (!reportData) return <div className="p-8 text-green-600">Invalid or missing report data.</div>;

  // Map reportData to display format
  const sim = reportData;
  const results = sim.result || {};

  const handleDownloadPDF = async () => {
    await new Promise(resolve => setTimeout(resolve, 500));
    const filename = `Cost_Analysis_Report_Simulation_${sim.simulation_number}_${new Date().toISOString().split('T')[0]}.pdf`;
    await downloadReportAsPDF('cost-analysis-report-content', {
      filename,
      includeGraphs: true,
    });
  };

  return (
    <div className="min-h-screen bg-transparent mt-6">
      <div id="cost-analysis-report-content" className="container mx-auto px-4 py-8 max-w-7xl">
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
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-4">Cost Analysis Report</h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
            Executive Summary for <span className="font-semibold text-green-600 dark:text-green-400">Simulation {sim.simulation_number}</span>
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
              This report provides a comprehensive analysis for <strong className="text-green-600 dark:text-green-400">Simulation {sim.simulation_number}</strong>.
              The Levelized Cost of Hydrogen (LCOH) is <strong className="text-green-600 dark:text-green-400">{results.lcoh ?? 'N/A'} {results.currency ?? 'USD'}/kg</strong>.
              Total CAPEX is <strong className="text-green-600 dark:text-green-400">{results.total_capex ?? 'N/A'} {results.currency ?? 'USD'}</strong> and annualized CAPEX is <strong className="text-green-600 dark:text-green-400">{results.annualized_capex ?? 'N/A'} {results.currency ?? 'USD'}</strong>.
              Annual hydrogen production is <strong className="text-green-600 dark:text-green-400">{results.annual_hydrogen ?? 'N/A'} kg</strong> at an applied capacity of <strong className="text-green-600 dark:text-green-400">{results.applied_capacity ?? 'N/A'}%</strong>.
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
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Simulation Name</td>
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100">{sim.name || `Simulation ${sim.simulation_number}`}</td>
                </tr>
                <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Analysis Type</td>
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100">Cost Analysis</td>
                </tr>
                <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Annual Hydrogen Production</td>
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100">{results.annual_hydrogen ?? 'N/A'} kg</td>
                </tr>
                <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Applied Capacity</td>
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100">{results.applied_capacity ?? 'N/A'}%</td>
                </tr>
                <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200">
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100 font-medium">Currency</td>
                  <td className="py-4 px-6 text-gray-900 dark:text-gray-100">{results.currency ?? 'USD'}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        {/* Cost Analysis Results Table */}
        <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-200 dark:border-gray-700 p-8 mb-8 transition-all duration-300 hover:shadow-2xl">
          <div className="flex items-center mb-6">
            <div className="w-1 h-8 bg-gradient-to-b from-green-500 to-green-600 rounded-full mr-4"></div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">2. Cost Analysis Results</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-green-700 dark:to-green-600">
                <tr>
                  <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">Parameter</th>
                  <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">Value</th>
                  <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">Unit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                <tr><td className="py-4 px-6">Total CAPEX</td><td className="py-4 px-6">{results.total_capex ?? 'N/A'}</td><td className="py-4 px-6">{results.currency ?? 'USD'}</td></tr>
                <tr><td className="py-4 px-6">Annualized CAPEX</td><td className="py-4 px-6">{results.annualized_capex ?? 'N/A'}</td><td className="py-4 px-6">{results.currency ?? 'USD'}</td></tr>
                <tr><td className="py-4 px-6">Fixed OPEX</td><td className="py-4 px-6">{results.fixed_opex ?? 'N/A'}</td><td className="py-4 px-6">{results.currency ?? 'USD'}</td></tr>
                <tr><td className="py-4 px-6">Variable Cost</td><td className="py-4 px-6">{results.variable_cost ?? 'N/A'}</td><td className="py-4 px-6">{results.currency ?? 'USD'}</td></tr>
                <tr><td className="py-4 px-6">Levelized Cost of Hydrogen (LCOH)</td><td className="py-4 px-6">{results.lcoh ?? 'N/A'}</td><td className="py-4 px-6">{results.currency ?? 'USD'}/kg</td></tr>
                <tr><td className="py-4 px-6">Annual Hydrogen Production</td><td className="py-4 px-6">{results.annual_hydrogen ?? 'N/A'}</td><td className="py-4 px-6">kg</td></tr>
                <tr><td className="py-4 px-6">Applied Capacity</td><td className="py-4 px-6">{results.applied_capacity ?? 'N/A'}</td><td className="py-4 px-6">%</td></tr>
                <tr><td className="py-4 px-6">Capital Recovery Factor</td><td className="py-4 px-6">{results.capital_recovery_factor ?? 'N/A'}</td><td className="py-4 px-6">-</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CostAnalysisReport;
