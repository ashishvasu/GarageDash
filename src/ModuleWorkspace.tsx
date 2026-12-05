import { useEffect, useMemo, useState } from 'react'
import { garageApi, type JobCard } from './api'
import { ArrowRight, Plus, Search, SlidersHorizontal, X, Eye, CalendarDays, Users, CarFront, Wrench, FileText, CreditCard, Package, Truck, ShieldCheck, ChartNoAxesCombined, Settings, CircleHelp } from 'lucide-react'

type RecordItem = { id: string; title: string; subtitle: string; detail: string; status: string; amount?: string }

const datasets: Record<string, RecordItem[]> = {
  Bookings: [
    { id: 'BK-2048', title: 'Rahul Sharma', subtitle: 'Hyundai Creta · HP 12 AB 4821', detail: 'General service · Today, 09:30 AM', status: 'CONFIRMED' },
    { id: 'BK-2047', title: 'Priya Verma', subtitle: 'Honda City · HP 12 CD 1290', detail: 'AC repair · Today, 10:30 AM', status: 'REQUESTED' },
    { id: 'BK-2046', title: 'Aman Thakur', subtitle: 'Maruti Baleno · HP 12 EF 7732', detail: 'Brake inspection · Today, 11:15 AM', status: 'CONFIRMED' },
    { id: 'BK-2045', title: 'Neha Kapoor', subtitle: 'Tata Nexon · HP 12 GH 4418', detail: 'Denting & painting · Today, 12:00 PM', status: 'COMPLETED' },
  ],
  'Job Cards': [
    { id: 'JC-1082', title: 'Hyundai Creta', subtitle: 'Rahul Sharma · HP 12 AB 4821', detail: 'Inspection · Opened today', status: 'OPEN' },
    { id: 'JC-1081', title: 'Honda Activa', subtitle: 'Karan Singh · HP 12 KL 2210', detail: 'General service · In workshop', status: 'IN_PROGRESS' },
    { id: 'JC-1079', title: 'Maruti Swift', subtitle: 'Simran Kaur · HP 12 MN 5521', detail: 'Ready for delivery', status: 'READY_FOR_DELIVERY' },
  ],
  Customers: [
    { id: 'CUS-1024', title: 'Rahul Sharma', subtitle: '+91 98XXXXXX21', detail: '4 visits · Last visit today', status: 'ACTIVE' },
    { id: 'CUS-1023', title: 'Priya Verma', subtitle: '+91 98XXXXXX42', detail: '2 visits · Last visit 18 Nov', status: 'ACTIVE' },
    { id: 'CUS-1022', title: 'Aman Thakur', subtitle: '+91 98XXXXXX63', detail: '1 visit · Last visit 12 Nov', status: 'ACTIVE' },
  ],
  Vehicles: [
    { id: 'VH-3102', title: 'Hyundai Creta', subtitle: 'HP 12 AB 4821 · Rahul Sharma', detail: 'Petrol · 2022', status: 'ACTIVE' },
    { id: 'VH-3101', title: 'Honda City', subtitle: 'HP 12 CD 1290 · Priya Verma', detail: 'Petrol · 2021', status: 'ACTIVE' },
    { id: 'VH-3100', title: 'Maruti Baleno', subtitle: 'HP 12 EF 7732 · Aman Thakur', detail: 'Petrol · 2023', status: 'ACTIVE' },
  ],
  'Work Orders': [
    { id: 'WO-501', title: 'Brake pad replacement', subtitle: 'JC-1082 · Hyundai Creta', detail: 'Assigned to Rakesh · 3 tasks', status: 'OPEN' },
    { id: 'WO-500', title: 'Periodic service', subtitle: 'JC-1081 · Honda Activa', detail: 'Assigned to Mohit · 5 tasks', status: 'IN_PROGRESS' },
  ],
  'Quotes & Estimates': [
    { id: 'QT-208', title: 'Hyundai Creta · Rahul Sharma', subtitle: 'JC-1082', detail: 'Sent today · Awaiting customer', status: 'SENT', amount: '₹12,400' },
    { id: 'QT-207', title: 'Honda Activa · Karan Singh', subtitle: 'JC-1081', detail: 'Approved · 29 Nov', status: 'APPROVED', amount: '₹3,250' },
  ],
  Invoices: [
    { id: 'INV-092', title: 'Rahul Sharma', subtitle: 'Hyundai Creta · JC-1082', detail: 'Due today', status: 'ISSUED', amount: '₹8,500' },
    { id: 'INV-091', title: 'Priya Verma', subtitle: 'Honda City · JC-1078', detail: 'Paid · 30 Nov', status: 'PAID', amount: '₹6,200' },
  ],
  Payments: [
    { id: 'PAY-402', title: 'Rahul Sharma', subtitle: 'Invoice INV-092 · UPI', detail: 'Received today · 10:14 AM', status: 'PENDING', amount: '₹8,500' },
    { id: 'PAY-401', title: 'Priya Verma', subtitle: 'Invoice INV-091 · Cash', detail: 'Received 30 Nov', status: 'COMPLETED', amount: '₹6,200' },
  ],
  Inventory: [
    { id: 'PRT-042', title: 'Front brake pads', subtitle: 'BP-220 · Parts', detail: 'Reorder level: 10 units', status: 'LOW STOCK', amount: '4 units' },
    { id: 'PRT-041', title: 'Engine oil 5W-30', subtitle: 'EO-530 · Consumable', detail: 'Reorder level: 8 units', status: 'IN STOCK', amount: '24 units' },
  ],
  'Pickup & Drop': [
    { id: 'TR-083', title: 'Rahul Sharma', subtitle: 'Pickup · Hyundai Creta', detail: 'Today · 08:45 AM · Driver: Rakesh', status: 'PICKED_UP' },
    { id: 'TR-082', title: 'Simran Kaur', subtitle: 'Drop · Maruti Swift', detail: 'Today · 05:30 PM · Driver: Mohit', status: 'SCHEDULED' },
  ],
  Staff: [
    { id: 'ST-014', title: 'Rakesh Kumar', subtitle: 'Mechanic', detail: 'Joined 12 Mar 2025', status: 'ACTIVE' },
    { id: 'ST-013', title: 'Mohit Sharma', subtitle: 'Service advisor', detail: 'Joined 08 Jan 2025', status: 'ACTIVE' },
  ],
}

