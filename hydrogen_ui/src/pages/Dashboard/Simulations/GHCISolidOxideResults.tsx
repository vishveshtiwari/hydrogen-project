import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;

const GHCISolidOxideResults = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { simulationId } = useParams<{ simulationId: string }>();
  const { simulationNumber } = location.state || {};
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
          `${apiBaseUrl}/ghcisimulations/simulation/${simulationId}/results/`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        
        console.log("GHCI Solid Oxide Results fetched:", response.data);
        setResults(response.data);
      } catch (err) {
        console.error("Error fetching GHCI Solid Oxide results:", err);
        setError(err instanceof Error ? err.message : "Failed to fetch results");
      } finally {
        setLoading(false);
      }
    };

    if (simulationId) {
      fetchResults();
    }
  }, [simulationId]);

  // Format numbers, showing more decimal places for very small numbers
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
        <h2 className="text-xl font-bold">Solid Oxide Electrolysis GHCI Results</h2>
        <button
          onClick={() => navigate("/dashboard/simulations")}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition"
        >
          Back to Simulations
        </button>
      </div>

      {/* Simulation Info */}
      <div className="mb-6 p-4 bg-gray-100 dark:bg-gray-700 rounded-lg">
        <p className="font-medium">Simulation #{results?.simulation_number || simulationNumber || "N/A"}</p>
        <p>Type: Solid Oxide Electrolysis</p>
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
          {/* GHCI Eligibility Status */}
          <div className={`p-4 rounded-lg shadow ${(results.total_emission || 0) > 2 ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800' : 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'}`}>
            <div className="flex items-center">
              <div className={`w-4 h-4 rounded-full mr-3 ${(results.total_emission || 0) > 2 ? 'bg-red-500' : 'bg-green-500'}`}></div>
              <div>
                <h3 className={`font-semibold text-lg ${(results.total_emission || 0) > 2 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                  {(results.total_emission || 0) > 2 ? 'Not Eligible' : 'Eligible'}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Total Emission: {formatNumber(results.total_emission || 0)} kg CO₂e/kg H₂ 
                  {(results.total_emission || 0) > 2 ? ' (Threshold: ≤2 kg CO₂e/kg H₂)' : ' (Within threshold)'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 bg-green-50 dark:bg-green-900 rounded-lg">
              <h3 className="font-semibold mb-2">GHCI Score</h3>
              <p className="text-3xl font-bold text-green-600 dark:text-green-400">
                {formatNumber(results.total_emission || 0)}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                kg CO₂eq/kg H₂
              </p>
            </div>

            <div className="p-4 bg-blue-50 dark:bg-blue-900 rounded-lg">
              <h3 className="font-semibold mb-2">Total Emissions</h3>
              <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                {formatNumber(results.total_emission || 0)}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                kg CO₂eq/kg H₂
              </p>
            </div>
          </div>

          <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <h3 className="font-semibold mb-4">Emission Breakdown</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Grid Electricity:</span>
                <span>{formatNumber(results.grid_emission || 0)} kg CO₂eq/kg H₂</span>
              </div>
              <div className="flex justify-between">
                <span>Non-RE Captive Power:</span>
                <span>{formatNumber(results.non_re_captive_power || 0)} kg CO₂eq/kg H₂</span>
              </div>
              <div className="flex justify-between">
                <span>Feed Stock Emission:</span>
                <span>{formatNumber(results.feed_stock_emission || 0)} kg CO₂eq/kg H₂</span>
              </div>
              <div className="flex justify-between">
                <span>Steam Emission:</span>
                <span>{formatNumber(results.steam_emission || 0)} kg CO₂eq/kg H₂</span>
              </div>
              <div className="flex justify-between">
                <span>Material Emission:</span>
                <span>{formatNumber(results.material_emission || 0)} kg CO₂eq/kg H₂</span>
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
                    Grid Emission
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.grid_emission || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    kg CO₂eq/kg H₂
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Non-RE Captive Power
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.non_re_captive_power || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    kg CO₂eq/kg H₂
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Feed Stock Emission
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.feed_stock_emission || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    kg CO₂eq/kg H₂
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Electricity Emission
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.electricity_emission || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    kg CO₂eq/kg H₂
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Steam Emission
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.steam_emission || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    kg CO₂eq/kg H₂
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Material Emission
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.material_emission || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    kg CO₂eq/kg H₂
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Co-Product Emission
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.coproduct_emission || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    kg CO₂eq/kg H₂
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Total Emission
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.total_emission || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    kg CO₂eq/kg H₂
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Annual Emission
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.total_annual_emission || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    kg CO₂eq
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Total Energy Output
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.total_energy_output || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    MJ
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    Allocation Ratio
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNumber(results.allocation_ratio || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    ratio
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default GHCISolidOxideResults;