import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { getApiBaseUrl, login, logout, restoreSession, setSessionExpiredHandler, type JwtClaims } from './api'
import { BrandLogo } from './brand'
import GarageOnboarding from './GarageOnboarding'
import { LogIn, ShieldCheck } from 'lucide-react'

export default function AuthGate({ children }: { children: (session: JwtClaims, onLogout: () => Promise<void>) => React.ReactNode }) {
  const [session, setSession] = useState<JwtClaims | null>(null)
  const [loading, setLoading] = useState(true)
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    setSessionExpiredHandler(() => setSession(null))
    restoreSession().then(setSession).catch(() => setSession(null)).finally(() => setLoading(false))
    return () => setSessionExpiredHandler(null)
  }, [])
  async function submit(event: FormEvent) {
    event.preventDefault(); setError(''); setSubmitting(true)
    try { setSession(await login(identifier.trim(), password)); setPassword('') }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to sign in') }
    finally { setSubmitting(false) }
  }
  async function signOut() { await logout(); setSession(null) }

  if (loading) return <div className="auth-screen"><div className="auth-card"><BrandLogo/><p>Restoring secure session…</p></div></div>
  if (!session) return <div className="auth-screen"><form className="auth-card" onSubmit={submit}>
    <BrandLogo/><div className="auth-heading"><span className="auth-icon"><ShieldCheck size={20}/></span><h1>Welcome back</h1><p>Sign in to manage your garage operations.</p></div>
    {!getApiBaseUrl() && <div className="auth-error">API URL is not configured. Add VITE_API_BASE_URL to .env.local.</div>}
    <label>Phone or email<input autoComplete="username" value={identifier} onChange={e => setIdentifier(e.target.value)} placeholder="Enter phone or email" required/></label>
    <label>Password<input autoComplete="current-password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" required/></label>
    {error && <div className="auth-error">{error}</div>}
    <button className="button button-primary auth-submit" disabled={submitting || !getApiBaseUrl()}><LogIn size={17}/>{submitting ? 'Signing in…' : 'Sign in'}</button>
    <small className="auth-security">Secure sign-in · Refresh token stored in an HttpOnly cookie</small>
    <button className="onboarding-link" type="button" onClick={() => setSession({ sub: '', roles: [], garageIds: [] })}>New to GaragePilot? Create an account</button>
  </form></div>
  if (!(session.garageIds?.length)) return <GarageOnboarding session={session} onSessionReady={setSession} onLogout={signOut}/>
  return <>{children(session, signOut)}</>
}
