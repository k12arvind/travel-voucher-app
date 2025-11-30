import { useNavigate } from 'react-router-dom'

export default function NotFound() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full text-center">
        <h1 className="text-6xl font-bold text-gray-300 mb-4">404</h1>
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">
          Page Not Found
        </h2>
        <p className="text-sm text-gray-600 mb-6">
          The page you're looking for doesn't exist. It may have been moved or deleted.
        </p>
        <button
          onClick={() => navigate('/')}
          className="px-6 py-3 rounded-md bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
        >
          Go to Home
        </button>
      </div>
    </div>
  )
}
