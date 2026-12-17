import { useEffect, useState } from 'react'
import { garageApi, type Customer, type JobCard, type Vehicle } from '../api'

type Props = {
  garageId: string
  value: string
  onChange: (value: string) => void
  serviceLabel?: string
}

export default function JobCardPicker({ garageId, value, onChange, serviceLabel = 'Service work' }: Props) {
  const [query, setQuery] = useState('')
  const [customers, setCustomers] = useState<Customer[]>([])
  const [customerId, setCustomerId] = useState('')
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [vehicleId, setVehicleId] = useState('')
  const [jobs, setJobs] = useState<JobCard[]>([])
  const [jobPage, setJobPage] = useState(0)
  const [jobsHaveMore, setJobsHaveMore] = useState(false)
  const [searchLoading, setSearchLoading] = useState(false)
  const [jobsLoading, setJobsLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setCustomers([]); setCustomerId(''); setVehicles([]); setVehicleId(''); setJobs([]); setJobPage(0); setJobsHaveMore(false); onChange('')
    if (!garageId) return
    const term = query.trim()
    if (term.length < 2) { setSearchLoading(false); setError(''); return }
    setSearchLoading(true); setError('')
    const timer = window.setTimeout(() => {
      garageApi.customers(garageId, 0, 10, term).then(rows => {
        if (!cancelled) setCustomers(rows)
      }).catch(reason => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : 'Customer search failed.')
      }).finally(() => { if (!cancelled) setSearchLoading(false) })
    }, 250)
    return () => { cancelled = true; window.clearTimeout(timer) }
  }, [garageId, query])

  useEffect(() => {
    let cancelled = false
    setVehicles([]); setVehicleId(''); setJobs([]); onChange('')
    if (!garageId || !customerId) return
    setJobsLoading(true); setError('')
    Promise.all([
      garageApi.vehicles(garageId, customerId),
      garageApi.jobCards(garageId, ['OPEN','IN_PROGRESS','READY_FOR_DELIVERY','CLOSED','CANCELLED'], 0, 50, customerId),
    ]).then(([vehicleRows, jobPage]) => {
      if (cancelled) return
      setVehicles(vehicleRows)
      setJobs(jobPage.content)
      setJobPage(jobPage.number ?? 0)
      setJobsHaveMore(jobPage.hasNext ?? !jobPage.last)
    }).catch(reason => {
      if (!cancelled) setError(reason instanceof Error ? reason.message : 'Unable to load this customer’s job cards.')
    }).finally(() => { if (!cancelled) setJobsLoading(false) })
    return () => { cancelled = true }
  }, [garageId, customerId])

  const loadMoreJobs = async () => {
    if (!garageId || !customerId || jobsLoading || !jobsHaveMore) return
    setJobsLoading(true); setError('')
    try {
      const nextPage = jobPage + 1
      const result = await garageApi.jobCards(garageId, ['OPEN','IN_PROGRESS','READY_FOR_DELIVERY','CLOSED','CANCELLED'], nextPage, 50, customerId)
      setJobs(current => [...current, ...result.content])
      setJobPage(result.number ?? nextPage)
      setJobsHaveMore(result.hasNext ?? !result.last)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load more job cards.')
    } finally { setJobsLoading(false) }
  }

  const visibleJobs = jobs.filter(job => !vehicleId || job.vehicleId === vehicleId)
  const selectedCustomer = customers.find(customer => customer.id === customerId)

  return <div className="ops-job-card-picker">
    <label className="module-field">Find customer by name or phone
      <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Start typing a customer name or phone number" autoComplete="off" />
    </label>
    {customers.length > 0 && !customerId && <label className="module-field">Customer
      <select value="" onChange={event => setCustomerId(event.target.value)}>
        <option value="">Select a customer</option>
        {customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name} · {customer.phone || customer.email || 'No contact'}</option>)}
      </select>
    </label>}
    {customerId && <div className="ops-picker-context"><b>{selectedCustomer?.name || 'Selected customer'}</b><span>{selectedCustomer?.phone || selectedCustomer?.email || ''}</span><button type="button" onClick={() => {setCustomerId('');setCustomers([]);setQuery('')}}>Change customer</button></div>}
    {customerId && <label className="module-field">Vehicle
      <select value={vehicleId} onChange={event => {setVehicleId(event.target.value);onChange('')}}>
        <option value="">All vehicles</option>
        {vehicles.map(vehicle => <option key={vehicle.id} value={vehicle.id}>{vehicle.registrationNumber} · {vehicle.make} {vehicle.model}</option>)}
      </select>
    </label>}
    {customerId && <label className="module-field">Job card
      <select value={value} onChange={event => onChange(event.target.value)} disabled={jobsLoading || visibleJobs.length === 0}>
        <option value="">{jobsLoading ? 'Loading job cards…' : visibleJobs.length ? 'Choose a job card' : 'No eligible job cards found'}</option>
        {visibleJobs.map(job => {
          const vehicle = vehicles.find(row => row.id === job.vehicleId)
          return <option key={job.id} value={job.id}>{vehicle?.registrationNumber || 'Vehicle'} · {job.status.replaceAll('_',' ')} · {job.reportedIssue || serviceLabel}</option>
        })}
      </select>
    </label>}
    {customerId && jobsHaveMore && <button type="button" className="button button-secondary" disabled={jobsLoading} onClick={() => void loadMoreJobs()}>{jobsLoading ? 'Loading…' : 'Load more job cards'}</button>}
    {(searchLoading || jobsLoading) && <p className="workflow-hint" aria-live="polite">{searchLoading ? 'Searching customers…' : 'Loading job cards…'}</p>}
    {error && <div className="api-banner api-banner-error" role="alert">{error}</div>}
    {!searchLoading && query.trim().length >= 2 && customers.length === 0 && !customerId && !error && <p className="workflow-hint">No matching customer. Try another name or phone number.</p>}
  </div>
}
