import "../../../styles/custom-select-arrow.css";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import CustomDropdown from "../../../components/CustomDropdown";
import axios from "axios";

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;

type ProductionMethod = {
  id: number;
  name: string;
  description: string;
  base_efficiency: number;
  base_cost: number;
  simulation_type: string;
  is_active: boolean;
};

const NewSimulation = () => {
  const navigate = useNavigate();
  const [methodology, setMethodology] = useState("");
  const [purity, setPurity] = useState("");
  const [simulationName, setSimulationName] = useState("");
  const [productionMethods, setProductionMethods] = useState<ProductionMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  // New methodology creation state
  const [showNewMethodology, setShowNewMethodology] = useState(false);
  const [newMethodology, setNewMethodology] = useState({
    name: "",
    description: "",
    base_efficiency: 0,
    base_cost: 0,
    simulation_type: ""
  });
  const [creatingMethod, setCreatingMethod] = useState(false);

  // Fetch production methods on component mount
  useEffect(() => {
    const fetchProductionMethods = async () => {
      try {
        const token = localStorage.getItem("access_token");
        if (!token) {
          setError("No access token found. Please log in again.");
          setLoading(false);
          return;
        }

        const response = await axios.get(`${apiBaseUrl}/production-methods/`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        // Filter out cost analysis methods
        const filteredMethods = response.data.filter((method: ProductionMethod) => {
          const isCostAnalysis = method.simulation_type?.includes('cost') || 
                                method.name?.toLowerCase().includes('cost');
          return !isCostAnalysis;
        });
        setProductionMethods(filteredMethods);
        setLoading(false);
      } catch (err) {
        console.error("Error fetching production methods:", err);
        setError("Failed to load production methods. Please try again.");
        setLoading(false);
      }
    };

    fetchProductionMethods();
  }, []);

  const handleCreateMethodology = async () => {
    if (!newMethodology.name || !newMethodology.simulation_type) {
      setError("Please fill in all required fields for the new methodology.");
      return;
    }

    setCreatingMethod(true);
    try {
      const token = localStorage.getItem("access_token");
      if (!token) {
        setError("No access token found. Please log in again.");
        setCreatingMethod(false);
        return;
      }

      const response = await axios.post(`${apiBaseUrl}/production-methods/`, {
        ...newMethodology,
        is_active: true
      }, {
        headers: { Authorization: `Bearer ${token}` },
      });

      // Add the new method to the list
      setProductionMethods(prev => [...prev, response.data]);
      
      // Select the new methodology
      setMethodology(response.data.simulation_type);
      
      // Reset form and hide section
      setNewMethodology({
        name: "",
        description: "",
        base_efficiency: 0,
        base_cost: 0,
        simulation_type: ""
      });
      setShowNewMethodology(false);
      setError("");
      
    } catch (err: any) {
      console.error("Error creating methodology:", err);
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError("Failed to create new methodology. Please try again.");
      }
    } finally {
      setCreatingMethod(false);
    }
  };

  const handleNext = () => {
    if (!methodology || !purity || !simulationName) return;

    // Find the selected production method
    const selectedMethod = productionMethods.find(method => method.simulation_type === methodology);
    if (!selectedMethod) {
      setError("Selected methodology not found. Please try again.");
      return;
    }

    // Normalize methodology route
    const route = methodology.toLowerCase().replace(" ", "-");

    navigate(`/dashboard/simulations/${route}`, { 
      state: { 
        purity, 
        simulationName, 
        methodId: selectedMethod.id,
        methodName: selectedMethod.name 
      } 
    });
  };

  // Generate methodology options from fetched production methods
  // Filter out GHCI methods from LCA simulations
  const methodologyOptions = productionMethods
    .filter(method => 
      !method.name.toLowerCase().includes('ghci') && 
      !method.simulation_type.toLowerCase().startsWith('ghci')
    )
    .map(method => ({
      label: method.name,
      value: method.simulation_type,
    }));

  const purityOptions = [
    { label: "99.999%", value: "99.999%" },
    { label: "95%", value: "95%" },
  ];

  if (loading) {
    return (
      <div className="p-3 sm:p-6 rounded-xl shadow-md text-gray-900 dark:text-gray-100 bg-gradient-to-br from-white to-green-300 dark:from-gray-900 dark:to-green-900">
        <h2 className="text-lg sm:text-xl font-bold mb-4 sm:mb-6">New LCA Simulation Setup</h2>
        <div className="flex items-center justify-center py-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto mb-4"></div>
            <p>Loading production methods...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-3 sm:p-6 rounded-xl shadow-md text-gray-900 dark:text-gray-100 bg-gradient-to-br from-white to-green-300 dark:from-gray-900 dark:to-green-900">
        <h2 className="text-lg sm:text-xl font-bold mb-4 sm:mb-6">New LCA Simulation Setup</h2>
        <div className="text-center py-8">
          <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
          <button
            onClick={() => globalThis.location.reload()}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-8 rounded-2xl shadow-lg text-gray-900 dark:text-gray-100 bg-white/40 dark:bg-black/10 backdrop-blur-sm border-transparent-200 dark:border-transparent shadow-lg hover:shadow-[0_0_30px_rgba(46,175,125,0.5)] transition-transform mb-6 sm:mb-10 mt-6 ml-4 mr-4">
      <h2 className="text-lg sm:text-xl font-bold mb-4 sm:mb-6">New LCA Simulation Setup</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
        {/* Methodology */}
        <div>
          <label htmlFor="methodology" className="block font-medium mb-2">Hydrogen Production Methodology:</label>
          <CustomDropdown
            options={methodologyOptions}
            value={methodology}
            onChange={setMethodology}
            placeholder="Select Methodology"
          />
          <button
            type="button"
            onClick={() => setShowNewMethodology(!showNewMethodology)}
            className="mt-2 text-sm text-blue-600 dark:text-blue-400 hover:underline"
          >
            {showNewMethodology ? "Hide" : "Create New Methodology"}
          </button>
        </div>

        {/* Purity */}
        <div>
          <label htmlFor="purity" className="block font-medium mb-2">Hydrogen Purity (%):</label>
          <CustomDropdown
            options={purityOptions}
            value={purity}
            onChange={setPurity}
            placeholder="Select Purity"
          />
        </div>
      </div>

      {/* New Methodology Creation Section */}
      {showNewMethodology && (
        <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Create New Methodology</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Methodology Name */}
            <div>
              <label htmlFor="method-name" className="block font-medium mb-2">Methodology Name *</label>
              <input
                id="method-name"
                type="text"
                value={newMethodology.name}
                onChange={(e) => setNewMethodology(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Advanced PEM Electrolysis"
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Simulation Type */}
            <div>
              <label htmlFor="simulation-type" className="block font-medium mb-2">Simulation Type *</label>
              <input
                id="simulation-type"
                type="text"
                value={newMethodology.simulation_type}
                onChange={(e) => setNewMethodology(prev => ({ ...prev, simulation_type: e.target.value }))}
                placeholder="e.g., advanced-pem"
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Base Efficiency */}
            <div>
              <label htmlFor="base-efficiency" className="block font-medium mb-2">Base Efficiency (%)</label>
              <input
                id="base-efficiency"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={newMethodology.base_efficiency}
                onChange={(e) => setNewMethodology(prev => ({ ...prev, base_efficiency: Number.parseFloat(e.target.value) || 0 }))}
                placeholder="e.g., 75.5"
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Base Cost */}
            <div>
              <label htmlFor="base-cost" className="block font-medium mb-2">Base Cost ($/kg H₂)</label>
              <input
                id="base-cost"
                type="number"
                step="0.01"
                min="0"
                value={newMethodology.base_cost}
                onChange={(e) => setNewMethodology(prev => ({ ...prev, base_cost: Number.parseFloat(e.target.value) || 0 }))}
                placeholder="e.g., 12.50"
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Description */}
          <div className="mt-4">
            <label htmlFor="method-description" className="block font-medium mb-2">Description</label>
            <textarea
              id="method-description"
              value={newMethodology.description}
              onChange={(e) => setNewMethodology(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Describe this methodology and its characteristics..."
              rows={3}
              className="w-full px-3 py-2 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 mt-4">
            <button
              type="button"
              onClick={handleCreateMethodology}
              disabled={creatingMethod || !newMethodology.name || !newMethodology.simulation_type}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {creatingMethod && (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              )}
              {creatingMethod ? "Creating..." : "Create Methodology"}
            </button>
            
            <button
              type="button"
              onClick={() => {
                setShowNewMethodology(false);
                setNewMethodology({
                  name: "",
                  description: "",
                  base_efficiency: 0,
                  base_cost: 0,
                  simulation_type: ""
                });
                setError("");
              }}
              className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Simulation Name */}
      <div className="mt-4 sm:mt-6">
        <label htmlFor="simulation-name" className="block font-medium mb-2">Simulation Name:</label>
        <input
          id="simulation-name"
          type="text"
          value={simulationName}
          onChange={e => setSimulationName(e.target.value)}
          placeholder="Enter a name for this simulation"
          className="w-full px-3 sm:px-4 py-3 rounded-xl bg-white dark:bg-[#232b36] text-gray-900 dark:text-white border border-gray-300 dark:border-[#3b4252] font-medium text-base sm:text-lg focus:outline-none focus:ring-2 focus:ring-green-400 transition"
        />
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-0 justify-between mt-4 sm:mt-6">
        <button
          className="px-4 py-2 rounded bg-blue-500 text-white dark:bg-blue-700 dark:text-white order-2 sm:order-1"
          onClick={() => navigate("/dashboard")}
        >
          Return to Home
        </button>

        <button
          className="px-4 py-2 rounded bg-green-500 text-white dark:bg-green-700 dark:text-white disabled:opacity-50 order-1 sm:order-2"
          onClick={handleNext}
          disabled={!methodology || !purity || !simulationName}
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default NewSimulation;