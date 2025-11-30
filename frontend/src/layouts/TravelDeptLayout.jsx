import React, { useState, useEffect, useMemo } from 'react'
import { Link, Outlet, useNavigate, Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { getVoucherSummary } from '../services/travelService'
import { NotificationBell } from '../components/NotificationBell'
import { getUserRole } from '../services/authService'

// Helper function to check if user is logged in
function isLoggedIn() {
  return !!localStorage.getItem('token')
}

const TravelDeptLayout = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [voucherSummary, setVoucherSummary] = useState({
    total_vouchers: 0,
    used_vouchers: 0,
    remaining_vouchers: 0
  })
  const [voucherSummaryError, setVoucherSummaryError] = useState(null)
  const userRole = getUserRole()

  // Define navigation links with role-based visibility
  const navLinks = useMemo(() => {
    const links = [
      { path: '/travel/requests', label: 'Travel Requests', roles: ['TRAVEL_DEPT'] },
      { path: '/travel/create', label: 'Create Request', roles: ['TRAVEL_DEPT'] },
      { path: '/travel/dashboard', label: 'Dashboard', roles: ['TRAVEL_DEPT'] },
      { path: '/travel/settings', label: 'Settings', roles: ['TRAVEL_DEPT'] },
      { path: '/travel/reports', label: 'Reports', roles: ['TRAVEL_DEPT'] }
    ]

    // Filter links based on user's role
    return links.filter(link => link.roles.includes(userRole))
  }, [userRole])

  useEffect(() => {
    (async () => {
      try {
        const summary = await getVoucherSummary()
        setVoucherSummary(summary)
        setVoucherSummaryError(null)
      } catch (err) {
        console.error(err)
        setVoucherSummaryError('Failed to load voucher summary')
        // Keep default safe values on error
        setVoucherSummary({
          total_vouchers: 0,
          used_vouchers: 0,
          remaining_vouchers: 0
        })
      }
    })()
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login/travel')
  }

  // Redirect to login if not authenticated
  if (!isLoggedIn()) {
    return <Navigate to="/login/travel" replace />
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-8">
              <div className="flex-shrink-0 flex items-center">
                <h1 className="text-xl font-bold text-indigo-600">Travel Department</h1>
              </div>
              <div className="flex space-x-4">
                {navLinks.map((link) => (
                  <Link
                    key={link.path}
                    to={link.path}
                    className="px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3">
              {!voucherSummaryError && (
                <div
                  className={
                    'px-3 py-1 rounded-full text-xs font-medium border ' +
                    (voucherSummary.remaining_vouchers <= 10
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200')
                  }
                >
                  Vouchers remaining: {voucherSummary.remaining_vouchers} / {voucherSummary.total_vouchers}
                </div>
              )}
              {voucherSummaryError && (
                <div className="text-xs text-red-500">{voucherSummaryError}</div>
              )}
              <NotificationBell />
              <span className="text-sm text-gray-700">{user?.name}</span>
              <button
                onClick={handleLogout}
                className="px-4 py-2 rounded-md text-sm font-medium text-white bg-red-600 hover:bg-red-700"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  )
}

export default TravelDeptLayout
