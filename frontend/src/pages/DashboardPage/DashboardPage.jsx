import { useEffect, useState } from 'react'
import './DashboardPage.css'

function DashboardPage() {
  const [mobileNumber, setMobileNumber] = useState('')
  const [message, setMessage] = useState('')
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  useEffect(() => {
    const storedMobileNumber = sessionStorage.getItem('mobileNumber') || ''
    setMobileNumber(storedMobileNumber)
  }, [])

  async function handleLogout() {
    setIsLoggingOut(true)
    setMessage('')

    try {
      const response = await fetch('/api/logout/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.message || 'Unable to logout right now.')
      }

      sessionStorage.removeItem('accessToken')
      sessionStorage.removeItem('mobileNumber')

      window.history.pushState({}, '', '/login')
      window.dispatchEvent(new PopStateEvent('popstate'))
    } catch (error) {
      setMessage(error.message || 'Unable to logout right now.')
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <main className="dashboard-page">
      <section className="dashboard-card" aria-labelledby="dashboard-heading">
        <p className="eyebrow">Dashboard</p>
        <h1 id="dashboard-heading">Welcome back</h1>
        <p className="dashboard-copy">
          You are signed in with mobile number <strong>{mobileNumber || '—'}</strong>.
        </p>

        {message && <p className="form-message error" role="status">{message}</p>}

        <button className="logout-button" type="button" onClick={handleLogout} disabled={isLoggingOut}>
          {isLoggingOut ? 'Logging out...' : 'Logout'}
        </button>
      </section>
    </main>
  )
}

export default DashboardPage
