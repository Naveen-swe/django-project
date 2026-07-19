import { useEffect, useState } from 'react'
import { showToast } from '../../utils/toast'
import './UserProfilePage.css'

function UserProfilePage() {
  const [form, setForm] = useState({ userName: '', firstName: '', lastName: '', email: '' })
  const [imageFile, setImageFile] = useState(null)
  const [imageUrl, setImageUrl] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const isFormValid = /^[a-z0-9_]{3,50}$/.test(form.userName) && Boolean(form.firstName.trim()) && Boolean(form.lastName.trim()) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)

  useEffect(() => {
    fetch('/api/dashboard/')
      .then((response) => response.json())
      .then((data) => {
        if (!data.profile) return
        setIsEditing(true)
        setForm({ userName: data.profile.userName || '', firstName: data.profile.firstName || '', lastName: data.profile.lastName || '', email: data.profile.email || '' })
        setImageUrl(data.profile.imageUrl || '')
      })
  }, [])

  function update(field, value) { setForm((current) => ({ ...current, [field]: value })) }
  function selectImage(file) {
    if (!file) return
    if (!file.type.startsWith('image/')) return showToast('Please choose an image file.', 'error')
    if (file.size > 5 * 1024 * 1024) return showToast('Profile image must be 5 MB or smaller.', 'error')
    setImageFile(file)
    setImageUrl(URL.createObjectURL(file))
  }

  async function submit(event) {
    event.preventDefault()
    setIsSaving(true)
    try {
      const payload = new FormData()
      Object.entries(form).forEach(([key, value]) => payload.append(key, value))
      if (imageFile) payload.append('profileImage', imageFile)
      const response = await fetch('/api/profile/', { method: 'POST', body: payload })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.message)
      showToast(data.message, 'success')
      window.history.pushState({}, '', '/dashboard')
      window.dispatchEvent(new PopStateEvent('popstate'))
    } catch (error) {
      showToast(error.message || 'Unable to save details.', 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const initials = `${form.firstName[0] || ''}${form.lastName[0] || ''}` || 'NS'
  return <main className="profile-page"><form className="profile-page-card" onSubmit={submit}>{isEditing && <button className="profile-back-button" type="button" onClick={() => { window.history.pushState({}, '', '/dashboard'); window.dispatchEvent(new PopStateEvent('popstate')) }}>← Back to dashboard</button>}<p className="eyebrow">STAFF PROFILE</p><h1>Complete your details</h1><p>These details identify the counter staff member.</p><div className="profile-image-picker"><label className="profile-avatar" htmlFor="profile-image">{imageUrl ? <img src={imageUrl} alt="Profile preview" /> : <span>{initials}</span>}<i>+</i></label><div><strong>Profile photo</strong><p>Upload a clear photo for your staff profile.</p><label className="choose-image-button" htmlFor="profile-image">Choose image</label><input id="profile-image" type="file" accept="image/*" onChange={(event) => selectImage(event.target.files[0])} /></div></div><label>Username<input value={form.userName} onChange={(event) => update('userName', event.target.value.toLowerCase())} pattern="[a-z0-9_]{3,50}" required /></label><label>First name<input value={form.firstName} onChange={(event) => update('firstName', event.target.value)} required /></label><label>Last name<input value={form.lastName} onChange={(event) => update('lastName', event.target.value)} required /></label><label>Email address<input type="email" value={form.email} onChange={(event) => update('email', event.target.value)} required /></label><button disabled={!isFormValid || isSaving}>{isSaving ? 'Saving...' : 'Save and continue'}</button></form></main>
}

export default UserProfilePage
