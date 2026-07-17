import { useEffect, useRef, useState } from 'react'
import AppRoutes from './routes/AppRoutes'

function RequestLoader() {
  const [loadingCount, setLoadingCount] = useState(0)
  const navigationTimeoutRef = useRef(null)

  const beginLoading = () => {
    setLoadingCount((count) => count + 1)
  }

  const endLoading = () => {
    setLoadingCount((count) => Math.max(0, count - 1))
  }

  useEffect(() => {
    const originalFetch = window.fetch.bind(window)
    let activeRequests = 0

    const shouldTrackRequest = (url) => {
      if (typeof url !== 'string') {
        return false
      }

      return url.includes('/api')
    }

    window.fetch = async (...args) => {
      const targetUrl = typeof args[0] === 'string' ? args[0] : args[0]?.url || ''
      const shouldTrack = shouldTrackRequest(targetUrl)

      if (shouldTrack) {
        activeRequests += 1
        beginLoading()
      }

      try {
        return await originalFetch(...args)
      } finally {
        if (shouldTrack) {
          activeRequests = Math.max(0, activeRequests - 1)
          if (activeRequests === 0) {
            endLoading()
          }
        }
      }
    }

    const handleAnchorClick = (event) => {
      const anchor = event.target.closest('a')
      if (!anchor) {
        return
      }

      const href = anchor.getAttribute('href')
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) {
        return
      }

      const nextUrl = new URL(href, window.location.href)
      if (nextUrl.origin !== window.location.origin || (anchor.target && anchor.target !== '_self')) {
        return
      }

      if (nextUrl.pathname + nextUrl.search + nextUrl.hash === window.location.pathname + window.location.search + window.location.hash) {
        return
      }

      event.preventDefault()
      beginLoading()

      window.history.pushState({}, '', nextUrl.pathname + nextUrl.search + nextUrl.hash)
      window.dispatchEvent(new PopStateEvent('popstate'))

      if (navigationTimeoutRef.current) {
        window.clearTimeout(navigationTimeoutRef.current)
      }

      navigationTimeoutRef.current = window.setTimeout(() => {
        endLoading()
        navigationTimeoutRef.current = null
      }, 220)
    }

    document.addEventListener('click', handleAnchorClick)

    return () => {
      window.fetch = originalFetch
      document.removeEventListener('click', handleAnchorClick)
      if (navigationTimeoutRef.current) {
        window.clearTimeout(navigationTimeoutRef.current)
      }
    }
  }, [])

  if (loadingCount === 0) {
    return null
  }

  return (
    <div className="request-loader-overlay" aria-live="polite" aria-busy="true">
      <div className="request-loader" />
    </div>
  )
}

function App() {
  return (
    <>
      <RequestLoader />
      <AppRoutes />
    </>
  )
}

export default App
