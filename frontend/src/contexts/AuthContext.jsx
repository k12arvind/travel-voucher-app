import React, { createContext, useContext, useState, useEffect } from 'react'
import { authService } from '../services/authService'

const AuthContext = createContext(null)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = authService.getToken()
      const storedUser = authService.getUser()

      if (storedToken && storedUser) {
        setToken(storedToken)
        setUser(storedUser)

        const currentUser = await authService.getCurrentUser()
        if (currentUser) {
          setUser(currentUser)
        } else {
          setUser(null)
          setToken(null)
        }
      }

      setLoading(false)
    }

    initAuth()
  }, [])

  const login = async (email, password, rememberMe = false) => {
    const data = await authService.login(email, password, rememberMe)
    setToken(data.access_token)
    setUser(data.user)
    return data
  }

  const logout = () => {
    authService.logout()
    setUser(null)
    setToken(null)
  }

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    isAuthenticated: !!token && !!user
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
