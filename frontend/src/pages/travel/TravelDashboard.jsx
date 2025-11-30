import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getDashboardData } from "../../services/travelService";

export default function TravelDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    total_requests: 0,
    new_requests: 0,
    upcoming_travel: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Check if user is logged in
  if (!localStorage.getItem("token")) {
    return (
      <div className="max-w-6xl mx-auto py-10">
        <p className="text-red-600 mb-4">Please log in to view the dashboard.</p>
      </div>
    );
  }

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        setError("");
        const data = await getDashboardData();
        setStats(data);
      } catch (err) {
        console.error("Failed to load travel dashboard data", err);
        setError("Failed to load travel dashboard data.");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto py-10">
        <p className="text-gray-600">Loading dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto py-10">
        <p className="text-red-600 mb-4">{error}</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto py-10 space-y-8">
      <h1 className="text-2xl font-semibold text-gray-900">
        Travel Department Dashboard
      </h1>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => navigate("/travel/requests")}
          className="w-full text-left"
        >
          <SummaryCard label="Total Requests" value={stats.total_requests} />
        </button>
        <button
          type="button"
          onClick={() => navigate("/travel/requests?filter=new")}
          className="w-full text-left"
        >
          <SummaryCard label="New Requests" value={stats.new_requests} />
        </button>
        <button
          type="button"
          onClick={() => navigate("/travel/requests?filter=upcoming")}
          className="w-full text-left"
        >
          <SummaryCard label="Upcoming Travel" value={stats.upcoming_travel} />
        </button>
      </div>

      {/* Info message */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          Dashboard shows key statistics for travel requests. Visit the Travel Requests page for detailed list and filtering options.
        </p>
      </div>
    </div>
  );
}

function SummaryCard({ label, value }) {
  return (
    <div className="bg-white shadow-sm rounded-xl p-4 hover:shadow-md transition-shadow cursor-pointer">
      <p className="text-xs text-gray-500 uppercase tracking-wide">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold text-gray-900">{value}</p>
    </div>
  );
}
