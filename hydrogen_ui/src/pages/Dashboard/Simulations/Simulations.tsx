import { useNavigate } from "react-router-dom";
import CustomDropdown from "../../../components/CustomDropdown";

const Simulations = () => {
  const navigate = useNavigate();
  // No need for dropdown state logic with CustomDropdown

  return (
    <div className="pt-4 sm:pt-6">
      <div className="p-3 sm:p-8 rounded-2xl shadow-lg text-gray-900 dark:text-gray-100 bg-white/40 dark:bg-black/10 backdrop-blur-sm border-transparent-200 dark:border-transparent shadow-lg hover:shadow-[0_0_30px_rgba(46,175,125,0.5)] transition-transform mb-6 sm:mb-10 mt-6 ml-4 mr-4">
        <h1 className="text-lg sm:text-xl font-bold mb-4 sm:mb-6">Simulations</h1>
        <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 mb-4 w-full">
          {/* New Simulations Dropdown */}
          <div className="flex-1 min-w-0">
            <CustomDropdown
              options={[ 
                { label: "LCA Analysis", value: "lca" },
                { label: "Cost Analysis", value: "cost" },
                { label: "GHCI", value: "ghci" },
              ]}
              value={""}
              onChange={val => {
                if (val === "lca") navigate("/dashboard/simulations/new");
                if (val === "ghci") navigate("/dashboard/simulations/new-ghci");
                if (val === "cost") navigate("/dashboard/simulations/cost-analysis");
              }}
              placeholder="New Simulations"
            />
          </div>
          {/* Saved Simulations Box */}
          <div className="flex-1 min-w-0">
            <button
              className="w-full h-13 px-4 sm:px-5 py-3 rounded-xl border border-gray-300 dark:border-[#3b4252] bg-white dark:bg-[#232b36] text-gray-900 dark:text-white text-left font-medium text-base sm:text-lg focus:outline-none transition"
              onClick={() => navigate('/dashboard/simulations/saved')}
            >
              View Previous Simulation Results
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Simulations;
