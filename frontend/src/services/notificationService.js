import apiClient from './apiClient'

export async function getNotifications(onlyUnread = false) {
  const res = await apiClient.get('/notifications', {
    params: { only_unread: onlyUnread },
  })
  return res.data
}

export async function markNotificationRead(id) {
  const res = await apiClient.post(`/notifications/${id}/read`)
  return res.data
}

export async function markAllNotificationsRead() {
  const res = await apiClient.post('/notifications/read-all')
  return res.data
}
