import React from 'react'
import LoginForm from '../components/LoginForm'

const LoginTravel = () => {
  return (
    <LoginForm
      title="Travel Department"
      subtitle="Manage travel requests and issue tickets"
      expectedRole="TRAVEL_DEPT"
      redirectPath="/travel/requests"
    />
  )
}

export default LoginTravel