const descriptions: Record<string, string> = {
  Bookings: 'Review requests, confirm appointments and manage your daily schedule.',
  'Job Cards': 'Track each vehicle from check-in through service completion.',
  Customers: 'Customer profiles, visit history and garage relationships.',
  Vehicles: 'Vehicles registered with your garage and their service history.',
  'Work Orders': 'Coordinate repair tasks, assignments and workshop progress.',
  'Quotes & Estimates': 'Prepare and track customer-approved work and pricing.',
  Invoices: 'Issue invoices and follow outstanding balances.',
  Payments: 'Review collections and record offline payment methods.',
  Inventory: 'Monitor parts, stock levels and reorder requirements.',
  'Pickup & Drop': 'Coordinate vehicle transfers, drivers and delivery status.',
  Staff: 'Manage garage team members and access.',
  Reports: 'Understand bookings, revenue and workshop performance.',
  Settings: 'Configure garage profile, services, capacity and working hours.',
  'Help & Support': 'Find help with daily garage operations.',
}

const icons: Record<string, typeof CalendarDays> = {
  Bookings: CalendarDays, 'Job Cards': Wrench, Customers: Users, Vehicles: CarFront,
  'Work Orders': Wrench, 'Quotes & Estimates': FileText, Invoices: FileText,
  Payments: CreditCard, Inventory: Package, 'Pickup & Drop': Truck, Staff: ShieldCheck,
  Reports: ChartNoAxesCombined, Settings, 'Help & Support': CircleHelp,
}

