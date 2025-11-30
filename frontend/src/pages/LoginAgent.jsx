import React from 'react'
import LoginForm from '../components/LoginForm'

const LoginAgent = () => {
  return (
    <LoginForm
      title="Travel Agent Portal"
      subtitle="Submit flight options for travel requests"
      expectedRole="TRAVEL_AGENT"
      redirectPath="/agent/requests"
    />
  )
}

export default LoginAgent
