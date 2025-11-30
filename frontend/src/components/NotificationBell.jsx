import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from '../services/notificationService'

export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)

  const load = async () => {
    try {
      const data = await getNotifications()
      setItems(data)
      setUnreadCount(data.filter((n) => !n.is_read).length)
    } catch (err) {
      console.error('Failed to load notifications:', err)
    }
  }

  useEffect(() => {
    load()
    // Refresh notifications every 30 seconds
    const interval = setInterval(load, 30000)
    return () => clearInterval(interval)
  }, [])

  const handleOpen = () => {
    setOpen((o) => !o)
  }

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead()
      await load()
    } catch (err) {
      console.error('Failed to mark all as read:', err)
    }
  }

  const handleClickItem = async (id) => {
    try {
      await markNotificationRead(id)
      await load()
      setOpen(false)
    } catch (err) {
      console.error('Failed to mark notification as read:', err)
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleOpen}
        className="relative rounded-full p-2 text-gray-600 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        aria-label="Notifications"
      >
        <svg
          className="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth="1.5"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"
          />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 h-5 w-5 rounded-full bg-red-500 text-white text-[10px] font-medium flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
          />

          {/* Dropdown */}
          <div className="absolute right-0 mt-2 w-80 bg-white shadow-lg border border-gray-200 rounded-lg text-sm z-50 max-h-[32rem] flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
              <span className="font-semibold text-gray-900">Notifications</span>
              {items.length > 0 && (
                <button
                  className="text-xs text-indigo-600 hover:text-indigo-800"
                  onClick={handleMarkAll}
                >
                  Mark all read
                </button>
              )}
            </div>
            <div className="overflow-y-auto flex-1">
              {items.length === 0 ? (
                <div className="px-4 py-8 text-center text-gray-500 text-xs">
                  No notifications
                </div>
              ) : (
                items.map((n) => (
                  <Link
                    key={n.id}
                    to={n.link || '#'}
                    className={
                      'block px-4 py-3 border-b border-gray-100 last:border-b-0 hover:bg-gray-50 ' +
                      (n.is_read ? 'bg-white' : 'bg-blue-50')
                    }
                    onClick={() => handleClickItem(n.id)}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-900 leading-snug">
                          {n.message}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(n.created_at).toLocaleString()}
                        </p>
                      </div>
                      {!n.is_read && (
                        <div className="flex-shrink-0 w-2 h-2 mt-1.5 bg-blue-500 rounded-full" />
                      )}
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
