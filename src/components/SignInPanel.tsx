import { useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function SignInPanel() {
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmationPending, setConfirmationPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true)
    setMessage('')
    const result = mode === 'sign-in'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } })
    setBusy(false)

    if (result.error) {
      setMessage(result.error.message)
      if (mode === 'sign-in' && result.error.message.toLowerCase().includes('confirm')) {
        setConfirmationPending(true)
      }
      return
    }
    if (mode === 'sign-up' && !result.data.session) {
      setConfirmationPending(true)
      setMessage('Check your email for the confirmation link, then return here to sign in.')
    }
  }

  async function resendConfirmation() {
    if (!supabase) return
    setBusy(true)
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: window.location.origin },
    })
    setBusy(false)
    setMessage(error ? error.message : 'A fresh confirmation link was sent. Use the newest email and open it only once.')
  }

  return (
    <section className="auth-card" aria-labelledby="auth-title">
      <div className="auth-icon"><LockKeyhole size={22} /></div>
      <p className="page-eyebrow">PRIVATE PROFILE</p>
      <h2 id="auth-title">{mode === 'sign-in' ? 'Sign in to your account' : 'Create your account'}</h2>
      <p className="auth-intro">Your profile and health information are available only after you sign in.</p>
      <form className="auth-form" onSubmit={submit}>
        <label>Email address
          <span className="input-wrap"><Mail size={16} /><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></span>
        </label>
        <label>Password
          <span className="input-wrap"><LockKeyhole size={16} /><input type="password" autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} /></span>
        </label>
        {message && <p className="form-message" role="status">{message}</p>}
        <button className="primary-button" type="submit" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'sign-in' ? 'Sign in' : 'Create account'} <ArrowRight size={16} />
        </button>
      </form>
      {(mode === 'sign-in' || confirmationPending) && <button className="auth-resend-button" type="button" disabled={busy || !email} onClick={() => void resendConfirmation()}>{busy ? 'Sending…' : 'Resend confirmation email'}</button>}
      <button className="auth-mode-toggle" type="button" onClick={() => { setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in'); setMessage(''); setConfirmationPending(false) }}>
        {mode === 'sign-in' ? 'New here? Create an account' : 'Already have an account? Sign in'}
      </button>
      <p className="auth-safety"><ShieldCheck size={14} /> Sign-in is handled by Supabase Auth. This app never stores your password.</p>
    </section>
  )
}
