import { useEffect, useState } from 'react'
import AppFooter from '../../components/AppFooter/AppFooter'
import AppHeader from '../../components/AppHeader/AppHeader'
import { showToast } from '../../utils/toast'
import './DashboardPage.css'

function navigate(path, replace = false) { window.history[replace ? 'replaceState' : 'pushState']({}, '', path); window.dispatchEvent(new PopStateEvent('popstate')) }

function DashboardPage({ profileMode = false }) {
  const [profile, setProfile] = useState(null)
  const [mobileNumber, setMobileNumber] = useState('')
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  useEffect(() => {
    async function loadProfile() {
      const response = await fetch('/api/dashboard/')
      const data = await response.json().catch(() => ({}))
      if (!response.ok) return showToast(data.message || 'Unable to load the dashboard.', 'error')
      setProfile(data.profile); setMobileNumber(data.mobileNumber || '')
      if (!data.profile && !profileMode) navigate('/userprofile', true)
    }
    loadProfile().catch(() => showToast('Unable to load the dashboard.', 'error'))
  }, [profileMode])

  async function logout() {
    setIsLoggingOut(true)
    try { await fetch('/api/logout/', { method: 'POST' }); sessionStorage.clear(); navigate('/login') } catch { showToast('Unable to logout right now.', 'error') } finally { setIsLoggingOut(false) }
  }

  return <div className="app-shell"><AppHeader profile={profile} mobileNumber={mobileNumber} isMenuOpen={isMenuOpen} onOpenMenu={() => setIsMenuOpen(true)} onCloseMenu={() => setIsMenuOpen(false)} onEditProfile={() => navigate('/userprofile')} onLogout={logout} isLoggingOut={isLoggingOut} /><main className="dashboard-page"><section className="dashboard-card dashboard-placeholder"><p className="eyebrow">Dashboard</p><h1>Welcome to NBA Serve</h1><p className="dashboard-copy">Your counter workspace is ready. Use the Menu tab to browse food items and take an order.</p></section></main><AppFooter /></div>
}

export default DashboardPage
