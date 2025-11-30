import { Link } from "react-router-dom";

export default function RoleSelection() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl w-full space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold text-gray-900">
            Travel Vouchers Portal
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Choose the portal you want to access.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {/* Travel Department */}
          <Link
            to="/login/travel"
            className="block rounded-lg border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md hover:border-indigo-500 transition"
          >
            <h2 className="text-lg font-semibold text-gray-900">
              Travel Department
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              Create and manage employee travel requests, issue tickets, and
              view dashboards.
            </p>
          </Link>

          {/* Finance & Admin */}
          <Link
            to="/login/finance"
            className="block rounded-lg border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md hover:border-indigo-500 transition"
          >
            <h2 className="text-lg font-semibold text-gray-900">
              Finance &amp; Admin
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              Manage voucher batches, employee tickets, and financial
              reports.
            </p>
          </Link>

          {/* Travel Agent */}
          <Link
            to="/login/agent"
            className="block rounded-lg border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md hover:border-indigo-500 transition"
          >
            <h2 className="text-lg font-semibold text-gray-900">
              Travel Agent Portal
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              View assigned requests and submit flight options for approval.
            </p>
          </Link>
        </div>
      </div>
    </div>
  );
}
