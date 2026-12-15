import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AlertTriangle, ExternalLink, Search, ShieldCheck, X } from 'lucide-react'
import SignInPanel from '../components/SignInPanel'
import { useAuth } from '../contexts/AuthContext'
import type {
  DDInterDrug,
  DDInterInteraction,
  DDInterMedicationCheck,
  DDInterRelease,
  DDInterSelectedCheck,
} from '../types/ddinter'

const apiBase = import.meta.env.VITE_API_BASE_URL ?? ''

async function request<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBase}/api/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  })
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { detail?: string } | null
    throw new Error(body?.detail ?? `The request failed (${response.status}).`)
  }
  return response.json() as Promise<T>
}

export default function InteractionsPage() {
  const { session, loading: authLoading, configured } = useAuth()
  const [release, setRelease] = useState<DDInterRelease | null>(null)
  const [medicationCheck, setMedicationCheck] = useState<DDInterMedicationCheck | null>(null)
  const [query, setQuery] = useState('')
  const [matches, setMatches] = useState<DDInterDrug[]>([])
  const [selected, setSelected] = useState<DDInterDrug[]>([])
  const [selectedCheck, setSelectedCheck] = useState<DDInterSelectedCheck | null>(null)
  const [loading, setLoading] = useState(false)
  const [searching, setSearching] = useState(false)
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState('')

  const loadData = useCallback(async () => {
    if (!session?.access_token) return
    setLoading(true)
    setError('')
    try {
      const [source, current] = await Promise.all([
        request<DDInterRelease>('/interactions/status', session.access_token),
        request<DDInterMedicationCheck>('/interactions/my-medications', session.access_token),
      ])
      setRelease(source)
      setMedicationCheck(current)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load DDInter data.')
    } finally {
      setLoading(false)
    }
  }, [session?.access_token])

  useEffect(() => { void loadData() }, [loadData])

  async function searchDrugs(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!session?.access_token || query.trim().length < 2) return
    setSearching(true)
    setError('')
    try {
      const results = await request<DDInterDrug[]>(
        `/interactions/drugs?query=${encodeURIComponent(query.trim())}`,
        session.access_token,
      )
      setMatches(results)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not search DDInter drugs.')
    } finally {
      setSearching(false)
    }
  }

  function addDrug(drug: DDInterDrug) {
    if (selected.length >= 5 || selected.some((item) => item.ddinter_id === drug.ddinter_id)) return
    setSelected([...selected, drug])
    setSelectedCheck(null)
  }

  function removeDrug(drugId: string) {
    setSelected(selected.filter((item) => item.ddinter_id !== drugId))
    setSelectedCheck(null)
  }

  async function checkSelectedDrugs() {
    if (!session?.access_token || selected.length < 2) return
    setChecking(true)
    setError('')
    try {
      const result = await request<DDInterSelectedCheck>('/interactions/check', session.access_token, {
        method: 'POST',
        body: JSON.stringify({ ddinter_ids: selected.map((drug) => drug.ddinter_id) }),
      })
      setSelectedCheck(result)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not check these medications.')
    } finally {
      setChecking(false)
    }
  }

  if (!configured) return <><InteractionHeading /><div className="profile-alert setup-alert"><AlertTriangle size={20} /><span>Sign-in needs local setup before private medication checks can be used.</span></div></>
  if (authLoading) return <><InteractionHeading /><div className="profile-loading">Checking your sign-in…</div></>
  if (!session) return <><InteractionHeading /><SignInPanel /></>

  const currentInteractions = medicationCheck?.interactions ?? []
  return <>
    <InteractionHeading />
    {error && <div className="profile-alert error-alert" role="alert"><AlertTriangle size={18} /><span>{error}</span></div>}
    {release && <section className="ddinter-source-banner">
      <div className="ddinter-source-icon"><ShieldCheck size={19} /></div>
      <div className="ddinter-source-copy">
        <strong>{release.source_version} · Partial export</strong>
        <span>{release.unique_interaction_count.toLocaleString()} distinct pairs from categories {release.included_categories.join(', ')}. The downloadable export does not include mechanisms, management guidance, or citations.</span>
        <a href={release.download_page} target="_blank" rel="noreferrer">DDInter source and license <ExternalLink size={13} /></a>
      </div>
      <span className="ddinter-source-count">{release.unique_drug_count.toLocaleString()} drugs</span>
    </section>}

    {loading ? <div className="profile-loading">Loading your current medications…</div> : medicationCheck && <section className="interaction-section">
      <div className="section-heading"><div><h2>Check your current medications</h2><p>Only active medications with an exact DDInter generic-name match are checked.</p></div><span className="phase-tag">{medicationCheck.matched_medications.length} matched</span></div>
      {medicationCheck.matched_medications.length === 0 && medicationCheck.unmatched_medications.length === 0
        ? <div className="interaction-empty">No current medications to check yet. Add your medication list first, or use the search below to check a combination.</div>
        : <>
          {medicationCheck.matched_medications.length > 0 && <div className="interaction-matched-list">{medicationCheck.matched_medications.map((item) => <span key={item.medication_id}>{item.medication_name}<small>Matched: {item.matched_name}</small></span>)}</div>}
          {medicationCheck.unmatched_medications.length > 0 && <div className="interaction-unmatched"><strong>Could not match these names automatically</strong><p>Search for the generic names below to select a DDInter entry. Brand names and formulation text may need manual matching.</p>{medicationCheck.unmatched_medications.map((item) => <span key={item.medication_id}>{item.medication_name}</span>)}</div>}
          {medicationCheck.matched_medications.length >= 2 && <InteractionResults interactions={currentInteractions} emptyMessage="No interaction was found for the exact matched pair(s) in this partial export. This does not mean the combination is safe." />}
          {medicationCheck.matched_medications.length < 2 && <p className="interaction-inline-note">At least two exact matches are needed to check combinations.</p>}
        </>}
    </section>}

    <section className="interaction-section interaction-search-card">
      <div className="section-heading"><div><h2>Check selected DDInter drugs</h2><p>Search the imported generic names and select two to five entries.</p></div></div>
      <form className="ddinter-search-form" onSubmit={(event) => void searchDrugs(event)}>
        <label htmlFor="ddinter-drug-query">Generic drug name</label>
        <div><input id="ddinter-drug-query" minLength={2} maxLength={100} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a generic name" /><button type="submit" className="primary-button compact-button" disabled={searching || query.trim().length < 2}>{searching ? 'Searching…' : 'Search'} <Search size={15} /></button></div>
      </form>
      {matches.length > 0 && <div className="ddinter-search-results" aria-label="DDInter drug results">{matches.map((drug) => {
        const isSelected = selected.some((item) => item.ddinter_id === drug.ddinter_id)
        return <button type="button" key={drug.ddinter_id} disabled={isSelected || selected.length >= 5} onClick={() => addDrug(drug)}><span><strong>{drug.generic_name}</strong><small>{drug.ddinter_id}</small></span><span>{isSelected ? 'Selected' : 'Add'}</span></button>
      })}{matches.length === 0 && <span>No matches found.</span>}</div>}
      {selected.length > 0 && <div className="ddinter-selected"><div className="ddinter-chip-list">{selected.map((drug) => <span className="ddinter-chip" key={drug.ddinter_id}>{drug.generic_name}<button type="button" aria-label={`Remove ${drug.generic_name}`} onClick={() => removeDrug(drug.ddinter_id)}><X size={13} /></button></span>)}</div><button type="button" className="primary-button compact-button" disabled={checking || selected.length < 2} onClick={() => void checkSelectedDrugs()}>{checking ? 'Checking…' : `Check ${selected.length} drugs`}</button></div>}
      {selectedCheck && <InteractionResults interactions={selectedCheck.interactions} emptyMessage="No listed interaction was found for this combination in the partial export. This does not mean it is safe." />}
    </section>

    <p className="profile-safety-note"><AlertTriangle size={15} /> DDInter is incomplete and can contain errors. A missing result does not mean a combination is safe. This tool does not determine how a combination will affect an individual; ask a clinician or pharmacist before making medication decisions.</p>
  </>
}

