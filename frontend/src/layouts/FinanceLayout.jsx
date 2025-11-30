import React, { useMemo } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { getUserRole } from '../services/authService'

const FinanceLayout = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const userRole = getUserRole()

  // Define navigation links with role-based visibility
  const navLinks = useMemo(() => {
    const links = [
      { path: '/finance/vouchers', label: 'Voucher Batches', roles: ['FINANCE_ADMIN'] },
      { path: '/finance/dashboard', label: 'Voucher Dashboard', roles: ['FINANCE_ADMIN'] },
      { path: '/finance/tickets', label: 'Employee Tickets', roles: ['FINANCE_ADMIN'] }
    ]

    // Filter links based on user's role
    return links.filter(link => link.roles.includes(userRole))
  }, [userRole])

  const handleLogout = () => {
    logout()
    navigate('/login/finance')
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-8">
              <div className="flex-shrink-0 flex items-center">
                <h1 className="text-xl font-bold text-purple-600">Finance & Admin</h1>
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
            <div className="flex items-center space-x-4">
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

export default FinanceLayout
