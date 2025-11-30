import { useAuth } from '../contexts/AuthContext'
import { Navigate } from 'react-router-dom'
import { getUserRole } from '../services/authService'

export function RequireRole({ allowedRoles, children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-500">
        Loading...
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/" replace />
  }

  const userRole = getUserRole()

  if (!allowedRoles.includes(userRole)) {
    return <Navigate to="/not-authorized" replace />
  }

  return children
}
