import { useEffect, useState } from 'react'
import AppFooter from '../../components/AppFooter/AppFooter'
import nbaServeLogo from '../../assets/nba-serve-logo.svg'
import { showToast } from '../../utils/toast'
import './LoginPage.css'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

const menuCategories = ['Beverages', 'Tiffins', 'Veg meals', 'Non-veg', 'Chinese', 'Juices', 'Milkshakes']

async function postToApi(path, body) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error('Unable to connect to the login server. Please try again.')
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || 'Please try again.')
  return data
}

function LoginPage() {
  const [mobileNumber, setMobileNumber] = useState('')
  const [otp, setOtp] = useState('')
  const [isRequestingOtp, setIsRequestingOtp] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [resendSeconds, setResendSeconds] = useState(0)
  const isMobileValid = mobileNumber.length === 10
  const isOtpValid = otp.length === 6

  useEffect(() => {
    if (resendSeconds <= 0) return undefined

    const timer = window.setTimeout(() => setResendSeconds((seconds) => seconds - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [resendSeconds])

  async function handleGetOtp() {
    if (mobileNumber.replace(/\D/g, '').length !== 10) {
      showToast('Enter a valid 10-digit mobile number.', 'error')
      return
    }

    setIsRequestingOtp(true)
    try {
      const data = await postToApi('/getotp/', { mobileNumber })
      setOtp('')
      setResendSeconds(data.expiresInSeconds || 30)
      showToast(data.message, 'success')
    } catch (error) {
      showToast(error.message || 'Unable to send the OTP.', 'error')
    } finally {
      setIsRequestingOtp(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (mobileNumber.replace(/\D/g, '').length !== 10 || otp.length !== 6) {
      showToast('Enter a valid mobile number and 6-digit OTP.', 'error')
      return
    }

    setIsSubmitting(true)
    try {
      const data = await postToApi('/login/', { mobileNumber, otp })
      sessionStorage.setItem('accessToken', data.accessToken)
      sessionStorage.setItem('mobileNumber', mobileNumber)
      showToast(data.message, 'success')
      window.history.pushState({}, '', data.profileComplete ? '/dashboard' : '/userprofile')
      window.dispatchEvent(new PopStateEvent('popstate'))
    } catch (error) {
      showToast(error.message || 'Unable to login.', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="restaurant-login-page">
      <div className="login-shell">
        <section className="restaurant-showcase" aria-label="Restaurant menu preview">
          <a className="restaurant-brand" href="/login">
            <img src={nbaServeLogo} alt="NBA Serve" />
            <span>NBA SERVE <small>RESTAURANT OPERATIONS</small></span>
          </a>
          <div className="showcase-copy">
            <p className="showcase-kicker">COUNTER ORDERING MADE SIMPLE</p>
            <h1>Serve faster.<br /><em>Keep every table happy.</em></h1>
            <p>A focused workspace for your restaurant team to take orders accurately and keep service moving.</p>
          </div>
          <div className="food-orbit" aria-hidden="true">
            <div className="food-plate">🍛</div><span className="food-spark spark-one">✦</span><span className="food-spark spark-two">✦</span><span className="leaf leaf-one">●</span><span className="leaf leaf-two">●</span>
          </div>
          <div className="category-list">
            {menuCategories.map((category) => <span key={category}>{category}</span>)}
          </div>
        </section>

        <section className="login-card-wrap" aria-labelledby="login-heading">
          <div className="login-card">
            <p className="login-kicker">NBA SERVE STAFF PORTAL</p>
            <h2 id="login-heading">Ready for<br />the next order?</h2>
            <p className="login-intro">Sign in with your registered mobile number to access the counter.</p>
            <form onSubmit={handleSubmit} noValidate>
              <label htmlFor="mobile-number">Mobile number</label>
              <div className="restaurant-phone-field">
                <span>+91</span>
                <input id="mobile-number" type="tel" inputMode="numeric" autoComplete="tel" placeholder="98765 43210" value={mobileNumber} onChange={(event) => setMobileNumber(event.target.value.replace(/\D/g, '').slice(0, 10))} required />
              </div>
              <button className="send-otp-button" type="button" onClick={handleGetOtp} disabled={!isMobileValid || isRequestingOtp || resendSeconds > 0}>{isRequestingOtp ? 'Sending code...' : resendSeconds > 0 ? `Resend OTP in ${resendSeconds}s` : otp ? 'Resend OTP' : 'Send OTP'}</button>
              <div className="otp-field-group">
                <label htmlFor="otp">One-time password</label>
                <input id="otp" className="restaurant-otp-input" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength="6" placeholder="Enter 6-digit OTP" value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, ''))} required />
              </div>
              <button className="restaurant-login-button" type="submit" disabled={!isMobileValid || !isOtpValid || isSubmitting}>{isSubmitting ? 'Signing you in...' : 'Continue to NBA Serve'} <span>→</span></button>
            </form>
            <p className="login-note">By continuing, you agree to receive updates about your order.</p>
          </div>
        </section>
      </div>
      <AppFooter />
    </main>
  )
}

export default LoginPage
