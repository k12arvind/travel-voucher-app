import React from 'react'

export const LoadingState = ({ message = "Loading..." }) => {
  return (
    <div className="p-6">
      <div className="animate-pulse text-sm text-slate-400">
        {message}
      </div>
    </div>
  )
}

export const ErrorState = ({ message = "An error occurred" }) => {
  return (
    <div className="p-6 text-sm text-red-600">
      {message}
    </div>
  )
}
