import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight, CheckCircle2, FileUp, MapPin, ShieldCheck } from 'lucide-react'
import { BrandLogo } from './brand'
import {
  createGarageApplication, decodeAccessToken, getApiBaseUrl, listGarageApplications, loginWithGoogle, requestCustomerRegistrationOtp,
  restoreSession, setAccessToken, submitGarageApplicationDocuments, verifyCustomerRegistrationOtp,
  type GarageApplication,
} from './api'
import type { JwtClaims } from './api'

type Props = { session: JwtClaims; onSessionReady: (session: JwtClaims) => void; onLogout: () => Promise<void> }
type Registration = { name: string; phone: string; email: string; password: string }
type GarageDetails = { name: string; phone: string; email: string; addressLine1: string; addressLine2: string; city: string; state: string; pincode: string; latitude: string; longitude: string }
const documentFields = [
  { key: 'garageRegistration', label: 'Garage registration document' },
  { key: 'ownerIdentity', label: 'Owner identity proof' },
  { key: 'addressProof', label: 'Garage address proof' },
  { key: 'taxDocument', label: 'Tax document' },
] as const

export default function GarageOnboarding({ session, onSessionReady, onLogout }: Props) {
  const [step, setStep] = useState<'register'|'verify'|'garage'|'documents'|'status'>(session.customerId ? 'garage' : 'register')
  const [registration, setRegistration] = useState<Registration>({ name: '', phone: '', email: '', password: '' })
  const [registrationId, setRegistrationId] = useState('')
  const [otp, setOtp] = useState('')
  const [garage, setGarage] = useState<GarageDetails>({ name: '', phone: '', email: '', addressLine1: '', addressLine2: '', city: '', state: '', pincode: '', latitude: '', longitude: '' })
  const [application, setApplication] = useState<GarageApplication | null>(null)
  const [files, setFiles] = useState<Record<string, File | null>>({ garageRegistration: null, ownerIdentity: null, addressProof: null, taxDocument: null })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const googleButtonRef = useRef<HTMLDivElement | null>(null)
  const googleCredentialHandlerRef = useRef<(idToken: string) => void>(() => {})

  useEffect(() => {
    if (!session.customerId) return
    listGarageApplications().then(items => {
      if (items.length) {
        setApplication(items[0])
        setStep(items[0].status === 'DRAFT' || items[0].status === 'REJECTED' ? 'documents' : 'status')
      }
    }).catch(() => {})
  }, [session.customerId])

  const handleGoogleCredential = async (idToken: string) => {
    setError(''); setNotice(''); setLoading(true)
    try {
      const claims = await loginWithGoogle(idToken)
      onSessionReady(claims)
      if (claims.customerId) {
        setStep('garage')
        setNotice('Google account verified. Now add your garage details.')
      } else {
        throw new Error('Google sign-in succeeded but the account is missing customer access.')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Google sign-in failed')
    } finally {
      setLoading(false)
    }
  }
  googleCredentialHandlerRef.current = handleGoogleCredential

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
    if (!clientId || step !== 'register') return
    const scriptId = 'google-identity-services'
    const initialize = () => {
      const google = (window as Window & { google?: { accounts?: { id?: {
        initialize: (options: { client_id: string; callback: (response: { credential?: string }) => void }) => void
        renderButton: (element: HTMLElement, options: Record<string, unknown>) => void
      } } } }).google
      if (!google?.accounts?.id || !googleButtonRef.current) return
      google.accounts.id.initialize({
        client_id: clientId,
        callback: response => {
          if (response.credential) googleCredentialHandlerRef.current(response.credential)
        },
      })
      google.accounts.id.renderButton(googleButtonRef.current, {
        type: 'standard', theme: 'outline', size: 'large', text: 'continue_with',
        shape: 'rectangular', width: Math.min(googleButtonRef.current.clientWidth || 360, 400),
        logo_alignment: 'left',
      })
    }
    const existing = document.getElementById(scriptId) as HTMLScriptElement | null
    const loaded = (window as Window & { google?: { accounts?: { id?: unknown } } }).google?.accounts?.id
    if (loaded) { initialize(); return }
    const script = existing || document.createElement('script')
    if (!existing) {
      script.id = scriptId
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.defer = true
      document.head.appendChild(script)
    }
    const failed = () => setError('Google sign-in could not load. Check your connection or use email and password.')
    script.addEventListener('load', initialize)
    script.addEventListener('error', failed)
    return () => {
      script.removeEventListener('load', initialize)
      script.removeEventListener('error', failed)
    }
  }, [step])

  function updateRegistration(key: keyof Registration, value: string) { setRegistration(current => ({ ...current, [key]: value })) }
  function updateGarage(key: keyof GarageDetails, value: string) { setGarage(current => ({ ...current, [key]: value })) }

  async function requestOtp(event: FormEvent) {
    event.preventDefault(); setError(''); setNotice(''); setLoading(true)
    try {
      const result = await requestCustomerRegistrationOtp(registration)
      setRegistrationId(result.registrationId); setStep('verify')
      setNotice('Verification code sent to your WhatsApp number.')
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to request verification code') }
    finally { setLoading(false) }
  }

  async function verifyOtp(event: FormEvent) {
    event.preventDefault(); setError(''); setLoading(true)
    try {
      const token = await verifyCustomerRegistrationOtp(registrationId, otp)
      setAccessToken(token.accessToken)
      const payload = token.accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
      const claims = JSON.parse(decodeURIComponent(Array.from(atob(payload), c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''))) as JwtClaims
      onSessionReady(claims)
      setStep('garage'); setNotice('Account verified. Now add your garage details.')
    } catch (e) { setError(e instanceof Error ? e.message : 'OTP verification failed') }
    finally { setLoading(false) }
  }

  async function createApplication(event: FormEvent) {
    event.preventDefault(); setError(''); setLoading(true)
    try {
      const created = await createGarageApplication({
        name: garage.name, phone: garage.phone, email: garage.email || undefined,
        addressLine1: garage.addressLine1, addressLine2: garage.addressLine2 || undefined,
        city: garage.city, state: garage.state, pincode: garage.pincode,
        latitude: garage.latitude ? Number(garage.latitude) : undefined,
        longitude: garage.longitude ? Number(garage.longitude) : undefined,
      })
      setApplication(created); setStep('documents')
      setNotice('Garage application saved. Upload all four verification documents to submit it.')
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to save garage application') }
    finally { setLoading(false) }
  }

  async function submitDocuments(event: FormEvent) {
    event.preventDefault(); setError(''); setLoading(true)
    try {
      if (!application) throw new Error('Create a garage application first.')
      const missing = documentFields.filter(field => !files[field.key])
      if (missing.length) throw new Error('Please select all four required documents.')
      await submitGarageApplicationDocuments(application.id, files as Record<'garageRegistration'|'ownerIdentity'|'addressProof'|'taxDocument', File>)
      const refreshed = (await listGarageApplications()).find(item => item.id === application.id)
      if (refreshed) setApplication(refreshed)
      setStep('status'); setNotice('Your garage application has been submitted for verification.')
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to submit documents') }
    finally { setLoading(false) }
  }

  function useCurrentLocation() {
    setError('')
    if (!navigator.geolocation) { setError('Location is not supported by this browser. Enter latitude and longitude manually.'); return }
    navigator.geolocation.getCurrentPosition(
      position => setGarage(current => ({ ...current, latitude: String(position.coords.latitude), longitude: String(position.coords.longitude) })),
      () => setError('Could not access your location. Allow location permission or enter coordinates manually.'),
      { enableHighAccuracy: true, timeout: 12000 },
    )
  }

  async function refreshApplication() {
    setError(''); setLoading(true)
    try {
      const items = await listGarageApplications()
      const latest = items[0]
      if (latest) setApplication(latest)
      const refreshedSession = await restoreSession()
      if (refreshedSession?.garageIds?.length) onSessionReady(refreshedSession)
      else if (latest?.status === 'VERIFIED') setNotice('Approved! Sign out and sign back in to load your new garage-owner access.')
      else if (latest?.status === 'REJECTED') setNotice('Your application was rejected. Review the reason and contact support before resubmitting.')
      else setNotice('Application status refreshed.')
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to refresh application status') }
    finally { setLoading(false) }
  }

  const statusText = application?.status?.replaceAll('_', ' ') ?? 'Not submitted'
  return <div className="auth-screen onboarding-screen"><div className="auth-card onboarding-card">
    <div className="onboarding-top"><BrandLogo/>{session.customerId && <button className="onboarding-signout" type="button" onClick={() => void onLogout()}>Sign out</button>}</div>
    <div className="auth-heading"><span className="auth-icon"><ShieldCheck size={20}/></span><h1>Set up your garage workspace</h1><p>Create your account, apply as a garage owner and complete verification to access GarageDash.</p></div>
    <div className="onboarding-steps">{['Account','Garage details','Documents','Review'].map((label, index) => <div className={((step === 'register' || step === 'verify') ? index === 0 : step === 'garage' ? index === 1 : step === 'documents' ? index === 2 : index === 3) ? 'current' : ''} key={label}><span>{index + 1}</span>{label}</div>)}</div>
    {error && <div className="auth-error">{error}</div>}
    {notice && <div className="onboarding-notice">{notice}</div>}
    {step === 'register' && <form onSubmit={requestOtp}>
      <label>Full name<input value={registration.name} onChange={e => updateRegistration('name', e.target.value)} autoComplete="name" required maxLength={150}/></label>
      <label>Mobile number<input value={registration.phone} onChange={e => updateRegistration('phone', e.target.value)} placeholder="10-digit Indian mobile number" inputMode="numeric" pattern="[6-9][0-9]{9}" required/></label>
      <label>Email address<input type="email" value={registration.email} onChange={e => updateRegistration('email', e.target.value)} autoComplete="email"/></label>
      <label>Create password<input type="password" value={registration.password} onChange={e => updateRegistration('password', e.target.value)} autoComplete="new-password" minLength={8} required/></label>
      <button className="button button-primary auth-submit" disabled={loading || !getApiBaseUrl()}>{loading ? 'Sending code…' : 'Create account & send OTP'} <ArrowRight size={16}/></button>
      <div className="onboarding-or"><span>OR SIGN UP WITH</span></div>
      <div className="onboarding-google">
        <div ref={googleButtonRef} className="onboarding-google-button" />
        {!import.meta.env.VITE_GOOGLE_CLIENT_ID && <p>Google signup requires VITE_GOOGLE_CLIENT_ID in .env.local.</p>}
      </div>
    </form>}
    {step === 'verify' && <form onSubmit={verifyOtp}>
      <p className="onboarding-help">Enter the six-digit WhatsApp verification code sent to {registration.phone}.</p>
      <label>Verification code<input value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" pattern="[0-9]{6}" autoComplete="one-time-code" required/></label>
      <button className="button button-primary auth-submit" disabled={loading || otp.length !== 6}>{loading ? 'Verifying…' : 'Verify & continue'} <ArrowRight size={16}/></button>
      <button className="onboarding-link" type="button" onClick={() => setStep('register')}>Back to account details</button>
    </form>}
    {step === 'garage' && <form onSubmit={createApplication}>
      <p className="onboarding-help">Enter the details of the garage you own. The garage contact phone and email should match your registered account.</p>
      <label>Garage name<input value={garage.name} onChange={e => updateGarage('name', e.target.value)} required maxLength={150}/></label>
      <label>Garage contact mobile<input value={garage.phone} onChange={e => updateGarage('phone', e.target.value)} inputMode="tel" required maxLength={20}/></label>
      <label>Garage email<input type="email" value={garage.email} onChange={e => updateGarage('email', e.target.value)}/></label>
      <label>Address line 1<input value={garage.addressLine1} onChange={e => updateGarage('addressLine1', e.target.value)} required/></label>
      <label>Address line 2<input value={garage.addressLine2} onChange={e => updateGarage('addressLine2', e.target.value)}/></label>
      <div className="onboarding-form-grid"><label>City<input value={garage.city} onChange={e => updateGarage('city', e.target.value)} required/></label><label>State<input value={garage.state} onChange={e => updateGarage('state', e.target.value)} required/></label></div>
      <label>PIN code<input value={garage.pincode} onChange={e => updateGarage('pincode', e.target.value)} inputMode="numeric" pattern="[0-9]{6}" required/></label>
      <div className="onboarding-location"><div><b><MapPin size={15}/> Garage map location</b><small>Required before document submission.</small></div><button type="button" className="button button-secondary" onClick={useCurrentLocation}>Use current location</button></div>
      <div className="onboarding-form-grid"><label>Latitude<input value={garage.latitude} onChange={e => updateGarage('latitude', e.target.value)} type="number" step="any" min="-90" max="90" required/></label><label>Longitude<input value={garage.longitude} onChange={e => updateGarage('longitude', e.target.value)} type="number" step="any" min="-180" max="180" required/></label></div>
      <button className="button button-primary auth-submit" disabled={loading}>{loading ? 'Saving…' : 'Save garage details'} <ArrowRight size={16}/></button>
    </form>}
    {step === 'documents' && application && <form onSubmit={submitDocuments}>
      <div className="onboarding-application"><b>{application.name}</b><span>Application {application.id}</span><span>Status: {application.status.replaceAll('_', ' ')}</span></div>
      <p className="onboarding-help">Upload one file for each required document. Files are sent to the backend's private document storage.</p>
      {documentFields.map(field => <label className="onboarding-file" key={field.key}><span><FileUp size={16}/>{field.label}</span><input type="file" accept=".pdf,.jpg,.jpeg,.png" required onChange={e => setFiles(current => ({ ...current, [field.key]: e.target.files?.[0] ?? null }))}/><small>{files[field.key]?.name ?? 'PDF, JPG or PNG'}</small></label>)}
      <button className="button button-primary auth-submit" disabled={loading}>{loading ? 'Uploading & submitting…' : 'Submit for verification'} <ArrowRight size={16}/></button>
    </form>}
    {step === 'status' && <div className="onboarding-status">
      <div className="onboarding-status-icon"><CheckCircle2 size={24}/></div><h2>Garage application status</h2>
      {application ? <><div className="onboarding-status-value">{statusText}</div><p>{application.status === 'VERIFIED' ? 'Your garage has been approved. Sign out and sign back in to load your owner access.' : application.status === 'REJECTED' ? (application.rejectionReason || 'Your application needs attention. Please contact support.') : application.status === 'UNDER_REVIEW' ? 'Your documents are being reviewed by the GaragePilot team.' : 'Your application is with the verification team. Refresh to check for updates.'}</p></> : <p>No garage application has been submitted yet.</p>}
      <button className="button button-primary auth-submit" disabled={loading} onClick={() => void refreshApplication()}>{loading ? 'Refreshing…' : 'Refresh application status'}</button>
    </div>}
    <small className="auth-security">Secure onboarding · Owner access is enabled only after platform verification.</small>
  </div></div>
}
