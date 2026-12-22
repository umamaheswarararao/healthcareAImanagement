import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { CalendarDays, CircleAlert, Clock3, Pill, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import type { DoseLog, Medication } from '../types/medication'
import SignInPanel from '../components/SignInPanel'
import { useAuth } from '../contexts/AuthContext'

const apiBase = import.meta.env.VITE_API_BASE_URL ?? ''

async function request<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBase}/api/v1${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...init?.headers },
  })
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { detail?: string } | null
    throw new Error(body?.detail ?? `The request failed (${response.status}).`)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

const emptyForm = {
  name: '', strength: '', dosage_amount: '', dosage_unit: '', route: '', instructions: '',
  prescriber: '', start_date: '', end_date: '', schedule_details: '', local_times: '',
}

export default function MedicationsPage() {
  const { session, loading: authLoading, configured } = useAuth()
  const [medications, setMedications] = useState<Medication[]>([])
  const [logs, setLogs] = useState<DoseLog[]>([])
  const [loading, setLoading] = useState(false)
  const [listLoaded, setListLoaded] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)
  const [historyWarning, setHistoryWarning] = useState('')
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadData = useCallback(async () => {
    if (!session?.access_token) return
    setLoading(true)
    setError('')
    setLoadFailed(false)
    setHistoryWarning('')
    try {
      const medicationRows = await request<Medication[]>('/medications', session.access_token)
      setMedications(medicationRows)
      setListLoaded(true)
      try {
        const doseRows = await request<DoseLog[]>('/medication-dose-logs', session.access_token)
        setLogs(doseRows)
      } catch {
        setHistoryWarning('Dose history could not be loaded. Please try again.')
      }
    } catch (reason) {
      setLoadFailed(true)
      setError(reason instanceof Error ? reason.message : 'Could not load medication records.')
    } finally {
      setLoading(false)
    }
  }, [session?.access_token])

  useEffect(() => { void loadData() }, [loadData])

  async function addMedication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!session?.access_token) return
    setSaving(true)
    setError('')
    setNotice('')
    const times = form.local_times.split(',').map((value) => value.trim()).filter(Boolean)
    if (times.some((value) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(value))) {
      setError('Enter dose times as 24-hour times, separated by commas (for example, 08:00, 20:30).')
      setSaving(false)
      return
    }
    try {
      await request<Medication>('/medications', session.access_token, {
        method: 'POST',
        body: JSON.stringify({
          name: form.name,
          strength: form.strength || null,
          dosage_amount: form.dosage_amount ? Number(form.dosage_amount) : null,
          dosage_unit: form.dosage_unit || null,
          route: form.route || null,
          instructions: form.instructions || null,
          prescriber: form.prescriber || null,
          start_date: form.start_date || null,
          end_date: form.end_date || null,
          schedule_details: form.schedule_details || null,
          local_times: times,
        }),
      })
      setForm(emptyForm)
      setNotice('Medication saved to your private list.')
      await loadData()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save this medication.')
    } finally {
      setSaving(false)
    }
  }

  async function updateStatus(medication: Medication, isActive: boolean) {
    if (!session?.access_token) return
    setError('')
    try {
      await request<Medication>(`/medications/${medication.id}`, session.access_token, {
        method: 'PATCH', body: JSON.stringify({ is_active: isActive }),
      })
      setNotice(isActive ? 'Medication marked as current.' : 'Medication moved to history.')
      await loadData()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update this medication.')
    }
  }

  async function removeMedication(medication: Medication) {
    if (!session?.access_token || !window.confirm(`Permanently remove ${medication.name} and its dose history?`)) return
    setError('')
    try {
      await request<void>(`/medications/${medication.id}`, session.access_token, { method: 'DELETE' })
      setNotice('Medication and its dose history were removed.')
      await loadData()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not remove this medication.')
    }
  }

  async function recordDose(medication: Medication, status: DoseLog['status']) {
    if (!session?.access_token) return
    setError('')
    try {
      await request<DoseLog>(`/medications/${medication.id}/dose-logs`, session.access_token, {
        method: 'POST',
        body: JSON.stringify({
          scheduled_for: new Date().toISOString(),
          status,
          schedule_id: medication.schedule_id,
        }),
      })
      setNotice(`Dose marked ${status}.`)
      await loadData()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not record this dose.')
    }
  }

  if (!configured) return <><MedicationHeading /><div className="profile-alert setup-alert"><CircleAlert size={20} /><div><strong>Sign-in needs local setup</strong><p>Add your Supabase URL and publishable key to the app settings before using private medication records.</p></div></div></>
  if (authLoading) return <><MedicationHeading /><div className="profile-loading">Checking your sign-in…</div></>
  if (!session) return <><MedicationHeading /><SignInPanel /></>

  const active = medications.filter((item) => item.is_active)
  const history = medications.filter((item) => !item.is_active)
  return <>
    <MedicationHeading />
    {error && <div className="profile-alert error-alert" role="alert"><CircleAlert size={18} /><span>{error}</span></div>}
    {historyWarning && <div className="profile-alert error-alert" role="alert"><CircleAlert size={18} /><span>{historyWarning}</span></div>}
    {(loadFailed || historyWarning) && <button type="button" className="medication-history-button" onClick={() => void loadData()}>Retry loading records</button>}
    {notice && <div className="profile-alert success-alert" role="status"><ShieldCheck size={18} /><span>{notice}</span></div>}

    <section className="medication-list-section">
      <div className="section-heading"><div><h2>Current medications</h2><p>Your list is private to your account.</p></div><span className="phase-tag">{active.length} current</span></div>
      {loading ? <div className="profile-loading">Loading your medication list…</div> : loadFailed || !listLoaded ? <div className="condition-empty">Medication list could not be loaded.</div> : active.length === 0 ? <div className="condition-empty">No medications added yet.</div> : <div className="medication-grid">{active.map((item) => {
        const todayLogs = logs.filter((log) => log.medication_id === item.id && new Date(log.scheduled_for).toDateString() === new Date().toDateString())
        return <article className="medication-card" key={item.id}>
          <div className="medication-card-heading"><span className="profile-section-icon"><Pill size={18} /></span><div><h3>{item.name}</h3><p>{[item.strength, item.dosage_amount && `${item.dosage_amount} ${item.dosage_unit ?? ''}`.trim(), item.route].filter(Boolean).join(' · ') || 'Dose details not added'}</p></div><button type="button" className="delete-button" aria-label={`Remove ${item.name}`} onClick={() => void removeMedication(item)}><Trash2 size={15} /></button></div>
          <div className="medication-meta">{item.schedule_details && <span><CalendarDays size={14} />{item.schedule_details}</span>}{item.local_times.length > 0 && <span><Clock3 size={14} />{item.local_times.map((time) => time.slice(0, 5)).join(', ')}</span>}</div>
          {item.instructions && <p className="medication-instructions">{item.instructions}</p>}
          <div className="dose-actions"><span>{todayLogs.length} dose {todayLogs.length === 1 ? 'entry' : 'entries'} today</span><div><button type="button" onClick={() => void recordDose(item, 'taken')}>Taken</button><button type="button" onClick={() => void recordDose(item, 'missed')}>Missed</button><button type="button" onClick={() => void recordDose(item, 'skipped')}>Skipped</button></div></div>
          <button type="button" className="medication-history-button" onClick={() => void updateStatus(item, false)}>Move to history</button>
        </article>
      })}</div>}
    </section>

    <section className="profile-form-card medication-add-card">
      <div className="form-card-heading"><span className="profile-section-icon"><Plus size={18} /></span><div><h2>Add a medication</h2><p>Enter the details from your prescription or packaging. This app does not recommend doses.</p></div></div>
      <form className="medication-form" onSubmit={addMedication}>
        <label>Medication name<input required maxLength={200} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Name on the package" /></label>
        <div className="medication-form-row"><label>Strength<input maxLength={100} value={form.strength} onChange={(event) => setForm({ ...form, strength: event.target.value })} placeholder="e.g. 10 mg" /></label><label>Dose amount<input type="number" min="0.001" step="0.001" value={form.dosage_amount} onChange={(event) => setForm({ ...form, dosage_amount: event.target.value })} placeholder="Optional" /></label><label>Dose unit<input maxLength={40} value={form.dosage_unit} onChange={(event) => setForm({ ...form, dosage_unit: event.target.value })} placeholder="e.g. tablet" /></label></div>
        <div className="medication-form-row"><label>Route<input maxLength={80} value={form.route} onChange={(event) => setForm({ ...form, route: event.target.value })} placeholder="e.g. oral" /></label><label>Prescriber<input maxLength={160} value={form.prescriber} onChange={(event) => setForm({ ...form, prescriber: event.target.value })} placeholder="Optional" /></label></div>
        <label>Schedule details<input maxLength={500} value={form.schedule_details} onChange={(event) => setForm({ ...form, schedule_details: event.target.value })} placeholder="e.g. Once daily, as prescribed" /></label>
        <label>Dose times <span className="optional-label">Optional · 24-hour format</span><input value={form.local_times} onChange={(event) => setForm({ ...form, local_times: event.target.value })} placeholder="08:00, 20:30" /></label>
        <div className="medication-form-row"><label>Start date<input type="date" value={form.start_date} onChange={(event) => setForm({ ...form, start_date: event.target.value })} /></label><label>End date<input type="date" value={form.end_date} min={form.start_date || undefined} onChange={(event) => setForm({ ...form, end_date: event.target.value })} /></label></div>
        <label>Instructions or notes <span className="optional-label">Optional</span><textarea rows={3} maxLength={2000} value={form.instructions} onChange={(event) => setForm({ ...form, instructions: event.target.value })} placeholder="Only record instructions you received from your clinician or pharmacist" /></label>
        <div className="condition-submit-row"><span><ShieldCheck size={14} /> Stored in your private account.</span><button className="primary-button compact-button" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save medication'} <Plus size={16} /></button></div>
      </form>
    </section>

    {history.length > 0 && <section className="medication-list-section"><div className="section-heading"><div><h2>Medication history</h2><p>Medications you marked as no longer current.</p></div></div><div className="medication-history-list">{history.map((item) => <div className="medication-history-row" key={item.id}><span><Pill size={15} /><strong>{item.name}</strong>{item.strength && <small>{item.strength}</small>}</span><button type="button" onClick={() => void updateStatus(item, true)}>Mark current</button></div>)}</div></section>}
    <p className="profile-safety-note"><ShieldCheck size={15} /> Medication information is for personal organization only. Confirm all medication decisions with your clinician or pharmacist.</p>
  </>
}

function MedicationHeading() {
  return <div className="page-heading"><p className="page-eyebrow">Phase 8 · Medication management</p><h1>Your medications</h1><p>Keep your medication list, schedules, and dose history organized in one private place.</p></div>
}
