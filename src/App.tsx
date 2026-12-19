import { useEffect, useState } from 'react'
import { garageApi, type Garage, type JwtClaims, type DashboardSummary, type DashboardJobCard, type DashboardBooking, type StockItem } from './api'
import ModuleWorkspace from './ModuleWorkspace'
import OperationsWorkspace from './OperationsWorkspace'
import { BrandLogo } from './brand'
import {
  Activity, ArrowRight, ArrowUpRight, CalendarDays, Crown,
  CarFront, ChevronDown, ChevronRight, CircleHelp, ClipboardCheck,
  Clock3, Gauge, LayoutDashboard, Menu,
  Package, Plus, Search, Settings, ShieldCheck, Users, Wrench,
  X, Truck, Wallet, FileText, ChartNoAxesCombined,
} from 'lucide-react'

type NavItem = { label: string; icon: typeof LayoutDashboard; group: string }
const navItems: NavItem[] = [
  { label: 'Dashboard', icon: LayoutDashboard, group: 'WORKSPACE' },
  { label: 'Bookings', icon: CalendarDays, group: 'WORKSPACE' },
  { label: 'Job Cards', icon: ClipboardCheck, group: 'WORKSPACE' },
  { label: 'Customers', icon: Users, group: 'WORKSPACE' },
  { label: 'Vehicles', icon: CarFront, group: 'WORKSPACE' },
  { label: 'Work Orders', icon: Wrench, group: 'WORKSPACE' },
  { label: 'Quotes & Estimates', icon: FileText, group: 'BUSINESS' },
  { label: 'Invoices', icon: FileText, group: 'BUSINESS' },
  { label: 'Payments', icon: Wallet, group: 'BUSINESS' },
  { label: 'Inventory', icon: Package, group: 'BUSINESS' },
  { label: 'Pickup & Drop', icon: Truck, group: 'OPERATIONS' },
  { label: 'Staff', icon: ShieldCheck, group: 'OPERATIONS' },
  { label: 'Reports', icon: ChartNoAxesCombined, group: 'OPERATIONS' },
]

