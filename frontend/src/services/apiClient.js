import axios from 'axios'
import { authService } from './authService'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'

const apiClient = axios.create({
  baseURL: API_BASE_URL
  // We use Authorization header, not cookies, so no credentials needed
})

apiClient.interceptors.request.use(
  (config) => {
    const token = authService.getToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

let isRefreshing = false
let failedQueue = []

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else {
      prom.resolve(token)
    }
  })

  failedQueue = []
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    // Handle 403 Forbidden - redirect to not-authorized page
    if (error.response && error.response.status === 403) {
      window.location.href = '/not-authorized'
      return Promise.reject(error)
    }

    if (
      error.response &&
      error.response.status === 401 &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true

      if (isRefreshing) {
        return new Promise(function (resolve, reject) {
          failedQueue.push({ resolve, reject })
        }).then((token) => {
          if (token) {
            originalRequest.headers['Authorization'] = `Bearer ${token}`
          }
          return apiClient(originalRequest)
        })
      }

      isRefreshing = true

      try {
        const res = await axios.post(
          `${API_BASE_URL}/auth/refresh`,
          {}
        )

        const newToken = res.data.access_token
        localStorage.setItem('token', newToken)

        apiClient.defaults.headers.common['Authorization'] = `Bearer ${newToken}`

        processQueue(null, newToken)
        isRefreshing = false

        originalRequest.headers['Authorization'] = `Bearer ${newToken}`
        return apiClient(originalRequest)
      } catch (err) {
        processQueue(err, null)
        isRefreshing = false

        localStorage.removeItem('token')
        localStorage.removeItem('role')
        localStorage.removeItem('user')
        window.location.href = '/login/travel'
        return Promise.reject(err)
      }
    }

    return Promise.reject(error)
  }
)

export default apiClient
