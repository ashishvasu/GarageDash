import { useEffect, useState } from 'react'
import { garageApi, type Garage, type JwtClaims, type JobCard, type Customer, type StockItem } from './api'
import ModuleWorkspace from './ModuleWorkspace'
import OperationsWorkspace from './OperationsWorkspace'
import { BrandLogo } from './brand'
import {
  Activity, ArrowRight, ArrowUpRight, Bell, CalendarDays,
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
  const garageId = session.garageIds?.[0]
  const [garage, setGarage] = useState<Garage | null>(null)
  const [garageError, setGarageError] = useState('')
  const [dashboardLoading, setDashboardLoading] = useState(false)
  const [dashboardError, setDashboardError] = useState('')
  const [dashboardJobs, setDashboardJobs] = useState<JobCard[]>([])
  const [dashboardJobTotal, setDashboardJobTotal] = useState(0)
  const [dashboardActiveJobTotal, setDashboardActiveJobTotal] = useState(0)
  const [dashboardCustomers, setDashboardCustomers] = useState<Customer[]>([])
  const [dashboardInventory, setDashboardInventory] = useState<StockItem[]>([])
  useEffect(() => {
    let cancelled = false
    if (!garageId) return
    setDashboardLoading(true)
    setDashboardError('')
    const statuses: JobCard['status'][] = ['OPEN', 'IN_PROGRESS', 'READY_FOR_DELIVERY', 'CLOSED', 'CANCELLED']
    Promise.all([
      garageApi.jobCards(garageId, statuses, 0, 6),
      garageApi.jobCards(garageId, ['OPEN', 'IN_PROGRESS', 'READY_FOR_DELIVERY'], 0, 1),
      garageApi.customers(garageId),
      garageApi.inventory(garageId),
    ]).then(([jobPage, activeJobs, customers, inventory]) => {
      if (cancelled) return
      setDashboardJobs(jobPage.content)
      setDashboardJobTotal(jobPage.totalElements)
      setDashboardActiveJobTotal(activeJobs.totalElements)
      setDashboardCustomers(customers)
      setDashboardInventory(inventory)
    }).catch(error => {
      if (!cancelled) setDashboardError(error instanceof Error ? error.message : 'Unable to load dashboard data')
    }).finally(() => { if (!cancelled) setDashboardLoading(false) })
    return () => { cancelled = true }
  }, [garageId])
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
  const [period, setPeriod] = useState('This week')
  const todayLabel = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).format(new Date()).toUpperCase()

  const pageTitle = active === 'Dashboard' ? `Good morning${garage?.name ? '' : ''}` : active


  const sidebar = (
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="brand">
        <BrandLogo />
        <button className="icon-btn mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={18}/></button>
      </div>
      <button className="garage-switch">
        <div className="garage-avatar">AG</div>
        <div className="garage-meta"><b>{garage?.name ?? (garageError ? 'Garage unavailable' : 'Loading garage…')}</b><small>{[garage?.city, garage?.state].filter(Boolean).join(', ') || (garageError ? 'Check account access' : 'Garage workspace')}</small></div>
        <ChevronDown size={16} />
      </button>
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
          <label className="search-box"><Search size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search anything..." /><kbd>⌘ K</kbd></label>
          <button className="icon-btn notification-btn" aria-label="Notifications"><Bell size={19}/><i/></button>
          
        </div>
      </header>

      <div className="content-wrap">
        {garageError && <div className="api-banner api-banner-error">{garageError}</div>}
        {!garageError && garage && <div className="api-banner"><span className="live-dot"/> Connected to live backend · {garage.name}</div>}
        <section className="welcome-row">
          <div>
            <div className="eyebrow"><span className="live-dot"/> {todayLabel}</div>
            <h1>{pageTitle}<span className="wave"> ✨</span></h1>
            <p className="subheading">{active === 'Dashboard' ? "Here's what's happening at your garage today." : `Manage your garage's ${active.toLowerCase()} and keep operations moving.`}</p>
          </div>
          <div className="welcome-actions">
            <button className="button button-secondary" onClick={() => setPeriod(period === 'This week' ? 'This month' : 'This week')}><CalendarDays size={16}/>{period}<ChevronDown size={14}/></button>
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
          <Metric title="Job cards" value={dashboardLoading ? '…' : String(dashboardJobTotal)} change="Live API" detail="all statuses" icon={Wrench} tint="violet" trend="flat"/>
          <Metric title="Active job cards" value={dashboardLoading ? '…' : String(dashboardActiveJobTotal)} change="Live API" detail="open, in progress & ready" icon={ClipboardCheck} tint="blue" trend="flat"/>
          <Metric title="Customers" value={dashboardLoading ? '…' : String(dashboardCustomers.length)} change="Live API" detail="garage customers" icon={Users} tint="green" trend="flat"/>
          <Metric title="Inventory items" value={dashboardLoading ? '…' : String(dashboardInventory.length)} change="Live API" detail="stock records" icon={Package} tint="amber" trend="flat"/>
        </section>
        <section className="dashboard-grid">
          <div className="panel bookings-panel">
            <div className="panel-header"><div><h2>Recent job cards</h2><p>Loaded from your garage backend</p></div><button className="text-action" onClick={() => setActive('Job Cards')}>View all <ArrowRight size={15}/></button></div>
            {dashboardLoading ? <div className="empty-state">Loading job cards from backend…</div> : dashboardJobs.length === 0 ? <div className="empty-state">No job cards returned by the backend.</div> :
              <div className="job-list">{dashboardJobs.slice(0,6).map(job => <div className="job-item" key={job.id}>
                <div className="job-icon blue"><CarFront size={18}/></div>
                <div className="job-main"><div className="job-title"><b>Job card {job.id.slice(0,8)}</b><span>{job.status.replaceAll('_',' ')}</span></div><small>{job.reportedIssue || job.diagnosis || 'No job notes'}</small></div>
              </div>)}</div>}
          </div>
          <div className="panel tasks-panel">
            <div className="panel-header"><div><h2>Inventory watch</h2><p>Stock levels from backend</p></div><span className="attention-count">{dashboardInventory.filter(item => item.quantityOnHand <= item.reorderLevel).length}</span></div>
            {dashboardInventory.filter(item => item.quantityOnHand <= item.reorderLevel).slice(0,5).map(item => <Attention key={item.id} icon={Package} title={item.name} detail={item.quantityOnHand + ' units remaining · reorder at ' + item.reorderLevel} action="View stock" onClick={() => setActive('Inventory')}/>)}
            {!dashboardLoading && dashboardInventory.every(item => item.quantityOnHand > item.reorderLevel) && <div className="empty-state">No low-stock items reported by the backend.</div>}
          </div>
        </section>
        <section className="panel dashboard-readiness" style={{padding:20,marginTop:20}}>
          <div className="panel-header"><div><h2>More operational visibility</h2><p>Open the workflows that are available today. Portfolio-level summaries will use dedicated backend read APIs when they land.</p></div></div>
          <div className="module-shortcuts">
            <button className="shortcut-card" onClick={() => setActive('Bookings')}><span>Booking desk</span><small>Create a front-desk booking or retrieve an existing booking by reference. The garage-wide schedule is awaiting its collection API.</small><ArrowRight size={17}/></button>
            <button className="shortcut-card" onClick={() => setActive('Invoices')}><span>Invoices & payments</span><small>Create and manage an invoice from a job card, issue it and record an offline payment against that invoice.</small><ArrowRight size={17}/></button>
          </div>
        </section>
        </> : (['Quotes & Estimates','Work Orders','Invoices','Payments','Pickup & Drop','Settings','Reports'].includes(active) ? <OperationsWorkspace section={active} garageId={garageId} /> : <ModuleWorkspace section={active} search={search} garageId={garageId} createSignal={createSignal} />)}
        <footer className="page-footer"><span>© 2026 GaragePilot</span><span><i className="footer-dot"/> {dashboardError ? 'Some live data needs attention' : dashboardLoading ? 'Syncing live data' : garage && !garageError ? 'Live backend connected' : 'Connecting to backend'}</span><span>{dashboardLoading ? 'Syncing backend data…' : 'Live API workspace'}</span></footer>
      </div>
    </main>
  </div>
}

function Metric({title, value, change, detail, icon: Icon, tint, trend}: {title:string; value:string; change:string; detail:string; icon:typeof Gauge; tint:string; trend:string}) {
  return <div className="metric-card"><div className="metric-top"><span>{title}</span><div className={`metric-icon ${tint}`}><Icon size={18}/></div></div><div className="metric-value">{value}</div><div className="metric-foot">{trend === 'up' ? <ArrowUpRight size={15}/> : <Activity size={14}/>}<b className={trend === 'up' ? 'positive' : 'neutral'}>{change}</b><span>{detail}</span></div></div>
}
function Attention({icon:Icon,title,detail,action,onClick}:{icon:typeof Clock3;title:string;detail:string;action:string;onClick:()=>void}) {
  return <div className="attention-row"><div className="attention-icon"><Icon size={17}/></div><div className="attention-copy"><b>{title}</b><small>{detail}</small></div><button onClick={onClick}>{action}<ChevronRight size={14}/></button></div>
}

export default App
