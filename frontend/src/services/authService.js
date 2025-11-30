import axios from 'axios'

const API_URL = 'http://localhost:8000/api/auth'

export const authService = {
  async login(email, password, rememberMe = false) {
    const response = await axios.post(`${API_URL}/login`, {
      email,
      password,
      remember_me: rememberMe
    })

    if (response.data.access_token) {
      localStorage.setItem('token', response.data.access_token)
      localStorage.setItem('user', JSON.stringify(response.data.user))
      localStorage.setItem('role', response.data.role)
    }

    return response.data
  },

  async getCurrentUser() {
    const token = localStorage.getItem('token')
    if (!token) return null

    try {
      const response = await axios.get(`${API_URL}/me`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      return response.data
    } catch (error) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      return null
    }
  },

  logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    localStorage.removeItem('role')
  },

  getToken() {
    return localStorage.getItem('token')
  },

  getUser() {
    const userStr = localStorage.getItem('user')
    return userStr ? JSON.parse(userStr) : null
  }
}

// Helper functions for role checking
export function getUserRole() {
  return localStorage.getItem('role')
}

export function isTravelAdmin() {
  return getUserRole() === 'TRAVEL_DEPT'
}

export function isFinanceAdmin() {
  return getUserRole() === 'FINANCE_ADMIN'
}

export function isAgent() {
  return getUserRole() === 'TRAVEL_AGENT'
}
