import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;

const AlkalineResults = () => {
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
          `${apiBaseUrl}/alkalinesimulation/results/${simulationId}/`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        
        console.log("Alkaline Results fetched:", response.data);
        setResults(response.data);
      } catch (err) {
        console.error("Error fetching Alkaline results:", err);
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

  const handleDownload = () => {
    if (!results) return;

    // Flatten the results into rows
    const rows: { category: string; parameter: string; value: number | string; unit: string }[] = [];

    // Emission Results
const emissionSourceLabels: Record<string, string> = {
  electricity: "Electricity",
  fugitive_emission: "Fugitive Emission",
  water_source: "Water Source",
  embodied_alkaline: "Embodied Alkaline",
  embodied_re: "Embodied Renewable Energy",
  total_emission_per_kg: "Total Emission per Kg H₂",
};

const emissionScopeLabels: Record<string, string> = {
  scope1: "Scope 1 Emissions",
  scope2: "Scope 2 Emissions",
  scope3: "Scope 3 Emissions",
  total_annual_emission: "Total Annual Emission",
};

  for (const [key, label] of Object.entries(emissionSourceLabels)) {
    rows.push({
      category: "Emission Results",
      parameter: label,
      value: results.emission_results[key],
      unit: "kg CO₂e/kg H₂",
    });
  }

  for (const [key, label] of Object.entries(emissionScopeLabels)) {
    rows.push({
      category: "Emission Results",
      parameter: label,
      value: results.emission_results[key],
      unit: key.includes("scope") ? "kg CO₂e" : "kg CO₂e/kg H₂",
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
  link.download = `simulation_${simulationId}_results.csv`;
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

  return (
    <div className="p-6 bg-white bg-white/70 dark:bg-black/40 backdrop-blur-xl rounded-xl shadow-md text-gray-900 dark:text-gray-100 ml-4 mr-4 mt-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">Alkaline Electrolysis Results</h2>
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
        <p>Type: Alkaline Electrolysis</p>
        <p>Name: {results.simulation_name || "N/A"}</p>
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
              <h3 className="font-semibold mb-2">Total Emission per kg H₂</h3>
              <p className="text-3xl font-bold text-green-600 dark:text-green-400">
                {formatNumber(results.emission_results?.total_emission_per_kg || 0)}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                kg CO₂eq/kg H₂
              </p>
            </div>

            <div className="p-4 bg-blue-50 dark:bg-blue-900 rounded-lg">
              <h3 className="font-semibold mb-2">Total Annual Emission</h3>
              <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                {formatNumber(results.emission_results?.total_annual_emission || 0)}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                kg CO₂eq
              </p>
            </div>
          </div>

          <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <h3 className="font-semibold mb-4">Emission Breakdown</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Electricity:</span>
                <span>{formatNumber(results.emission_results?.electricity || 0)} kg CO₂eq/kg H₂</span>
              </div>
              <div className="flex justify-between">
                <span>Fugitive Emission:</span>
                <span>{formatNumber(results.emission_results?.fugitive_emission || 0)} kg CO₂eq/kg H₂</span>
              </div>
              <div className="flex justify-between">
                <span>Water Source:</span>
                <span>{formatNumber(results.emission_results?.water_source || 0)} kg CO₂eq/kg H₂</span>
              </div>
              <div className="flex justify-between">
                <span>Embodied Alkaline:</span>
                <span>{formatNumber(results.emission_results?.embodied_alkaline || 0)} kg CO₂eq/kg H₂</span>
              </div>
              <div className="flex justify-between">
                <span>Embodied Renewable Energy:</span>
                <span>{formatNumber(results.emission_results?.embodied_re || 0)} kg CO₂eq/kg H₂</span>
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
                    Electricity
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.emission_results?.electricity || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    kg CO₂eq/kg H₂
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Fugitive Emission
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.emission_results?.fugitive_emission || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    kg CO₂eq/kg H₂
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Water Source
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.emission_results?.water_source || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    kg CO₂eq/kg H₂
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Embodied Alkaline
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.emission_results?.embodied_alkaline || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    kg CO₂eq/kg H₂
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Embodied Renewable Energy
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.emission_results?.embodied_re || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    kg CO₂eq/kg H₂
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Scope 1 Emissions
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.emission_results?.scope1 || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    kg CO₂eq
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Scope 2 Emissions
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.emission_results?.scope2 || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    kg CO₂eq
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Scope 3 Emissions
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.emission_results?.scope3 || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    kg CO₂eq
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Total Emission per kg H₂
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.emission_results?.total_emission_per_kg || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    kg CO₂eq/kg H₂
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Total Annual Emission
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.emission_results?.total_annual_emission || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    kg CO₂eq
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

export default AlkalineResults;