function InteractionHeading() {
  return <div className="page-heading"><p className="page-eyebrow">Phase 9 · DDInter drug interactions</p><h1>Medication interaction checker</h1><p>Review DDInter entries for your current medication list or a selected combination.</p></div>
}

function InteractionResults({ interactions, emptyMessage }: { interactions: DDInterInteraction[]; emptyMessage: string }) {
  if (interactions.length === 0) return <div className="interaction-empty interaction-result-empty">{emptyMessage}</div>
  return <div className="interaction-result-list">{interactions.map((item) => <article className="interaction-result-card" key={`${item.ddinter_id_a}-${item.ddinter_id_b}`}>
    <div className="interaction-result-heading"><h3>{item.drug_a_name} <span>+</span> {item.drug_b_name}</h3><span className={`interaction-severity severity-${item.severity.toLowerCase()}`}>{item.severity}</span></div>
    {item.description && <p>{item.description}</p>}
    {(item.mechanism_description || item.management_recommendation || item.source_references.length > 0)
      ? <div className="interaction-evidence">
        {item.mechanism_description && <p><strong>Mechanism:</strong> {item.mechanism_description}</p>}
        {item.management_recommendation && <p><strong>Management in source:</strong> {item.management_recommendation}</p>}
        {item.source_references.length > 0 && <p><strong>References:</strong> {item.source_references.map(String).join('; ')}</p>}
      </div>
      : <p className="interaction-data-limit">The downloaded row provides a risk level only; it has no mechanism, management guidance, or citation fields.</p>}
  </article>)}</div>
}
