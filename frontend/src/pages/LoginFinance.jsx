import React from 'react'
import LoginForm from '../components/LoginForm'

const LoginFinance = () => {
  return (
    <LoginForm
      title="Finance & Admin Portal"
      subtitle="Manage voucher batches and financial data"
      expectedRole="FINANCE_ADMIN"
      redirectPath="/finance/vouchers"
    />
  )
}

export default LoginFinance
