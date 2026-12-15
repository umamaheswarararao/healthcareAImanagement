import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight, CalendarDays, CircleAlert, LogOut, Plus, Save, ShieldCheck, Trash2, UserRound } from 'lucide-react'
import { Link } from 'react-router'
import type { HealthCondition, Profile } from '../types/profile'
import SignInPanel from '../components/SignInPanel'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'

const apiBase = import.meta.env.VITE_API_BASE_URL ?? ''

async function request<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBase}/api/v1${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...init?.headers,
    },
  })
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { detail?: string } | null
    throw new Error(body?.detail ?? `The request failed (${response.status}).`)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export default function ProfilePage() {
  const { session, loading: authLoading, configured } = useAuth()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [conditions, setConditions] = useState<HealthCondition[]>([])
  const [loading, setLoading] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingCondition, setSavingCondition] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [conditionName, setConditionName] = useState('')
  const [conditionStatus, setConditionStatus] = useState<'active' | 'resolved' | 'historical'>('active')
  const [diagnosedOn, setDiagnosedOn] = useState('')
  const [conditionNotes, setConditionNotes] = useState('')

  useEffect(() => {
    if (!session?.access_token) return
    let active = true
    setLoading(true)
    setError('')
    Promise.all([
      request<Profile>('/profile/me', session.access_token),
      request<HealthCondition[]>('/health-conditions', session.access_token),
    ]).then(([profileData, conditionData]) => {
      if (!active) return
      setProfile(profileData)
      setConditions(conditionData)
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'Could not load your profile.')
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [session?.access_token])

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!session?.access_token || !profile) return
    setSavingProfile(true)
    setError('')
    setNotice('')
    try {
      const saved = await request<Profile>('/profile/me', session.access_token, {
        method: 'PUT',
        body: JSON.stringify({
          display_name: profile.display_name || null,
          date_of_birth: profile.date_of_birth || null,
          timezone: profile.timezone,
        }),
      })
      setProfile(saved)
      setNotice('Your profile has been saved.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save your profile.')
    } finally {
      setSavingProfile(false)
    }
  }

  async function addCondition(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!session?.access_token) return
    setSavingCondition(true)
    setError('')
    setNotice('')
    try {
      const created = await request<HealthCondition>('/health-conditions', session.access_token, {
        method: 'POST',
        body: JSON.stringify({
          name: conditionName,
          status: conditionStatus,
          diagnosed_on: diagnosedOn || null,
          notes: conditionNotes || null,
        }),
      })
      setConditions((current) => [created, ...current])
      setConditionName('')
      setDiagnosedOn('')
      setConditionNotes('')
      setConditionStatus('active')
      setNotice('Health information added to your private profile.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not add this health information.')
    } finally {
      setSavingCondition(false)
    }
  }

  async function removeCondition(conditionId: string) {
    if (!session?.access_token || !window.confirm('Remove this item from your profile?')) return
    setError('')
    try {
      await request<void>(`/health-conditions/${conditionId}`, session.access_token, { method: 'DELETE' })
      setConditions((current) => current.filter((condition) => condition.id !== conditionId))
      setNotice('Health information removed.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not remove this health information.')
    }
  }

  if (!configured) {
    return (
      <>
        <ProfileHeading />
        <div className="profile-alert setup-alert"><CircleAlert size={20} /><div><strong>Supabase sign-in needs local setup</strong><p>Copy the project `.env.example` to `.env` and add the Supabase URL and publishable key. The backend also needs its own `backend/.env` with those values and the PostgreSQL connection string. Never put a secret key in the browser.</p></div></div>
      </>
    )
  }

  if (authLoading) return <><ProfileHeading /><div className="profile-loading">Checking your sign-in…</div></>

  if (!session) return <><ProfileHeading /><SignInPanel /></>

  return (
    <>
      <ProfileHeading />
      <div className="signed-in-row">
        <span><ShieldCheck size={15} /> Signed in as <strong>{session.user.email}</strong></span>
        <button type="button" className="quiet-button" onClick={() => void supabase?.auth.signOut()}><LogOut size={14} /> Sign out</button>
      </div>
      {error && <div className="profile-alert error-alert" role="alert"><CircleAlert size={18} /><span>{error}</span></div>}
      {notice && <div className="profile-alert success-alert" role="status"><ShieldCheck size={18} /><span>{notice}</span></div>}

      {loading ? <div className="profile-loading">Loading your private profile…</div> : profile && (
        <>
          <form className="profile-form-card" onSubmit={saveProfile}>
            <div className="form-card-heading"><span className="profile-section-icon"><UserRound size={18} /></span><div><h2>Personal profile</h2><p>Only enter details you want to keep here. Date of birth is optional.</p></div></div>
            <div className="profile-fields">
              <label>Display name <span className="optional-label">Optional</span><input type="text" maxLength={120} value={profile.display_name ?? ''} onChange={(event) => setProfile({ ...profile, display_name: event.target.value })} placeholder="How should we address you?" /></label>
              <label>Date of birth <span className="optional-label">Optional</span><span className="date-input"><CalendarDays size={15} /><input type="date" value={profile.date_of_birth ?? ''} onChange={(event) => setProfile({ ...profile, date_of_birth: event.target.value || null })} /></span></label>
              <label>Time zone<input type="text" required maxLength={64} value={profile.timezone} onChange={(event) => setProfile({ ...profile, timezone: event.target.value })} placeholder="e.g. Asia/Kolkata" /><small>Used for local times in reminders and reports.</small></label>
            </div>
            <div className="form-card-footer"><span>{profile.profile_exists ? 'Profile saved' : 'Your profile has not been saved yet'}</span><button className="primary-button compact-button" type="submit" disabled={savingProfile}>{savingProfile ? 'Saving…' : 'Save profile'} <Save size={15} /></button></div>
          </form>

          <section className="profile-form-card conditions-card">
            <div className="form-card-heading"><span className="profile-section-icon conditions-icon"><ShieldCheck size={18} /></span><div><h2>Health information</h2><p>Add information you want to keep with your profile. This does not provide a diagnosis.</p></div></div>
            <form className="condition-form" onSubmit={addCondition}>
              <label>Condition or health note<input type="text" maxLength={200} required value={conditionName} onChange={(event) => setConditionName(event.target.value)} placeholder="Enter a condition name" /></label>
              <div className="condition-fields-row">
                <label>Status<select value={conditionStatus} onChange={(event) => setConditionStatus(event.target.value as typeof conditionStatus)}><option value="active">Current</option><option value="resolved">Resolved</option><option value="historical">Historical</option></select></label>
                <label>Diagnosed on <span className="optional-label">Optional</span><input type="date" value={diagnosedOn} onChange={(event) => setDiagnosedOn(event.target.value)} /></label>
              </div>
              <label>Notes <span className="optional-label">Optional</span><textarea maxLength={2000} rows={3} value={conditionNotes} onChange={(event) => setConditionNotes(event.target.value)} placeholder="Add only details that are useful to you" /></label>
              <div className="condition-submit-row"><span><ShieldCheck size={14} /> Only you can access these records.</span><button className="primary-button compact-button" type="submit" disabled={savingCondition}>{savingCondition ? 'Adding…' : 'Add health information'} <Plus size={16} /></button></div>
            </form>
            <div className="condition-list" aria-live="polite">
              {conditions.length === 0 ? <div className="condition-empty">No health information saved yet.</div> : conditions.map((condition) => (
                <article className="condition-row" key={condition.id}>
                  <span className={`condition-status ${condition.status}`}>{condition.status === 'active' ? 'Current' : condition.status}</span>
                  <div><strong>{condition.name}</strong><small>{condition.diagnosed_on ? `Diagnosed ${condition.diagnosed_on}` : 'No date added'}{condition.notes ? ` · ${condition.notes}` : ''}</small></div>
                  <button type="button" className="delete-button" aria-label={`Remove ${condition.name}`} onClick={() => void removeCondition(condition.id)}><Trash2 size={15} /></button>
                </article>
              ))}
            </div>
          </section>
        </>
      )}
      <p className="profile-safety-note"><ShieldCheck size={15} /> Your health details are stored in your private account. Do not use this page for emergencies or as a substitute for medical care.</p>
      <Link to="/" className="back-overview"><ArrowRight size={14} /> Back to overview</Link>
    </>
  )
}

function ProfileHeading() {
  return (
    <div className="page-heading">
      <p className="page-eyebrow">Phase 7 · Personal health</p>
      <h1>Your health profile</h1>
      <p>Choose what you want to keep organized in your private profile.</p>
    </div>
  )
}
