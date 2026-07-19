import { useEffect, useState } from 'react'
import DashboardPage from '../pages/DashboardPage/DashboardPage'
import LoginPage from '../pages/LoginPage/LoginPage'
import UserProfilePage from '../pages/UserProfilePage/UserProfilePage'
import MenuPage from '../pages/MenuPage/MenuPage'

const routes = {
  '/': LoginPage,
  '/login': LoginPage,
  '/dashboard': DashboardPage,
  '/userprofile': UserProfilePage,
  '/menu': MenuPage,
}

function getCurrentPath() {
  const path = window.location.pathname.replace(/\/+$/, '')
  return path || '/'
}

function AppRoutes() {
  const [path, setPath] = useState(getCurrentPath)
  const isAuthenticated = Boolean(sessionStorage.getItem('accessToken'))
  const Page = routes[path]

  useEffect(() => {
    function handlePopState() {
      setPath(getCurrentPath())
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  if (!Page) {
    return (
      <main className="not-found-page">
        <h1>Page not found</h1>
        <a href="/login">Return to login</a>
      </main>
    )
  }

  if ((path === '/dashboard' || path === '/userprofile' || path === '/menu') && !isAuthenticated) {
    window.history.replaceState({}, '', '/login')
    return <LoginPage />
  }

  if (isAuthenticated && (path === '/' || path === '/login')) {
    window.history.replaceState({}, '', '/dashboard')
    return <DashboardPage />
  }

  return <Page />
}

export default AppRoutes
