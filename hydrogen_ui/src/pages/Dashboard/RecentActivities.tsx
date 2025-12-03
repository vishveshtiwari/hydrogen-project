const RecentActivities = () => {
  return (
    <div className="mr-4 ml-4 mt-6">
      <h1 className="text-2xl font-bold mb-4">Recent Activities</h1>
      <p className="text-gray-600 mb-6">
        Track the latest changes and activities in your dashboard.
      </p>

      <div className="bg-white p-6 rounded-lg shadow">
        <ul className="space-y-2">
          <li className="text-gray-700">✔ PEM Simulation completed</li>
          <li className="text-gray-700">✔ New report generated for Simulation id 1</li>
          <li className="text-gray-700">✔ Updated compliance checks</li>
        </ul>
      </div>
    </div>
  );
};

export default RecentActivities;
