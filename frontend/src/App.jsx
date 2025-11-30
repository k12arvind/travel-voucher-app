import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";

// Layouts
import TravelDeptLayout from "./layouts/TravelDeptLayout";
import AgentLayout from "./layouts/AgentLayout";
import FinanceLayout from "./layouts/FinanceLayout";

// Auth pages
import LoginTravel from "./pages/LoginTravel";
import LoginAgent from "./pages/LoginAgent";
import LoginFinance from "./pages/LoginFinance";
import RoleSelection from "./pages/RoleSelection";

// Error pages
import NotAuthorized from "./pages/NotAuthorized";
import NotFound from "./pages/NotFound";

// Travel pages
import TravelRequests from "./pages/travel/TravelRequests";
import CreateRequest from "./pages/travel/CreateRequest";
import TravelRequestDetail from "./pages/travel/TravelRequestDetail";
import TravelDashboard from "./pages/travel/TravelDashboard";
import TravelSettingsPage from "./pages/travel/TravelSettingsPage";
import TravelReportsPage from "./pages/travel/TravelReportsPage";

// Agent pages
import AgentRequests from "./pages/agent/AgentRequests";
import AgentRequestDetail from "./pages/agent/AgentRequestDetail";
import AgentOptionsSubmitted from "./pages/agent/AgentOptionsSubmitted";

// Finance pages
import VoucherBatches from "./pages/finance/VoucherBatches";
import EmployeeTickets from "./pages/finance/EmployeeTickets";
import VoucherDashboardPage from "./pages/finance/VoucherDashboardPage";

// Helper functions for role checking
function getUserRole() {
  return localStorage.getItem('role');
}

function isTravelAdmin() {
  return getUserRole() === 'TRAVEL_DEPT';
}

function isFinanceAdmin() {
  return getUserRole() === 'FINANCE_ADMIN';
}

function isAgent() {
  return getUserRole() === 'TRAVEL_AGENT';
}

function isLoggedIn() {
  return !!localStorage.getItem('token');
}

// Protected route wrapper
function ProtectedRoute({ children, roleCheck }) {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-500">
        Loading...
      </div>
    );
  }

  if (!isLoggedIn() || (roleCheck && !roleCheck())) {
    // Determine redirect based on role
    if (isTravelAdmin()) {
      return <Navigate to="/login/travel" replace />;
    } else if (isAgent()) {
      return <Navigate to="/login/agent" replace />;
    } else if (isFinanceAdmin()) {
      return <Navigate to="/login/finance" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return children;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Landing page */}
      <Route path="/" element={<RoleSelection />} />

      {/* Login pages */}
      <Route path="/login/travel" element={<LoginTravel />} />
      <Route path="/login/agent" element={<LoginAgent />} />
      <Route path="/login/finance" element={<LoginFinance />} />

      {/* Travel Department routes */}
      <Route
        path="/travel"
        element={
          <ProtectedRoute roleCheck={isTravelAdmin}>
            <TravelDeptLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="requests" replace />} />
        <Route path="requests" element={<TravelRequests />} />
        <Route path="requests/:id" element={<TravelRequestDetail />} />
        <Route path="create" element={<CreateRequest />} />
        <Route path="dashboard" element={<TravelDashboard />} />
        <Route path="settings" element={<TravelSettingsPage />} />
        <Route path="reports" element={<TravelReportsPage />} />
      </Route>

      {/* Travel Agent routes */}
      <Route
        path="/agent"
        element={
          <ProtectedRoute roleCheck={isAgent}>
            <AgentLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="requests" replace />} />
        <Route path="requests" element={<AgentRequests />} />
        <Route path="requests/:id" element={<AgentRequestDetail />} />
        <Route path="options" element={<AgentOptionsSubmitted />} />
      </Route>

      {/* Finance routes */}
      <Route
        path="/finance"
        element={
          <ProtectedRoute roleCheck={isFinanceAdmin}>
            <FinanceLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="vouchers" replace />} />
        <Route path="vouchers" element={<VoucherBatches />} />
        <Route path="tickets" element={<EmployeeTickets />} />
        <Route path="dashboard" element={<VoucherDashboardPage />} />
      </Route>

      {/* Error routes */}
      <Route path="/not-authorized" element={<NotAuthorized />} />

      {/* Fallback route */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
