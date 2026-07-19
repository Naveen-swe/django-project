import { useEffect, useState } from 'react'
import AppFooter from '../../components/AppFooter/AppFooter'
import AppHeader from '../../components/AppHeader/AppHeader'
import { showToast } from '../../utils/toast'
import './MenuPage.css'

const menu = {
  Tiffins: [['Masala Dosa', 70, '🥞'], ['Idli Vada', 60, '🍘'], ['Poori Bhaji', 75, '🫓']],
  'Veg meals': [['Veg Thali', 120, '🍱'], ['Paneer Rice Bowl', 130, '🍛'], ['Curd Rice', 65, '🍚']],
  'Non-veg': [['Chicken Biryani', 180, '🍗'], ['Chicken Curry Meal', 170, '🍲'], ['Egg Fried Rice', 110, '🍳']],
  Chinese: [['Veg Noodles', 110, '🍜'], ['Chicken Manchurian', 140, '🥡'], ['Fried Rice', 100, '🍚']],
  Beverages: [['Masala Chai', 20, '☕'], ['Filter Coffee', 35, '🥤'], ['Cold Coffee', 70, '🧋']],
  Juices: [['Fresh Lime', 50, '🍋'], ['Orange Juice', 70, '🍊'], ['Watermelon Juice', 65, '🍉']],
  Milkshakes: [['Chocolate Shake', 90, '🥤'], ['Oreo Shake', 100, '🥛'], ['Mango Shake', 95, '🥭']],
}

function navigate(path) { window.history.pushState({}, '', path); window.dispatchEvent(new PopStateEvent('popstate')) }
function MenuPage() {
  const [profile, setProfile] = useState(null); const [mobileNumber, setMobileNumber] = useState(''); const [isMenuOpen, setIsMenuOpen] = useState(false); const [isLoggingOut, setIsLoggingOut] = useState(false)
  useEffect(() => { fetch('/api/dashboard/').then((response) => response.json()).then((data) => { setProfile(data.profile); setMobileNumber(data.mobileNumber || '') }).catch(() => showToast('Unable to load menu.', 'error')) }, [])
  async function logout() { setIsLoggingOut(true); try { await fetch('/api/logout/', { method: 'POST' }); sessionStorage.clear(); navigate('/login') } finally { setIsLoggingOut(false) } }
  function scrollToCategory(category) { document.getElementById(category)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
  return <div className="app-shell"><AppHeader profile={profile} mobileNumber={mobileNumber} isMenuOpen={isMenuOpen} onOpenMenu={() => setIsMenuOpen(true)} onCloseMenu={() => setIsMenuOpen(false)} onEditProfile={() => navigate('/userprofile')} onLogout={logout} isLoggingOut={isLoggingOut} /><main className="menu-page"><div className="menu-page-heading"><p className="eyebrow">COUNTER MENU</p><h1>Select items for an order</h1><p>Choose a category, then scroll through its available items.</p></div><nav className="menu-category-filter" aria-label="Menu categories">{Object.entries(menu).map(([category, items]) => <button type="button" onClick={() => scrollToCategory(category)} key={category}><span>{items[0][2]}</span>{category}</button>)}</nav><div className="menu-sections">{Object.entries(menu).map(([category, items]) => <section className="menu-category-section" id={category} key={category}><div className="menu-section-heading"><h2>{category}</h2><span>{items.length} items</span></div><div className="menu-item-cards">{items.map(([name, price, icon]) => <article className="menu-card" key={name}><div className="menu-card-icon">{icon}</div><h3>{name}</h3><p>Freshly prepared</p><strong>₹{price}</strong><button type="button" onClick={() => showToast(`${name} selected for the order.`, 'success')}>Select item</button></article>)}</div></section>)}</div></main><AppFooter /></div>
}
export default MenuPage
