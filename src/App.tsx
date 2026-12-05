import { useEffect, useState } from 'react'
import { garageApi, type Garage, type JwtClaims } from './api'
import ModuleWorkspace from './ModuleWorkspace'
import { BrandLogo } from './brand'
import {
  Activity, ArrowRight, ArrowUpRight, Bell, CalendarDays,
  CarFront, ChevronDown, ChevronRight, CircleHelp, ClipboardCheck,
  Clock3, CreditCard, Gauge, LayoutDashboard, Menu, MoreHorizontal,
  Package, Plus, Search, Settings, ShieldCheck, Users, Wrench,
  X, TrendingUp, SlidersHorizontal, Truck, Wallet, FileText, ChartNoAxesCombined,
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
const bookings = [
  { id: 'BK-2048', name: 'Rahul Sharma', vehicle: 'Hyundai Creta · HP 12 AB 4821', service: 'General service', time: '09:30 AM', status: 'Confirmed', initials: 'RS', color: 'blue' },
  { id: 'BK-2047', name: 'Priya Verma', vehicle: 'Honda City · HP 12 CD 1290', service: 'AC repair', time: '10:30 AM', status: 'Requested', initials: 'PV', color: 'purple' },
  { id: 'BK-2046', name: 'Aman Thakur', vehicle: 'Maruti Baleno · HP 12 EF 7732', service: 'Brake inspection', time: '11:15 AM', status: 'Confirmed', initials: 'AT', color: 'orange' },
  { id: 'BK-2045', name: 'Neha Kapoor', vehicle: 'Tata Nexon · HP 12 GH 4418', service: 'Denting & painting', time: '12:00 PM', status: 'In progress', initials: 'NK', color: 'green' },
]
const jobs = [
  { id: 'JC-1082', vehicle: 'Hyundai Creta', customer: 'Rahul Sharma', stage: 'Inspection', progress: 28, tone: 'blue' },
  { id: 'JC-1081', vehicle: 'Honda Activa', customer: 'Karan Singh', stage: 'Work in progress', progress: 66, tone: 'violet' },
  { id: 'JC-1079', vehicle: 'Maruti Swift', customer: 'Simran Kaur', stage: 'Ready for delivery', progress: 92, tone: 'green' },
]
const money = (n: string) => n

function App({ session, onLogout }: { session: JwtClaims; onLogout: () => Promise<void> }) {
  const garageId = session.garageIds?.[0]
  const [garage, setGarage] = useState<Garage | null>(null)
  const [garageError, setGarageError] = useState('')
  useEffect(() => {
    if (!garageId) { setGarageError('Your account does not have an active garage membership. Contact your garage administrator.'); return }
    garageApi.garage(garageId).then(setGarage).catch(error => setGarageError(error instanceof Error ? error.message : 'Unable to load garage'))
  }, [garageId])
  const [active, setActive] = useState('Dashboard')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [showQuick, setShowQuick] = useState(false)
  const [period, setPeriod] = useState('This week')
  const todayLabel = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).format(new Date()).toUpperCase()

  const pageTitle = active === 'Dashboard' ? `Good morning${garage?.name ? '' : ''}` : active
  const filteredBookings = bookings.filter(b => [b.id, b.name, b.vehicle, b.service].join(' ').toLowerCase().includes(search.toLowerCase()))

  const sidebar = (
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="brand">
        <BrandLogo />
        <button className="icon-btn mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={18}/></button>
      </div>
      <button className="garage-switch">
        <div className="garage-avatar">AG</div>
        <div className="garage-meta"><b>{garage?.name ?? 'Loading garage…'}</b><small>{[garage?.city, garage?.state].filter(Boolean).join(', ') || 'Garage workspace'}</small></div>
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
                {item.label === 'Bookings' && <em>8</em>}
              </button>
            })}
          </div>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <button className="nav-link" onClick={() => setActive('Settings')}><Settings size={18}/><span>Settings</span></button>
        <button className="nav-link" onClick={() => setActive('Help & Support')}><CircleHelp size={18}/><span>Help & Support</span></button>
        <div className="profile-row">
          <div className="profile-avatar">AD</div>
          <div className="profile-meta"><b>{session.userId ?? session.sub}</b><small>{session.roles?.join(', ') || 'Garage staff'}</small></div>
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
          <button className="top-avatar profile-logout" onClick={() => void onLogout()} title="Sign out">OUT</button>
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
                {['Create booking', 'New job card', 'Add customer', 'Record payment'].map(label => <button key={label} onClick={() => { setActive(label); setShowQuick(false) }}>{label}<ArrowRight size={14}/></button>)}
              </div>}
            </div>
          </div>
        </section>

        {active === 'Dashboard' ? <>
        <section className="metric-grid">
          <Metric title="Total bookings" value="48" change="+12.8%" detail="vs. last week" icon={CalendarDays} tint="blue" trend="up"/>
          <Metric title="Active job cards" value="16" change="+4.2%" detail="vs. last week" icon={Wrench} tint="violet" trend="up"/>
          <Metric title="Revenue collected" value={money('₹1,24,500')} change="+8.4%" detail="vs. last week" icon={Wallet} tint="green" trend="up"/>
          <Metric title="Pending payments" value="₹18,250" change="3 invoices" detail="awaiting payment" icon={CreditCard} tint="amber" trend="flat"/>
        </section>

        <section className="dashboard-grid">
          <div className="panel bookings-panel">
            <div className="panel-header">
              <div><h2>Today's bookings</h2><p>Your garage appointment schedule</p></div>
              <button className="text-action" onClick={() => setActive('Bookings')}>View all <ArrowRight size={15}/></button>
            </div>
            <div className="table-tools"><span className="table-count">4 appointments <span>·</span> Today</span><button className="filter-btn"><SlidersHorizontal size={15}/> Filter</button></div>
            <div className="table-scroll"><table>
              <thead><tr><th>Customer & vehicle</th><th>Service</th><th>Time</th><th>Status</th><th></th></tr></thead>
              <tbody>{filteredBookings.map(b => <tr key={b.id}>
                <td><div className="customer-cell"><div className={`initials ${b.color}`}>{b.initials}</div><div><b>{b.name}</b><small>{b.vehicle}</small></div></div></td>
                <td><span className="service-name">{b.service}</span></td><td><span className="time-cell"><Clock3 size={14}/>{b.time}</span></td>
                <td><Status status={b.status}/></td><td><button className="row-more" aria-label="More actions"><MoreHorizontal size={18}/></button></td>
              </tr>)}</tbody>
            </table></div>
            {filteredBookings.length === 0 && <div className="empty-state">No bookings match “{search}”.</div>}
            <div className="panel-footer"><span>Showing {filteredBookings.length} of 4 appointments</span><button onClick={() => setActive('Bookings')}>Open booking calendar <ArrowRight size={14}/></button></div>
          </div>

          <div className="panel revenue-panel">
            <div className="panel-header"><div><h2>Revenue overview</h2><p>Collected payments over time</p></div><button className="icon-btn subtle"><MoreHorizontal size={18}/></button></div>
            <div className="revenue-total"><strong>₹1,24,500</strong><span><TrendingUp size={14}/> 8.4%</span></div>
            <p className="revenue-caption">Total collected this week</p>
            <div className="chart-area">
              <div className="chart-y"><span>₹40k</span><span>₹30k</span><span>₹20k</span><span>₹10k</span><span>₹0</span></div>
              <div className="chart">
                <div className="chart-grid"><i/><i/><i/><i/><i/></div>
                <svg viewBox="0 0 440 160" preserveAspectRatio="none" role="img" aria-label="Revenue trend rising over the week">
                  <defs><linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#3978ed" stopOpacity=".2"/><stop offset="100%" stopColor="#3978ed" stopOpacity="0"/></linearGradient></defs>
                  <path d="M0 124 C35 118 44 105 74 112 S120 92 148 100 S190 65 220 82 S264 58 294 69 S335 40 366 53 S410 25 440 30 L440 160 L0 160Z" fill="url(#areaFill)"/>
                  <path d="M0 124 C35 118 44 105 74 112 S120 92 148 100 S190 65 220 82 S264 58 294 69 S335 40 366 53 S410 25 440 30" fill="none" stroke="#3978ed" strokeWidth="3" strokeLinecap="round"/>
                  <circle cx="440" cy="30" r="5" fill="#3978ed" stroke="white" strokeWidth="3"/>
                </svg>
                <div className="chart-x"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div>
              </div>
            </div>
            <div className="revenue-legend"><span><i className="legend-blue"/> This week</span><span><i className="legend-gray"/> Last week</span></div>
          </div>
        </section>

        <section className="lower-grid">
          <div className="panel jobs-panel">
            <div className="panel-header"><div><h2>Active job cards</h2><p>Track ongoing service work</p></div><button className="text-action" onClick={() => setActive('Job Cards')}>View all <ArrowRight size={15}/></button></div>
            <div className="job-list">{jobs.map(job => <div className="job-item" key={job.id}>
              <div className={`job-icon ${job.tone}`}><CarFront size={18}/></div>
              <div className="job-main"><div className="job-title"><b>{job.vehicle}</b><span>{job.id}</span></div><small>{job.customer}</small><div className="progress-track"><i className={job.tone} style={{width: job.progress + '%'}}/></div></div>
              <div className="job-stage"><b>{job.progress}%</b><small>{job.stage}</small></div>
            </div>)}</div>
          </div>
          <div className="panel tasks-panel">
            <div className="panel-header"><div><h2>Needs your attention</h2><p>A few things to keep moving</p></div><span className="attention-count">3</span></div>
            <Attention icon={Clock3} title="2 booking requests" detail="Waiting for confirmation" action="Review" onClick={() => setActive('Bookings')}/>
            <Attention icon={Package} title="Low stock alert" detail="Brake pads · 4 units remaining" action="View stock" onClick={() => setActive('Inventory')}/>
            <Attention icon={CreditCard} title="Payment pending" detail="Invoice #INV-092 · ₹8,500" action="Collect" onClick={() => setActive('Invoices')}/>
          </div>
        </section>
        </> : <ModuleWorkspace section={active} search={search} />}
        <footer className="page-footer"><span>© 2026 GaragePilot</span><span><i className="footer-dot"/> All systems operational</span><span>Dashboard preview · Sample data</span></footer>
      </div>
    </main>
  </div>
}

function Metric({title, value, change, detail, icon: Icon, tint, trend}: {title:string; value:string; change:string; detail:string; icon:typeof Gauge; tint:string; trend:string}) {
  return <div className="metric-card"><div className="metric-top"><span>{title}</span><div className={`metric-icon ${tint}`}><Icon size={18}/></div></div><div className="metric-value">{value}</div><div className="metric-foot">{trend === 'up' ? <ArrowUpRight size={15}/> : <Activity size={14}/>}<b className={trend === 'up' ? 'positive' : 'neutral'}>{change}</b><span>{detail}</span></div></div>
}
function Status({status}:{status:string}) {
  const cls = status.toLowerCase().replaceAll(' ', '-')
  return <span className={`status-pill ${cls}`}><i/>{status}</span>
}
function Attention({icon:Icon,title,detail,action,onClick}:{icon:typeof Clock3;title:string;detail:string;action:string;onClick:()=>void}) {
  return <div className="attention-row"><div className="attention-icon"><Icon size={17}/></div><div className="attention-copy"><b>{title}</b><small>{detail}</small></div><button onClick={onClick}>{action}<ChevronRight size={14}/></button></div>
}

export default App
