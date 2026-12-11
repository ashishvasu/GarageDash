import type { JobCard } from '../api'

type Props = {
  value: string
  onChange: (value: string) => void
  options: JobCard[]
  customerFilter: string
  onCustomerFilterChange: (value: string) => void
  vehicleFilter: string
  onVehicleFilterChange: (value: string) => void
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  loading?: boolean
  serviceLabel?: string
}

export default function JobCardPicker({
  value, onChange, options, customerFilter, onCustomerFilterChange,
  vehicleFilter, onVehicleFilterChange, page, totalPages, onPageChange,
  loading = false, serviceLabel = 'Service work',
}: Props) {
  return <div className="ops-job-card-picker">
    <div className="workflow-grid">
      <label className="module-field">Filter by customer ID
        <input value={customerFilter} onChange={event => onCustomerFilterChange(event.target.value)} placeholder="Customer UUID (optional)" />
      </label>
      <label className="module-field">Filter by vehicle ID
        <input value={vehicleFilter} onChange={event => onVehicleFilterChange(event.target.value)} placeholder="Vehicle UUID (optional)" />
      </label>
    </div>
    <label className="module-field">Job card
      <select value={value} onChange={event => onChange(event.target.value)}>
        <option value="">Choose a job card</option>
        {options.map(job => <option key={job.id} value={job.id}>{job.id.slice(0, 8)} · {job.status.replaceAll('_', ' ')} · {job.reportedIssue || serviceLabel}</option>)}
      </select>
    </label>
    {totalPages > 1 && <div className="ops-pagination">
      <button type="button" className="button button-secondary" disabled={loading || page <= 0} onClick={() => onPageChange(Math.max(0, page - 1))}>Previous job cards</button>
      <span>Page {page + 1} of {totalPages}</span>
      <button type="button" className="button button-secondary" disabled={loading || page + 1 >= totalPages} onClick={() => onPageChange(page + 1)}>Next job cards</button>
    </div>}
  </div>
}
