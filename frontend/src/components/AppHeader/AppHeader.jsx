import nbaServeLogo from '../../assets/nba-serve-logo.svg'
import './AppHeader.css'

function AppHeader({ profile, mobileNumber, isMenuOpen, onOpenMenu, onCloseMenu, onEditProfile, onLogout, isLoggingOut }) {
  const initials = `${profile?.firstName?.[0] || ''}${profile?.lastName?.[0] || ''}` || 'U'
  const isDashboard = window.location.pathname.replace(/\/+$/, '') === '/dashboard'
  const isMenu = window.location.pathname.replace(/\/+$/, '') === '/menu'

  return (
    <header className="app-header">
      <a className="company-brand" href="/dashboard" aria-label="NBA Serve dashboard">
        <img src={nbaServeLogo} alt="" />
        <span>NBA SERVE</span>
      </a>
      <nav className="app-navigation" aria-label="Main navigation">
        <a className={isDashboard ? 'active' : ''} href="/dashboard">Dashboard</a>
        <a className={isMenu ? 'active' : ''} href="/menu">Menu</a>
      </nav>
      <div className="header-actions">
        <button className="header-icon-button" type="button" aria-label="Notifications" title="Notifications">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>
        </button>
        <div className="user-menu-wrap" onMouseEnter={onOpenMenu} onMouseLeave={onCloseMenu}>
          <button className="profile-trigger" type="button" onFocus={onOpenMenu} onBlur={onCloseMenu} aria-expanded={isMenuOpen} aria-label="User details">
            {profile?.imageUrl ? <img src={profile.imageUrl} alt="" /> : <span>{initials}</span>}
          </button>
          {isMenuOpen && (
            <div className="user-popover" role="dialog" aria-label="User details">
              <div className="popover-user">
                {profile?.imageUrl ? <img src={profile.imageUrl} alt="" /> : <span>{initials}</span>}
                <div><strong>{profile ? `${profile.firstName} ${profile.lastName}` : 'New user'}</strong><small>{mobileNumber}</small></div>
              </div>
              <p>{profile?.email || 'Add your email address'}</p>
              <button type="button" onClick={onEditProfile}>Edit details</button>
            </div>
          )}
        </div>
        <button className="header-icon-button" type="button" onClick={onLogout} disabled={isLoggingOut} aria-label="Logout" title="Logout">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3M14 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /></svg>
        </button>
      </div>
    </header>
  )
}

export default AppHeader
