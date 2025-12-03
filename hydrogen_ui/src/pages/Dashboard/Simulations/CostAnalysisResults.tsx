import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;

const CostAnalysisResults = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { simulationId } = useParams<{ simulationId: string }>();
  const { simulationNumber: _ } = location.state || {};
  const [activeTab, setActiveTab] = useState("summary");
  const [results, setResults] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchResults = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("access_token");
        if (!token) throw new Error("No access token found");
        
        const response = await axios.get(
          `${apiBaseUrl}/costanalysis/results/${simulationId}/`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        
        console.log("CostAnalysis Results fetched:", response.data);
        setResults(response.data);
      } catch (err) {
        console.error("Error fetching CostAnalysis results:", err);
        setError(err instanceof Error ? err.message : "Failed to fetch results");
      } finally {
        setLoading(false);
      }
    };

    if (simulationId) {
      fetchResults();
    }
  }, [simulationId]);

  // Format numbers to 4 decimal places
  const formatNumber = (num: number) => {
    return typeof num === "number" ? num.toFixed(4) : "N/A";
  };

  // Format currency
  const formatCurrency = (num: number, currency: string = "USD") => {
    if (typeof num !== "number") return "N/A";
    
    // Map currency codes to proper format
    const currencyMap: { [key: string]: string } = {
      'INR': 'INR',
      'USD': 'USD',
      'EUR': 'EUR',
      'GBP': 'GBP'
    };
    
    const mappedCurrency = currencyMap[currency] || 'USD';
    
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: mappedCurrency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  };

  // Get simulation type display name
  const getSimulationTypeName = (type: string) => {
    const typeMap: { [key: string]: string } = {
      'pem': 'PEM Electrolysis',
      'alkaline': 'Alkaline Electrolysis',
      'solid_oxide': 'Solid Oxide Electrolysis',
      'biomass': 'Biomass Gasification'
    };
    return typeMap[type] || type || 'Cost Analysis';
  };

  const handleDownload = () => {
    if (!results) return;

    // Flatten the results into rows
    const rows: { category: string; parameter: string; value: number | string; unit: string }[] = [];

    // Cost Results
    const costLabels: Record<string, string> = {
      total_capex: "Total CAPEX",
      annualized_capex: "Annualized CAPEX",
      fixed_opex: "Fixed OPEX",
      variable_cost: "Variable Cost",
      lcoh: "Levelized Cost of Hydrogen (LCOH)",
      applied_capacity: "Applied Capacity",
      annual_hydrogen: "Annual Hydrogen Production",
    };

    for (const [key, label] of Object.entries(costLabels)) {
      let unit = currency;
      if (key.includes("lcoh")) unit = `${currency}/kg`;
      else if (key.includes("capacity")) unit = "%";
      else if (key.includes("hydrogen")) unit = "kg";
      
      rows.push({
        category: "Cost Analysis Results",
        parameter: label,
        value: results.results[key],
        unit,
      });
    }

    // Convert rows to CSV
    const csvContent =
      "Category,Parameter,Value,Unit\n" +
      rows
        .map(
          (row) =>
            `${row.category},"${row.parameter}",${row.value ?? "-"},${row.unit}`
        )
        .join("\n");

    // Download as CSV
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `cost_analysis_${simulationId}_results.csv`;
    link.click();
  };

  if (loading) {
    return (
      <div className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md text-gray-900 dark:text-gray-100">
        <div className="flex justify-center items-center h-64">
          <div className="text-lg">Loading results...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md text-gray-900 dark:text-gray-100">
        <div className="flex justify-center items-center h-64">
          <div className="text-lg text-red-600">Error: {error}</div>
        </div>
      </div>
    );
  }

  if (!results) {
    return (
      <div className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md text-gray-900 dark:text-gray-100">
        <div className="flex justify-center items-center h-64">
          <div className="text-lg">No results found</div>
        </div>
      </div>
    );
  }

  // Extract currency from results
  const currency = results?.results?.currency || 'USD';

  return (
    <div className="p-6 bg-white bg-white/70 dark:bg-black/40 backdrop-blur-xl rounded-xl shadow-md text-gray-900 dark:text-gray-100 ml-4 mr-4 mt-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">Cost Analysis Results</h2>
        <button
          onClick={() => navigate("/dashboard/simulations/new")}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition"
        >
          Back to Simulations
        </button>
      </div>

      {/* Simulation Info */}
      <div className="mb-6 p-4 bg-gray-100 dark:bg-gray-700 rounded-lg">
        <p className="font-medium">Simulation #{results.simulation_number || "N/A"}</p>
        <p>Type: {getSimulationTypeName(results.simulation_type)}</p>
        <p>Name: {results.name || "N/A"}</p>
        <p>Date: {new Date().toLocaleDateString()}</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700 mb-6">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab("summary")}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === "summary"
                ? "border-blue-500 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
            }`}
          >
            Summary
          </button>
          <button
            onClick={() => setActiveTab("details")}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === "details"
                ? "border-blue-500 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
            }`}
          >
            Detailed Results
          </button>
        </nav>
      </div>

      {/* Summary Tab */}
      {activeTab === "summary" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 bg-green-50 dark:bg-green-900 rounded-lg">
              <h3 className="font-semibold mb-2">Levelized Cost of Hydrogen (LCOH)</h3>
              <p className="text-3xl font-bold text-green-600 dark:text-green-400">
                {formatCurrency(results.results?.lcoh || 0, currency)}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                per kg H₂
              </p>
            </div>

            <div className="p-4 bg-blue-50 dark:bg-blue-900 rounded-lg">
              <h3 className="font-semibold mb-2">Total CAPEX</h3>
              <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                {formatCurrency(results.results?.total_capex || 0, currency)}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                {currency}
              </p>
            </div>
          </div>

          <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <h3 className="font-semibold mb-4">Cost Breakdown</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Total CAPEX:</span>
                <span>{formatCurrency(results.results?.total_capex || 0, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span>Annualized CAPEX:</span>
                <span>{formatCurrency(results.results?.annualized_capex || 0, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span>Fixed OPEX:</span>
                <span>{formatCurrency(results.results?.fixed_opex || 0, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span>Variable Cost:</span>
                <span>{formatCurrency(results.results?.variable_cost || 0, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span>Annual Hydrogen Production:</span>
                <span>{formatNumber(results.results?.annual_hydrogen || 0)} kg</span>
              </div>
              <div className="flex justify-between">
                <span>Applied Capacity:</span>
                <span>{formatNumber(results.results?.applied_capacity || 0)}%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Details Tab */}
      {activeTab === "details" && (
        <div className="space-y-6">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead>
                <tr>
                  <th className="px-6 py-3 bg-gray-50 dark:bg-gray-800 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Parameter
                  </th>
                  <th className="px-6 py-3 bg-gray-50 dark:bg-gray-800 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Value
                  </th>
                  <th className="px-6 py-3 bg-gray-50 dark:bg-gray-800 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Unit
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-800">
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Total CAPEX
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatCurrency(results.results?.total_capex || 0, currency)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {currency}
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Annualized CAPEX
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatCurrency(results.results?.annualized_capex || 0, currency)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {currency}
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Fixed OPEX
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatCurrency(results.results?.fixed_opex || 0, currency)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {currency}
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Variable Cost
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatCurrency(results.results?.variable_cost || 0, currency)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {currency}
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Levelized Cost of Hydrogen (LCOH)
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatCurrency(results.results?.lcoh || 0, currency)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {currency}/kg
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Annual Hydrogen Production
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.results?.annual_hydrogen || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    kg
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Applied Capacity
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.results?.applied_capacity || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    %
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Capital Recovery Factor
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.results?.capital_recovery_factor || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    -
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Download Button */}
      <div className="mt-6 flex justify-end">
        <button
          onClick={handleDownload}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
        >
          Download Results
        </button>
      </div>
    </div>
  );
};

export default CostAnalysisResults;