function App({ session, onLogout }: { session: JwtClaims; onLogout: () => Promise<void> }) {
  const garageIds = session.garageIds ?? []
  const [activeGarageId, setActiveGarageId] = useState(garageIds[0] ?? '')
  const garageId = activeGarageId || undefined
  const [garageOptions, setGarageOptions] = useState<Garage[]>([])
  const [garage, setGarage] = useState<Garage | null>(null)
  const [garageError, setGarageError] = useState('')
  const [dashboardLoading, setDashboardLoading] = useState(false)
  const [dashboardError, setDashboardError] = useState('')
  const [dashboardSummary, setDashboardSummary] = useState<DashboardSummary | null>(null)
  const [dashboardJobs, setDashboardJobs] = useState<DashboardJobCard[]>([])
  const [dashboardBookings, setDashboardBookings] = useState<DashboardBooking[]>([])
  const [dashboardInventory, setDashboardInventory] = useState<StockItem[]>([])
  const [inventoryEnabled, setInventoryEnabled] = useState<boolean | null>(null)
  const [showBackendToast, setShowBackendToast] = useState(false)
  useEffect(() => {
    let cancelled = false
    setDashboardSummary(null); setDashboardJobs([]); setDashboardBookings([]); setDashboardInventory([])
    setInventoryEnabled(null)
    if (!garageId) { setDashboardLoading(false); return }
    setDashboardLoading(true); setDashboardError('')
    const loadDashboard = async () => {
      const [capabilitiesResult, summaryResult, jobsResult, bookingsResult] = await Promise.allSettled([
        garageApi.capabilities(garageId),
        garageApi.dashboardSummary(garageId),
        garageApi.dashboardRecentJobCards(garageId, 8),
        garageApi.dashboardRecentBookings(garageId, 8),
      ])
      if (cancelled) return
      const failures: string[] = []
      const enabled = capabilitiesResult.status === 'fulfilled'
        && capabilitiesResult.value.some(capability => capability.key === 'INVENTORY' && capability.enabled)
      setInventoryEnabled(enabled)
      if (summaryResult.status === 'fulfilled') setDashboardSummary(summaryResult.value)
      else failures.push('Dashboard summary is unavailable')
      if (jobsResult.status === 'fulfilled') setDashboardJobs(jobsResult.value.jobCards ?? [])
      else failures.push('Recent job cards are unavailable')
      if (bookingsResult.status === 'fulfilled') setDashboardBookings(bookingsResult.value.bookings ?? [])
      else failures.push('Recent bookings are unavailable')
      if (enabled) {
        try {
          const inventory = await garageApi.lowStock(garageId)
          if (!cancelled) setDashboardInventory(inventory)
        } catch {
          // Optional capability: do not surface access errors on the dashboard.
        }
      }
      if (!cancelled) setDashboardError(failures.join('. '))
    }
    void loadDashboard().finally(() => { if (!cancelled) setDashboardLoading(false) })
    return () => { cancelled = true }
  }, [garageId])

  useEffect(() => {
    if (!garage?.id) return
    setShowBackendToast(true)
    const timeout = window.setTimeout(() => setShowBackendToast(false), 5000)
    return () => window.clearTimeout(timeout)
  }, [garage?.id])

  useEffect(() => {
    const membershipIds = session.garageIds ?? []
    if (!membershipIds.includes(activeGarageId)) setActiveGarageId(membershipIds[0] ?? '')
  }, [session.garageIds?.join('|'), activeGarageId])

  useEffect(() => {
    let cancelled = false
    Promise.allSettled(garageIds.map(id => garageApi.garage(id))).then(results => {
      if (!cancelled) setGarageOptions(results.flatMap(result => result.status === 'fulfilled' ? [result.value] : []))
    })
    return () => { cancelled = true }
  }, [session.garageIds?.join('|')])

  useEffect(() => {
    let cancelled = false
    setGarage(null)
    setGarageError('')
    if (!garageId) {
      const roles = session.roles ?? []
      const staffRoles = ['OWNER', 'MANAGER', 'STAFF']
      const customerOnly = roles.includes('CUSTOMER') && !roles.some(role => staffRoles.includes(role))
      setGarageError(customerOnly
        ? 'You are signed in with a customer account. Sign out and use your garage staff/owner account to access GarageDash.'
        : 'This account has no active garage membership. Ask a garage owner to activate your staff membership.')
      return () => { cancelled = true }
    }
    garageApi.garage(garageId)
      .then(value => { if (!cancelled) setGarage(value) })
      .catch(error => { if (!cancelled) setGarageError(error instanceof Error ? error.message : 'Unable to load garage') })
    return () => { cancelled = true }
  }, [garageId, session.roles])
  const [active, setActive] = useState('Dashboard')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [showQuick, setShowQuick] = useState(false)
  const [createSignal, setCreateSignal] = useState(0)
  const todayLabel = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).format(new Date()).toUpperCase()

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const pageTitle = active === 'Dashboard' ? greeting : active


  const sidebar = (
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="brand">
        <BrandLogo />
        <button className="icon-btn mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={18}/></button>
      </div>
      <div className="garage-switch">
        <div className="garage-avatar">AG</div>
        <div className="garage-meta"><b>{garage?.name ?? (garageError ? 'Garage unavailable' : 'Loading garage…')}</b><small>{[garage?.city, garage?.state].filter(Boolean).join(', ') || (garageError ? 'Check account access' : 'Garage workspace')}</small>
          {garageIds.length > 1 && <select aria-label="Switch garage" value={garageId ?? ''} onChange={event => setActiveGarageId(event.target.value)}>{garageOptions.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}</select>}
        </div>
        {garageIds.length > 1 && <ChevronDown size={16}/>}
      </div>
      <nav className="navigation">
        {['WORKSPACE', 'BUSINESS', 'OPERATIONS'].map(group => (
          <div className="nav-group" key={group}>
            <p className="nav-heading">{group}</p>
            {navItems.filter(item => item.group === group).map(item => {
              const Icon = item.icon
              return <button key={item.label} onClick={() => { setActive(item.label); setMobileOpen(false) }} className={`nav-link ${active === item.label ? 'active' : ''}`}>
                <Icon size={18}/><span>{item.label}</span>

              </button>
            })}
          </div>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <button className="nav-link" onClick={() => setActive('Settings')}><Settings size={18}/><span>Settings</span></button>
        <button className="nav-link" onClick={() => setActive('Help & Support')}><CircleHelp size={18}/><span>Help & Support</span></button>
        <div className="profile-row">
          <div className="profile-avatar">{(session.userId || session.sub || 'U').slice(0, 2).toUpperCase()}</div>
          <div className="profile-meta"><b>{session.roles?.includes('CUSTOMER') && !session.roles.some(role => ['OWNER','MANAGER','STAFF'].includes(role)) ? 'Customer account' : 'Garage team'}</b><small>{session.roles?.join(', ') || 'Staff account'}</small></div>
          <button className="profile-logout" onClick={() => void onLogout()} title="Sign out">Sign out</button>
        </div>
      </div>
    </aside>
  )

  return <div className="app-shell">
    {sidebar}
    {mobileOpen && <button className="scrim" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />}
    <main className="main-area">
      <header className="topbar">
        <div className="topbar-left">
          <button className="icon-btn mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={20}/></button>
          <div className="breadcrumb">Garage <ChevronRight size={14}/> <span>{active}</span></div>
        </div>
        <div className="topbar-actions">
          {active === 'Customers' && <label className="search-box"><Search size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search customers by name or phone…" aria-label="Search customers by name or phone" /></label>}

        </div>
      </header>

      <div className="content-wrap">
        {garageError && <div className="api-banner api-banner-error">{garageError}</div>}
        {showBackendToast && !garageError && garage && <div className="backend-connected-toast" role="status"><span className="live-dot"/> Connected to live backend · {garage.name}</div>}
        <section className="welcome-row">
          <div>
            <div className="eyebrow"><span className="live-dot"/> {todayLabel}</div>
            <h1>{pageTitle}<span className="wave"> ✨</span></h1>
            <p className="subheading">{active === 'Dashboard' ? "Here's what's happening at your garage today." : `Manage your garage's ${active.toLowerCase()} and keep operations moving.`}</p>
          </div>
          <div className="welcome-actions">
            <span className="button button-secondary" aria-label="Dashboard date"><CalendarDays size={16}/>Today</span>
            <div className="quick-wrap">
              <button className="button button-primary" onClick={() => setShowQuick(!showQuick)}><Plus size={17}/> Quick action <ChevronDown size={14}/></button>
              {showQuick && <div className="quick-menu">
                {['Create booking', 'New job card', 'Add customer'].map(label => <button key={label} onClick={() => { setActive(label === 'Create booking' ? 'Bookings' : label === 'New job card' ? 'Job Cards' : 'Customers'); setCreateSignal(value => value + 1); setShowQuick(false) }}>{label}<ArrowRight size={14}/></button>)}
              </div>}
            </div>
          </div>
        </section>

        {active === 'Dashboard' ? <>
        {dashboardError && <div className="api-banner api-banner-error">{dashboardError}</div>}
        <section className="metric-grid">
          <Metric title="Job cards" value={dashboardLoading ? '…' : dashboardSummary ? String(dashboardSummary.totalJobCards) : '—'} change="All time" detail="all statuses" icon={Wrench} tint="violet" trend="flat"/>
          <Metric title="Active job cards" value={dashboardLoading ? '…' : dashboardSummary ? String(dashboardSummary.activeJobCards) : '—'} change="Live API" detail="open, in progress & ready" icon={ClipboardCheck} tint="blue" trend="flat"/>
          <Metric title="Today's bookings" value={dashboardLoading ? '…' : dashboardSummary ? String(dashboardSummary.todaysBookings) : '—'} change="Live API" detail={dashboardSummary ? dashboardSummary.pendingBookingRequests + ' requests pending' : 'Summary unavailable'} icon={Users} tint="green" trend="flat"/>
          <Metric title="Outstanding payments" value={dashboardLoading ? '…' : dashboardSummary ? formatINR(dashboardSummary.outstandingPayments) : '—'} change="Live API" detail={dashboardSummary ? dashboardSummary.pendingInvoices + ' pending invoices' : 'Summary unavailable'} icon={Wallet} tint="amber" trend="flat"/>
        </section>
        <section className="dashboard-grid">
          <div className="panel bookings-panel">
            <div className="panel-header"><div><h2>Recent job cards</h2><p>Loaded from your garage backend</p></div><button className="text-action" onClick={() => setActive('Job Cards')}>View all <ArrowRight size={15}/></button></div>
            {dashboardLoading ? <div className="empty-state">Loading job cards from backend…</div> : dashboardJobs.length === 0 ? <div className="empty-state">No job cards returned by the backend.</div> :
              <div className="job-list">{dashboardJobs.slice(0,6).map(job => <div className="job-item" key={job.id}>
                <div className="job-icon blue"><CarFront size={18}/></div>
                <div className="job-main"><div className="job-title"><b>{job.vehicleRegistration || 'Vehicle not available'}</b><span>{job.status.replaceAll('_',' ')}</span></div><small>{job.customerName || 'Customer'} · {new Date(job.createdAt).toLocaleDateString('en-IN')}</small></div>
              </div>)}</div>}
          </div>
          {inventoryEnabled !== null && <div className="panel tasks-panel">
            {inventoryEnabled ? <>
              <div className="panel-header"><div><h2>Inventory watch</h2><p>Stock levels from backend</p></div><span className="attention-count">{dashboardSummary ? dashboardSummary.lowStockInventory : dashboardInventory.length}</span></div>
              {dashboardInventory.filter(item => item.quantityOnHand <= item.reorderLevel).slice(0,5).map(item => <Attention key={item.id} icon={Package} title={item.name} detail={item.quantityOnHand + ' units remaining · reorder at ' + item.reorderLevel} action="View stock" onClick={() => setActive('Inventory')}/>)}
              {!dashboardLoading && dashboardInventory.length === 0 && <div className="empty-state">No low-stock items reported by the backend.</div>}
            </> : <div className="premium-dashboard-prompt">
              <div className="premium-dashboard-icon"><Crown size={20}/></div>
              <div><span className="premium-dashboard-eyebrow">PREMIUM FEATURE</span><h2>Inventory Management</h2><p>Upgrade to GaragePilot Premium to manage parts, track stock levels and receive reorder alerts.</p></div>
              <button className="button button-secondary" onClick={() => setActive('Inventory')}>Explore premium <ArrowRight size={14}/></button>
            </div>}
          </div>}
        </section>
        <section className="panel" style={{padding:20,marginTop:20}}>
          <div className="panel-header"><div><h2>Upcoming bookings</h2><p>Recent appointments from the live booking schedule</p></div><button className="text-action" onClick={() => setActive('Bookings')}>Open booking desk <ArrowRight size={15}/></button></div>
          {dashboardLoading ? <div className="empty-state">Loading bookings…</div> : dashboardBookings.length === 0 ? <div className="empty-state">No recent bookings returned by the backend.</div> :
            <div className="job-list">{dashboardBookings.map(booking => <div className="job-item" key={booking.id}>
              <div className="job-icon violet"><CalendarDays size={18}/></div>
              <div className="job-main"><div className="job-title"><b>{booking.vehicleRegistration || 'Vehicle'}</b><span>{booking.status.replaceAll('_',' ')}</span></div><small>{booking.customerName} · {booking.serviceType} · {new Date(booking.startTime).toLocaleString('en-IN')}</small></div>
            </div>)}</div>}
        </section>
        <section className="panel dashboard-readiness" style={{padding:20,marginTop:20}}>
          <div className="panel-header"><div><h2>More operational visibility</h2><p>Live operational signals from the garage dashboard API. Some sections may be unavailable when your role lacks reporting access.</p></div></div>
          <div className="module-shortcuts">
            <button className="shortcut-card" onClick={() => setActive('Bookings')}><span>Booking desk</span><small>Create a front-desk booking or retrieve an existing booking by reference. Review the garage-wide booking queue and manage appointment status.</small><ArrowRight size={17}/></button>
            <button className="shortcut-card" onClick={() => setActive('Invoices')}><span>Invoices & payments</span><small>Create and manage an invoice from a job card, issue it and record an offline payment against that invoice.</small><ArrowRight size={17}/></button>
          </div>
        </section>
        </> : (['Quotes & Estimates','Work Orders','Invoices','Payments','Pickup & Drop','Settings','Reports'].includes(active) ? <OperationsWorkspace key={garageId ?? 'no-garage'} section={active} garageId={garageId} /> : <ModuleWorkspace key={garageId ?? 'no-garage'} section={active} search={search} garageId={garageId} createSignal={createSignal} />)}
        <footer className="page-footer"><span>© 2026 GaragePilot</span><span><i className="footer-dot"/> {dashboardError ? 'Some live data needs attention' : dashboardLoading ? 'Syncing live data' : garage && !garageError ? 'Live backend connected' : 'Connecting to backend'}</span><span>{dashboardLoading ? 'Syncing backend data…' : 'Live API workspace'}</span></footer>
      </div>
    </main>
  </div>
}

function formatINR(paise: number) { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(paise / 100) }

function Metric({title, value, change, detail, icon: Icon, tint, trend}: {title:string; value:string; change:string; detail:string; icon:typeof Gauge; tint:string; trend:string}) {
  return <div className="metric-card"><div className="metric-top"><span>{title}</span><div className={`metric-icon ${tint}`}><Icon size={18}/></div></div><div className="metric-value">{value}</div><div className="metric-foot">{trend === 'up' ? <ArrowUpRight size={15}/> : <Activity size={14}/>}<b className={trend === 'up' ? 'positive' : 'neutral'}>{change}</b><span>{detail}</span></div></div>
}
function Attention({icon:Icon,title,detail,action,onClick}:{icon:typeof Clock3;title:string;detail:string;action:string;onClick:()=>void}) {
  return <div className="attention-row"><div className="attention-icon"><Icon size={17}/></div><div className="attention-copy"><b>{title}</b><small>{detail}</small></div><button onClick={onClick}>{action}<ChevronRight size={14}/></button></div>
}

export default App
