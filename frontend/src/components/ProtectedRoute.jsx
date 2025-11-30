import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login/travel" replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const redirectPath = getRoleRedirectPath(user.role)
    return <Navigate to={redirectPath} replace />
  }

  return children
}

export const TravelDeptRoute = ({ children }) => {
  return <ProtectedRoute allowedRoles={['TRAVEL_DEPT']}>{children}</ProtectedRoute>
}

export const AgentRoute = ({ children }) => {
  return <ProtectedRoute allowedRoles={['TRAVEL_AGENT']}>{children}</ProtectedRoute>
}

export const FinanceRoute = ({ children }) => {
  return <ProtectedRoute allowedRoles={['FINANCE_ADMIN']}>{children}</ProtectedRoute>
}

const getRoleRedirectPath = (role) => {
  switch (role) {
    case 'TRAVEL_DEPT':
      return '/travel/requests'
    case 'TRAVEL_AGENT':
      return '/agent/requests'
    case 'FINANCE_ADMIN':
      return '/finance/vouchers'
    default:
      return '/login/travel'
  }
}
