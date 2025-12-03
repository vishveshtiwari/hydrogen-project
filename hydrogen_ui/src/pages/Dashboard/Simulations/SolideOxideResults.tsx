import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import axios from "axios";

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;

type EmissionKeys =
	| "water_emission"
	| "electricity_emission"
	| "thermal_emission"
	| "embodied_solid_oxide"
	| "embodied_re"
	| "total_emission_per_kg"
	| "scope1"
	| "scope2"
	| "scope3"
	| "total_annual_emission";

const SolidOxideResults = () => {
	const location = useLocation();
	const navigate = useNavigate();
	const { simulationId } = useParams<{ simulationId: string }>();
	const { simulationNumber: stateSimulationNumber } = location.state || {};
	const hasStatePayload = location.state && Object.keys(location.state).length > 0;

	const [results, setResults] = useState<any>(hasStatePayload ? location.state : null);
	const [loading, setLoading] = useState(!hasStatePayload);
	const [error, setError] = useState<string | null>(null);
	const [activeTab, setActiveTab] = useState<"summary" | "details">("summary");

	useEffect(() => {
		if (!simulationId) return;

		const fetchResults = async () => {
			try {
				setLoading(true);
				const token = localStorage.getItem("access_token");
				if (!token) throw new Error("No access token found");

				const response = await axios.get(
					`${apiBaseUrl}/SolidOxidesimulation/results/${simulationId}/`,
					{
						headers: {
							Authorization: `Bearer ${token}`,
						},
					}
				);

				setResults(response.data);
				setError(null);
			} catch (err) {
				console.error("Error fetching Solid Oxide results:", err);
				if (!results) {
					setError(err instanceof Error ? err.message : "Failed to fetch results");
				}
			} finally {
				setLoading(false);
			}
		};

		fetchResults();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [simulationId]);

	const emissionData = useMemo(() => {
		if (!results) return null;
		if (results.emission_results) return results.emission_results;
		if (results.emissionResults) return results.emissionResults;
		return results;
	}, [results]);

	const formatNumber = (value?: number | string | null) => {
		if (value === null || value === undefined) return "N/A";
		const parsed = typeof value === "number" ? value : Number.parseFloat(value);
		if (Number.isNaN(parsed)) return "N/A";
		if (Math.abs(parsed) < 0.0001 && parsed !== 0) {
			return parsed.toFixed(8);
		}
		return parsed.toFixed(4);
	};

	const getEmissionValue = (key: EmissionKeys) => {
		if (!emissionData) return null;
		return emissionData[key] ?? null;
	};

	const handleDownload = () => {
		if (!emissionData) return;

		const rows = [
			{ label: "Water Emission", key: "water_emission", unit: "kg CO₂e/kg H₂" },
			{ label: "Electricity Emission", key: "electricity_emission", unit: "kg CO₂e/kg H₂" },
			{ label: "Thermal Emission", key: "thermal_emission", unit: "kg CO₂e/kg H₂" },
			{ label: "Embodied (SOEC)", key: "embodied_solid_oxide", unit: "kg CO₂e/kg H₂" },
			{ label: "Embodied (RE)", key: "embodied_re", unit: "kg CO₂e/kg H₂" },
			{ label: "Scope 1", key: "scope1", unit: "kg CO₂e" },
			{ label: "Scope 2", key: "scope2", unit: "kg CO₂e" },
			{ label: "Scope 3", key: "scope3", unit: "kg CO₂e" },
			{ label: "Total Emission per kg H₂", key: "total_emission_per_kg", unit: "kg CO₂e/kg H₂" },
			{ label: "Total Annual Emission", key: "total_annual_emission", unit: "kg CO₂e" },
		] as const;

		const csvContent =
			"Parameter,Value,Unit\n" +
			rows
				.map((row) => {
					const value = getEmissionValue(row.key) ?? "-";
					return `${row.label},${value},${row.unit}`;
				})
				.join("\n");

		const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
		const link = document.createElement("a");
		link.href = URL.createObjectURL(blob);
		link.download = `solid_oxide_results_${simulationId ?? "export"}.csv`;
		link.click();
	};

	if (loading && !emissionData) {
		return (
			<div className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md text-gray-900 dark:text-gray-100">
				<div className="flex justify-center items-center h-64">
					<div className="text-lg">Loading results...</div>
				</div>
			</div>
		);
	}

	if (error && !emissionData) {
		return (
			<div className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md text-gray-900 dark:text-gray-100">
				<div className="flex justify-center items-center h-64">
					<div className="text-lg text-red-600">Error: {error}</div>
				</div>
			</div>
		);
	}

	if (!emissionData) {
		return (
			<div className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md text-gray-900 dark:text-gray-100">
				<div className="flex justify-center items-center h-64">
					<div className="text-lg">No results found</div>
				</div>
			</div>
		);
	}

	const simulationNumber = results?.simulation_number ?? stateSimulationNumber ?? simulationId ?? "N/A";
	const simulationName = results?.simulation_name ?? results?.name ?? "Solid Oxide Simulation";

	return (
		<div className="p-6 bg-white bg-white/70 dark:bg-black/40 backdrop-blur-xl rounded-xl shadow-md text-gray-900 dark:text-gray-100 ml-4 mr-4 mt-8">
			<div className="flex justify-between items-center mb-6">
				<h2 className="text-xl font-bold">Solid Oxide Electrolysis Results</h2>
				<button
					onClick={() => navigate("/dashboard/simulations/new")}
					className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition"
				>
					Back to Simulations
				</button>
			</div>

			<div className="mb-6 p-4 bg-gray-100 dark:bg-gray-700 rounded-lg">
				<p className="font-medium">Simulation #{simulationNumber}</p>
				<p>Type: Solid Oxide Electrolysis</p>
				<p>Name: {simulationName}</p>
				<p>Date: {new Date().toLocaleDateString()}</p>
			</div>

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

			{activeTab === "summary" && (
				<div className="space-y-6">
					<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
						<div className="p-4 bg-green-50 dark:bg-green-900 rounded-lg">
							<h3 className="font-semibold mb-2">Total Emission per kg H₂</h3>
							<p className="text-3xl font-bold text-green-600 dark:text-green-400">
								{formatNumber(getEmissionValue("total_emission_per_kg"))}
							</p>
							<p className="text-sm text-gray-600 dark:text-gray-400 mt-2">kg CO₂eq/kg H₂</p>
						</div>
						<div className="p-4 bg-blue-50 dark:bg-blue-900 rounded-lg">
							<h3 className="font-semibold mb-2">Total Annual Emission</h3>
							<p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
								{formatNumber(getEmissionValue("total_annual_emission"))}
							</p>
							<p className="text-sm text-gray-600 dark:text-gray-400 mt-2">kg CO₂eq</p>
						</div>
					</div>

					<div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
						<h3 className="font-semibold mb-4">Emission Breakdown</h3>
						<div className="space-y-2">
							<div className="flex justify-between">
								<span>Water Emission:</span>
								<span>{formatNumber(getEmissionValue("water_emission"))} kg CO₂eq/kg H₂</span>
							</div>
							<div className="flex justify-between">
								<span>Electricity Emission:</span>
								<span>{formatNumber(getEmissionValue("electricity_emission"))} kg CO₂eq/kg H₂</span>
							</div>
							<div className="flex justify-between">
								<span>Thermal Emission:</span>
								<span>{formatNumber(getEmissionValue("thermal_emission"))} kg CO₂eq/kg H₂</span>
							</div>
							<div className="flex justify-between">
								<span>Embodied (SOEC):</span>
								<span>{formatNumber(getEmissionValue("embodied_solid_oxide"))} kg CO₂eq/kg H₂</span>
							</div>
							<div className="flex justify-between">
								<span>Embodied (RE):</span>
								<span>{formatNumber(getEmissionValue("embodied_re"))} kg CO₂eq/kg H₂</span>
							</div>
						</div>
					</div>

					<div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
						<h3 className="font-semibold mb-4">Scope Emissions</h3>
						<div className="space-y-2">
							<div className="flex justify-between">
								<span>Scope 1:</span>
								<span>{formatNumber(getEmissionValue("scope1"))} kg CO₂eq</span>
							</div>
							<div className="flex justify-between">
								<span>Scope 2:</span>
								<span>{formatNumber(getEmissionValue("scope2"))} kg CO₂eq</span>
							</div>
							<div className="flex justify-between">
								<span>Scope 3:</span>
								<span>{formatNumber(getEmissionValue("scope3"))} kg CO₂eq</span>
							</div>
						</div>
					</div>
				</div>
			)}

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
								{[
									{ label: "Water Emission", key: "water_emission", unit: "kg CO₂eq/kg H₂" },
									{ label: "Electricity Emission", key: "electricity_emission", unit: "kg CO₂eq/kg H₂" },
									{ label: "Thermal Emission", key: "thermal_emission", unit: "kg CO₂eq/kg H₂" },
									{ label: "Embodied (SOEC)", key: "embodied_solid_oxide", unit: "kg CO₂eq/kg H₂" },
									{ label: "Embodied (RE)", key: "embodied_re", unit: "kg CO₂eq/kg H₂" },
									{ label: "Scope 1 Emissions", key: "scope1", unit: "kg CO₂eq" },
									{ label: "Scope 2 Emissions", key: "scope2", unit: "kg CO₂eq" },
									{ label: "Scope 3 Emissions", key: "scope3", unit: "kg CO₂eq" },
									{ label: "Total Emission per kg H₂", key: "total_emission_per_kg", unit: "kg CO₂eq/kg H₂" },
									{ label: "Total Annual Emission", key: "total_annual_emission", unit: "kg CO₂eq" },
								].map((row) => (
									<tr key={row.key}>
										<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">{row.label}</td>
										<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
											{formatNumber(getEmissionValue(row.key as EmissionKeys))}
										</td>
										<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">{row.unit}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>
			)}

			<div className="mt-6 flex justify-end">
				<button onClick={handleDownload} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition">
					Download Results
				</button>
			</div>
		</div>
	);
};

export default SolidOxideResults;

