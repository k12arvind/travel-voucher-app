import { useNavigate } from 'react-router-dom'

export default function NotAuthorized() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full text-center">
        <h1 className="text-6xl font-bold text-gray-300 mb-4">403</h1>
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">
          Access Denied
        </h2>
        <p className="text-sm text-gray-600 mb-6">
          You don't have permission to access this page. Please contact your administrator if you believe this is an error.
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
