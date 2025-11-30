import axios from 'axios'

const API_URL = 'http://localhost:8000/api'

export const voucherAPI = {
  getAll: () => axios.get(`${API_URL}/vouchers`),
  getById: (id) => axios.get(`${API_URL}/vouchers/${id}`),
  create: (data) => axios.post(`${API_URL}/vouchers`, data),
  update: (id, data) => axios.put(`${API_URL}/vouchers/${id}`, data),
  delete: (id) => axios.delete(`${API_URL}/vouchers/${id}`)
}