export default function ModuleWorkspace({ section, search, garageId }: { section: string; search: string; garageId?: string }) {
  const [filter, setFilter] = useState('All statuses')
  const [selected, setSelected] = useState<RecordItem | null>(null)
  const [creating, setCreating] = useState(false)
  const [liveRecords, setLiveRecords] = useState<RecordItem[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const liveSections = ['Job Cards', 'Customers', 'Inventory', 'Staff']

  useEffect(() => {
    let cancelled = false
    setLiveRecords(null)
    setError('')
    if (!garageId || !liveSections.includes(section)) return
    setLoading(true)
    const load = async (): Promise<RecordItem[]> => {
      if (section === 'Customers') {
        const rows = await garageApi.customers(garageId)
        return rows.map(row => ({ id: row.id, title: row.name, subtitle: row.phone || row.email || 'No contact details', detail: row.email || 'Garage customer', status: 'ACTIVE' }))
      }
      if (section === 'Inventory') {
        const rows = await garageApi.inventory(garageId)
        return rows.map(row => ({ id: row.id, title: row.name, subtitle: [row.sku, row.brand, row.category].filter(Boolean).join(' · '), detail: 'Reorder level: ' + row.reorderLevel, status: row.quantityOnHand <= row.reorderLevel ? 'LOW STOCK' : 'IN STOCK', amount: row.quantityOnHand + ' units' }))
      }
      if (section === 'Staff') {
        const rows = await garageApi.staff(garageId)
        return rows.map(row => ({ id: row.id, title: row.name, subtitle: row.phone, detail: row.role, status: row.active ? 'ACTIVE' : 'INACTIVE' }))
      }
      const statuses: JobCard['status'][] = ['OPEN', 'IN_PROGRESS', 'READY_FOR_DELIVERY', 'CLOSED', 'CANCELLED']
      const pages = await Promise.all(statuses.map(status => garageApi.jobCards(garageId, status)))
      return pages.flatMap(page => page.content).map(row => ({ id: row.id, title: 'Job card ' + row.id.slice(0, 8), subtitle: 'Customer ' + row.customerId.slice(0, 8) + ' · Vehicle ' + row.vehicleId.slice(0, 8), detail: row.reportedIssue || row.diagnosis || 'No job notes', status: row.status }))
    }
    load().then(rows => { if (!cancelled) setLiveRecords(rows) })
      .catch(reason => { if (!cancelled) setError(reason instanceof Error ? reason.message : 'Unable to load records') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [section, garageId])

  const records = liveSections.includes(section) ? (liveRecords ?? []) : (datasets[section] ?? [])
  const statuses = Array.from(new Set(records.map(record => record.status)))
  const visible = useMemo(() => records.filter(record =>
    (filter === 'All statuses' || record.status === filter) &&
    [record.id, record.title, record.subtitle, record.detail].join(' ').toLowerCase().includes(search.toLowerCase())
  ), [records, filter, search])
  const Icon = icons[section] ?? Settings

  return <section className="module-workspace">
    <div className="module-intro"><div className="module-icon"><Icon size={21}/></div><div><h2>{section}</h2><p>{descriptions[section] ?? 'Review performance and operational trends for your garage.'}</p></div></div>
    {section === 'Settings' || section === 'Help & Support' || section === 'Reports' ? (
      <div className="module-shortcuts">{(section === 'Settings'
        ? [['Garage profile','Business details, contact information and address'],['Services & pricing','Configure services offered by this garage'],['Working hours & capacity','Set operating hours, closures and slot capacity'],['Team & permissions','Manage team access and role permissions']]
        : section === 'Help & Support'
        ? [['Getting started','Learn the daily workflow for your garage'],['Bookings & job cards','Understand the service lifecycle'],['Billing & payments','Help with invoices, collections and reconciliation'],['Contact support','Get help with a product issue']]
        : [['Booking performance','Volume, confirmation and cancellation trends'],['Revenue summary','Collections and outstanding payments'],['Workshop productivity','Job card turnaround and workload'],['Inventory movement','Stock usage and reorder signals']]
      ).map(([heading, body]) => <button className="shortcut-card" key={heading} onClick={() => setSelected({id:'PREVIEW',title:heading,subtitle:section,detail:body,status:'PREVIEW'})}><span>{heading}</span><small>{body}</small><ArrowRight size={17}/></button>)}</div>
    ) : (
      <div className="panel module-list-panel">
        <div className="module-list-header"><div><h2>All {section.toLowerCase()}</h2><p>{liveSections.includes(section) ? (loading ? 'Loading from backend…' : error ? 'Backend request failed' : records.length + ' live records') : records.length + ' sample records · API not connected'}</p></div>
          <div className="module-controls"><label className="module-filter"><SlidersHorizontal size={15}/><select value={filter} onChange={event => setFilter(event.target.value)}><option>All statuses</option>{statuses.map(status => <option key={status}>{status}</option>)}</select></label><button className="button button-primary" onClick={() => setCreating(true)}><Plus size={16}/> Create new</button></div>
        </div>
        {error && <div className="api-banner api-banner-error">{error}</div>}
        <div className="module-table-scroll"><table className="module-table"><thead><tr><th>REFERENCE</th><th>RECORD</th><th>DETAILS</th><th>STATUS</th><th>AMOUNT</th><th/></tr></thead>
          <tbody>{visible.map(record => <tr key={record.id} onClick={() => setSelected(record)}><td><b className="module-record-id">{record.id}</b></td><td><b className="module-record-title">{record.title}</b><small>{record.subtitle}</small></td><td>{record.detail}</td><td><span className={'module-status ' + record.status.toLowerCase().replaceAll('_','-').replaceAll(' ','-')}>{record.status.replaceAll('_',' ')}</span></td><td>{record.amount ?? '—'}</td><td><button className="module-view" aria-label={'View ' + record.id} onClick={event => {event.stopPropagation();setSelected(record)}}><Eye size={16}/></button></td></tr>)}</tbody>
        </table>{!loading && visible.length === 0 && <div className="module-empty"><Search size={20}/>{error ? 'Records could not be loaded.' : 'No records available.'}</div>}</div>
        <div className="module-list-footer"><span>Showing {visible.length} of {records.length} {liveSections.includes(section) ? 'live records' : 'sample records'}</span><span>{liveSections.includes(section) ? 'Backend API' : 'API integration pending'}</span></div>
      </div>
    )}
    {(selected || creating) && <div className="module-overlay" onClick={() => {setSelected(null);setCreating(false)}}><aside className="module-drawer" onClick={event => event.stopPropagation()}>
      <div className="module-drawer-head"><div><small>{creating ? 'CREATE PREVIEW' : 'RECORD DETAILS'}</small><h2>{creating ? 'New ' + section.replace(/s$/,'').toLowerCase() : selected?.id}</h2></div><button className="module-close" onClick={() => {setSelected(null);setCreating(false)}} aria-label="Close"><X size={19}/></button></div>
      {creating ? <><p className="module-drawer-copy">Create actions will be enabled when the backend workflow and permission contract are verified.</p><label className="module-field">Name or reference<input placeholder="Enter a name or reference"/></label><label className="module-field">Notes<textarea rows={4} placeholder="Add relevant details"/></label></> : <><h3>{selected?.title}</h3><p className="module-drawer-copy">{selected?.subtitle}</p><div className="module-detail-block"><small>Details</small><b>{selected?.detail}</b></div><div className="module-detail-block"><small>Status</small><b>{selected?.status}</b></div>{selected?.amount && <div className="module-detail-block"><small>Amount / quantity</small><b>{selected.amount}</b></div>}</>}
      <div className="module-demo-note">{liveSections.includes(section) ? 'Live backend data. Mutations are not enabled in this view.' : 'Preview content only. No backend data has been changed.'}</div><button className="button button-primary module-drawer-action" onClick={() => {setSelected(null);setCreating(false)}}>Close</button>
    </aside></div>}
  </section>
}
