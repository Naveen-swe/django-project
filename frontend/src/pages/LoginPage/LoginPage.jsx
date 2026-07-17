import { useState } from 'react'
import djgoLogo from '../../assets/djgo-logo.svg'
import './LoginPage.css'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

async function postToApi(path, body) {
  let response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error(
      'Unable to connect to the login server. Start the Django server in its virtual environment and try again.',
    )
  }

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.message || 'The login server could not complete the request. Please try again.')
  }

  return data
}

function LoginPage() {
  const [mobileNumber, setMobileNumber] = useState('')
  const [otp, setOtp] = useState('')
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')
  const [isRequestingOtp, setIsRequestingOtp] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleGetOtp() {
    if (mobileNumber.replace(/\D/g, '').length < 10) {
      setMessage('Enter a valid mobile number to get an OTP.')
      setMessageType('error')
      return
    }

    setIsRequestingOtp(true)
    setMessage('')

    try {
      const data = await postToApi('/getotp/', { mobileNumber })

      setMessage(data.message)
      setMessageType('success')
    } catch (error) {
      setMessage(error.message || 'Unable to connect to the login server.')
      setMessageType('error')
    } finally {
      setIsRequestingOtp(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (mobileNumber.replace(/\D/g, '').length < 10 || otp.length < 4) {
      setMessage('Enter a valid mobile number and OTP to continue.')
      setMessageType('error')
      return
    }

    setIsSubmitting(true)
    setMessage('')

    try {
      const data = await postToApi('/login/', { mobileNumber, otp })

      sessionStorage.setItem('accessToken', data.accessToken)
      sessionStorage.setItem('mobileNumber', mobileNumber)
      setMessage(data.message)
      setMessageType('success')

      window.history.pushState({}, '', '/dashboard')
      window.dispatchEvent(new PopStateEvent('popstate'))
    } catch (error) {
      setMessage(error.message || 'Unable to connect to the login server.')
      setMessageType('error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-content">
        {/* <a className="brand" href="/" aria-label="DJGO home">
          <img className="brand-mark" src={djgoLogo} alt="" aria-hidden="true" />
          <span>DJGO</span>
        </a> */}

        <section className="login-panel" aria-labelledby="login-heading">
          <div className="panel-heading">
            <div className="panel-heading-title">
              <p className="eyebrow">Welcome back</p>
              <img className="panel-logo" src={djgoLogo} alt="DJGO logo" />
            </div>
            <h1 id="login-heading">Sign in to your account</h1>
            <p>Enter your mobile number and one-time password to continue.</p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="field-group">
              <label htmlFor="mobile-number">Mobile number</label>
              <div className="phone-field">
                <span aria-hidden="true">+91</span>
                <input
                  id="mobile-number"
                  name="mobileNumber"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  placeholder="98765 43210"
                  value={mobileNumber}
                  onChange={(event) => setMobileNumber(event.target.value)}
                  required
                />
              </div>
              <button
                type="button"
                className="get-otp-button"
                onClick={handleGetOtp}
                disabled={isRequestingOtp}
              >
                {isRequestingOtp ? 'Sending OTP...' : 'Get OTP'}
              </button>
            </div>

            <div className="field-group">
              <div className="label-row">
                <label htmlFor="otp">One-time password</label>
              </div>
              <input
                id="otp"
                name="otp"
                className="otp-input"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength="6"
                placeholder="Enter OTP"
                value={otp}
                onChange={(event) => setOtp(event.target.value.replace(/\D/g, ''))}
                required
              />
            </div>

            {message && <p className={`form-message ${messageType}`} role="status">{message}</p>}
            <button className="login-button" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Logging in...' : 'Login'}
            </button>
          </form>
        </section>
      </div>

      <footer>DJGO Co. <span aria-hidden="true">|</span> Version 1.0.0</footer>
    </main>
  )
}

export default LoginPage
