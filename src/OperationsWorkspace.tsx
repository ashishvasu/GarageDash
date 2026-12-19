import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import JobCardPicker from './operations/JobCardPicker'
import OperationalRegisterRow from './operations/OperationalRegisterRow'
import OperationalRegister from './operations/OperationalRegister'
import WorkOrderItemRow from './operations/WorkOrderItemRow'
import { ApiError, garageApi, type GarageServiceType, type DashboardSummary, type DashboardRevenue, type Invoice, type InvoicePayment, type WorkOrder, type JobCard, type Customer, type Vehicle, type WorkingHour, type GarageClosure, type RevenueTransaction, type Page } from './api'

function formatINR(paise: number) { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(paise / 100) }


type Props = { section: string; garageId?: string }
const itemTypes = ['LABOUR', 'PART', 'SERVICE', 'OTHER'] as const
const transferStatuses = ['REQUESTED','SCHEDULED','DRIVER_ASSIGNED','EN_ROUTE_TO_PICKUP','PICKED_UP','AT_GARAGE','READY_FOR_DROP','EN_ROUTE_TO_CUSTOMER','DELIVERED','CANCELLED']

export default function OperationsWorkspace({ section, garageId }: Props) {
  const [jobCardId, setJobCardId] = useState('')
  const [resourceId, setResourceId] = useState('')
  const [inspectionId, setInspectionId] = useState('')
  const [estimateId, setEstimateId] = useState('')
  const [quoteId, setQuoteId] = useState('')
  const [transferId, setTransferId] = useState('')
  const [bookingId, setBookingId] = useState('')
  const [itemId, setItemId] = useState('')
  const [serviceId, setServiceId] = useState('')
  const [description, setDescription] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [unitPrice, setUnitPrice] = useState('0')
  const [discount, setDiscount] = useState('0')
  const [tax, setTax] = useState('0')
  const [notes, setNotes] = useState('')
  const [itemType, setItemType] = useState<typeof itemTypes[number]>('LABOUR')
  const [inspectionCategory, setInspectionCategory] = useState('EXTERIOR')
  const [inspectionCondition, setInspectionCondition] = useState('GOOD')
  const [checklistItem, setChecklistItem] = useState('')
  const [recommendedAction, setRecommendedAction] = useState('')
  const [estimatedCost, setEstimatedCost] = useState('0')
  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'CASH'|'UPI'|'CARD'|'BANK_TRANSFER'>('UPI')
  const [paymentReference, setPaymentReference] = useState('')
  const [workItemDrafts, setWorkItemDrafts] = useState<Record<string, { actualQuantity: string; technicianNotes: string }>>({})
  const [paymentOutcomeUnknown, setPaymentOutcomeUnknown] = useState(false)
  const [registerStatus, setRegisterStatus] = useState('ALL')
  const [registerSearch, setRegisterSearch] = useState('')
  const [registerFromDate, setRegisterFromDate] = useState('')
  const [registerToDate, setRegisterToDate] = useState('')
  const [transferType, setTransferType] = useState<'PICKUP'|'DROP'>('PICKUP')
  const [transferAddress, setTransferAddress] = useState('')
  const [transferLat, setTransferLat] = useState('')
  const [transferLng, setTransferLng] = useState('')
  const [transferDistance, setTransferDistance] = useState('')
  const [transferSchedule, setTransferSchedule] = useState('')
  const [transferStatus, setTransferStatus] = useState('REQUESTED')
  const [personId, setPersonId] = useState('')
  const [otpPurpose, setOtpPurpose] = useState<'PICKUP'|'DELIVERY'|'CUSTOMER_REGISTRATION'>('PICKUP')
  const [otp, setOtp] = useState('')
  const [otpVerified, setOtpVerified] = useState(false)
  const [paymentIdempotencyKey, setPaymentIdempotencyKey] = useState<string | null>(null)
  const [proofType, setProofType] = useState<'PICKUP'|'DELIVERY'>('PICKUP')
  const [odometer, setOdometer] = useState('')
  const [fuelLevel, setFuelLevel] = useState('')
  const [evidenceUrl, setEvidenceUrl] = useState('')
  const [trackingToken, setTrackingToken] = useState('')
  const [trackingLatitude, setTrackingLatitude] = useState('')
  const [trackingLongitude, setTrackingLongitude] = useState('')
  const [trackingAccuracy, setTrackingAccuracy] = useState('')
  const [serviceType, setServiceType] = useState<GarageServiceType>('GENERAL_SERVICE')
  const [serviceCategory, setServiceCategory] = useState('GENERAL')
  const [serviceName, setServiceName] = useState('General Service')
  const [serviceDuration, setServiceDuration] = useState('60')
  const [servicePrice, setServicePrice] = useState('0')
  const [serviceActive, setServiceActive] = useState(true)
  const [serviceRows, setServiceRows] = useState<any[]>([])
  const [capacity, setCapacity] = useState('')
  const [capacityLoaded, setCapacityLoaded] = useState(false)
  const [workingHoursRows, setWorkingHoursRows] = useState<WorkingHour[]>([])
  const [closureRows, setClosureRows] = useState<GarageClosure[]>([])
  const [workingDay, setWorkingDay] = useState('MONDAY')
  const [openTime, setOpenTime] = useState('')
  const [closeTime, setCloseTime] = useState('')
  const [dayClosed, setDayClosed] = useState(false)
  const [closureDate, setClosureDate] = useState('')
  const [closureReason, setClosureReason] = useState('')
  const [garageName, setGarageName] = useState('')
  const [garagePhone, setGaragePhone] = useState('')
  const [garageEmail, setGarageEmail] = useState('')
  const [capabilities, setCapabilities] = useState<any[]>([])
  const [billingCapabilityEnabled, setBillingCapabilityEnabled] = useState<boolean | null>(null)
  const [paymentsCapabilityEnabled, setPaymentsCapabilityEnabled] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [reportSummary, setReportSummary] = useState<DashboardSummary | null>(null)
  const [reportRevenue, setReportRevenue] = useState<DashboardRevenue | null>(null)
  const [reportFromDate, setReportFromDate] = useState(() => { const date = new Date(); date.setDate(date.getDate() - 29); return date.toLocaleDateString('en-CA') })
  const [reportToDate, setReportToDate] = useState(() => new Date().toLocaleDateString('en-CA'))
  const [reportLoading, setReportLoading] = useState(false)
  const [reportTransactions, setReportTransactions] = useState<Page<RevenueTransaction> | null>(null)
  const [reportTransactionPage, setReportTransactionPage] = useState(0)
  const [reportPaymentStatus, setReportPaymentStatus] = useState('ALL')
  const [invoiceRows, setInvoiceRows] = useState<Invoice[]>([])
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null)
  const [invoicePaymentsRows, setInvoicePaymentsRows] = useState<InvoicePayment[]>([])
  const [workOrderRows, setWorkOrderRows] = useState<WorkOrder[]>([])
  const [selectedWorkOrder, setSelectedWorkOrder] = useState<WorkOrder | null>(null)
  const [selectedJobContext, setSelectedJobContext] = useState<{customer?:Customer;vehicle?:Vehicle} | null>(null)
  const [registerJobContexts, setRegisterJobContexts] = useState<Record<string, { customer?: Customer; vehicle?: Vehicle }>>({})
  const [listLoading, setListLoading] = useState(false)
  const [operationalPage, setOperationalPage] = useState(0)
  const [operationalTotalPages, setOperationalTotalPages] = useState(0)
  const [listError, setListError] = useState('')
  const invoiceRequestId = useRef(0)
  const workOrderRequestId = useRef(0)
  const activeGarageId = useRef(garageId)

  const run = async (label: string, operation: () => Promise<unknown>) => {
    if (!garageId) { setError('No active garage membership is available.'); return }
    setBusy(true); setError(''); setMessage('')
    try { const value = await operation(); if (value && typeof value === 'object' && !Array.isArray(value) && 'id' in value && typeof (value as {id?:unknown}).id === 'string') setResourceId((value as {id:string}).id); setMessage(label + ' completed successfully.'); return true }
    catch (e) { setError(e instanceof Error ? e.message : 'The backend request failed.'); return false }
    finally { setBusy(false) }
  }
  const submit = (fn: () => Promise<unknown>, label: string) => (event: FormEvent) => { event.preventDefault(); void run(label, fn) }
  const field = (label: string, value: string, set: (v: string) => void, type = 'text', disabled = false) => <label className="module-field">{label}<input type={type} value={value} disabled={disabled} onChange={e => set(e.target.value)} /></label>
  const select = <T extends string,>(label: string, value: T, set: (v: T) => void, values: readonly T[], disabled = false) => <label className="module-field">{label}<select value={value} disabled={disabled} onChange={e => set(e.target.value as T)}>{values.map(v => <option key={v} value={v}>{v.replaceAll('_',' ')}</option>)}</select></label>
  const button = (label: string, action: () => Promise<unknown>, disabled = false) => <button type="button" className="button button-secondary" disabled={busy || disabled} onClick={() => void run(label, action)}>{label}</button>

  useEffect(() => {
    setOtpVerified(false)
  }, [resourceId, transferId, otpPurpose, otp])

  useEffect(() => {
    setResourceId(''); setInspectionId(''); setEstimateId(''); setQuoteId(''); setTransferId(''); setBookingId(''); setItemId(''); setServiceId(''); setJobCardId(''); setNotes('')
    setSelectedInvoice(null); setSelectedWorkOrder(null); setSelectedJobContext(null)
    setInvoicePaymentsRows([]); setPaymentAmount(''); setPaymentReference('')
    setPaymentIdempotencyKey(null); setPaymentOutcomeUnknown(false); setWorkItemDrafts({}); setRegisterStatus('ALL'); setOperationalPage(0)
    setError(''); setMessage('')
  }, [section])

  // Clear tenant-scoped data and invalidate in-flight detail requests on garage switch.
  useEffect(() => {
    if (activeGarageId.current === garageId) return
    activeGarageId.current = garageId
    invoiceRequestId.current += 1
    workOrderRequestId.current += 1
    setSelectedInvoice(null)
    setInvoicePaymentsRows([])
    setSelectedWorkOrder(null)
    setSelectedJobContext(null)
    setInvoiceRows([])
    setWorkOrderRows([])
    setResourceId('')
    setJobCardId('')
    setPaymentIdempotencyKey(null)
    setPaymentAmount('')
    setPaymentReference('')
    setPaymentOutcomeUnknown(false)
    setWorkItemDrafts({})
    setRegisterStatus('ALL')
    setError('')
    setMessage('')
    setListError('')
    setOperationalPage(0)
    setOperationalTotalPages(0)
  }, [garageId])

  useEffect(() => {
    if (!garageId || section !== 'Reports') return
    let cancelled = false
    if (!reportFromDate || !reportToDate || reportFromDate > reportToDate) {
      setReportRevenue(null)
      setError('Choose a valid report date range. The start date must not be after the end date.')
      return
    }
    setReportLoading(true)
    setError('')
    Promise.allSettled([
      garageApi.dashboardSummary(garageId),
      garageApi.dashboardRevenue(garageId, reportFromDate, reportToDate),
    ]).then(([summary, revenue]) => {
      if (cancelled) return
      if (summary.status === 'fulfilled') setReportSummary(summary.value)
      else setError(summary.reason instanceof Error ? summary.reason.message : 'Dashboard summary is unavailable')
      if (revenue.status === 'fulfilled') setReportRevenue(revenue.value)
      else setError(revenue.reason instanceof Error ? revenue.reason.message : 'Revenue report is unavailable')
    }).finally(() => { if (!cancelled) setReportLoading(false) })
    return () => { cancelled = true }
  }, [garageId, section, reportFromDate, reportToDate])

  useEffect(() => {
    if (!garageId || section !== 'Reports' || !reportFromDate || !reportToDate || reportFromDate > reportToDate) {
      setReportTransactions(null)
      return
    }
    let cancelled = false
    garageApi.revenueTransactions(garageId, reportFromDate, reportToDate, reportTransactionPage, 20, reportPaymentStatus)
      .then(page => { if (!cancelled) setReportTransactions(page) })
      .catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : 'Revenue transactions are unavailable') })
    return () => { cancelled = true }
  }, [garageId, section, reportFromDate, reportToDate, reportTransactionPage, reportPaymentStatus])

  useEffect(() => {
    if (!garageId || section !== 'Settings') return
    let cancelled = false
    garageApi.garage(garageId).then(row => { if (!cancelled) { setGarageName(row.name || ''); setGaragePhone(row.phone || ''); setGarageEmail(row.email || '') } }).catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : 'Unable to load garage profile') })
    garageApi.garageServices(garageId, false).then(rows => { if (!cancelled) setServiceRows(rows) }).catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : 'Unable to load services') })
    garageApi.capabilities(garageId).then(rows => { if (!cancelled) setCapabilities(rows) }).catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : 'Unable to load capabilities') })
    garageApi.garageCapacity(garageId).then(row => { if (!cancelled) { setCapacity(String(row.serviceBays)); setCapacityLoaded(true) } }).catch(e => { if (!cancelled) { setCapacityLoaded(false); setError(e instanceof Error ? e.message : 'Unable to load garage capacity') } })
    garageApi.workingHours(garageId).then(rows => { if (!cancelled) setWorkingHoursRows(rows) }).catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : 'Unable to load working hours') })
    garageApi.garageClosures(garageId).then(rows => { if (!cancelled) setClosureRows(rows) }).catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : 'Unable to load garage closures') })
    return () => { cancelled = true }
  }, [garageId, section])

  useEffect(() => {
    const selected = workingHoursRows.find(row => row.day === workingDay)
    if (!selected) return
    setDayClosed(selected.closed)
    setOpenTime(selected.openTime || '')
    setCloseTime(selected.closeTime || '')
  }, [workingDay, workingHoursRows])

  useEffect(() => {
    if (!garageId || !['Invoices', 'Payments'].includes(section)) {
      setBillingCapabilityEnabled(null)
      setPaymentsCapabilityEnabled(null)
      return
    }
    let cancelled = false
    setBillingCapabilityEnabled(null)
    setPaymentsCapabilityEnabled(null)
    garageApi.capabilities(garageId).then(rows => {
      if (cancelled) return
      setBillingCapabilityEnabled(rows.some(row => row.key === 'BILLING' && row.enabled))
      setPaymentsCapabilityEnabled(rows.some(row => row.key === 'PAYMENTS' && row.enabled))
    }).catch(() => {
      if (!cancelled) {
        setBillingCapabilityEnabled(false)
        setPaymentsCapabilityEnabled(false)
      }
    })
    return () => { cancelled = true }
  }, [garageId, section])

  useEffect(() => {
    if (!garageId || !['Invoices','Payments','Work Orders'].includes(section)) return
    if ((section === 'Invoices' || section === 'Payments') && billingCapabilityEnabled !== true) { setInvoiceRows([]); setListLoading(false); setListError(''); return }
    let cancelled = false
    setListLoading(true)
    setListError('')
    const selectedStatus = registerStatus === 'ALL' ? undefined : registerStatus
    const load = section === 'Work Orders'
      ? garageApi.workOrders(garageId, selectedStatus as WorkOrder['status'] | undefined, operationalPage, 20)
      : garageApi.invoices(garageId, selectedStatus as Invoice['status'] | undefined, operationalPage, 20)
    load.then(page => {
      if (cancelled) return
      setOperationalTotalPages(page.totalPages)
      if (section === 'Work Orders') setWorkOrderRows(page.content as WorkOrder[])
      else setInvoiceRows(page.content as Invoice[])
    }).catch(error => {
      if (!cancelled) setListError(error instanceof Error ? error.message : 'The operational list could not be loaded.')
    }).finally(() => { if (!cancelled) setListLoading(false) })
    return () => { cancelled = true }
  }, [garageId, section, operationalPage, registerStatus, billingCapabilityEnabled])


  const loadJobContext = async (jobId: string, selectedGarageId: string) => {
    const job = await garageApi.jobCard(selectedGarageId, jobId)
    const [customer, vehicles] = await Promise.all([
      garageApi.customer(selectedGarageId, job.customerId),
      garageApi.vehicles(selectedGarageId, job.customerId),
    ])
    return { customer, vehicle: vehicles.find(vehicle => vehicle.id === job.vehicleId) }
  }

  // Enrich each visible register row from existing garage-scoped read endpoints.
  // Deduplicate customer/vehicle lookups per page and ignore responses from stale pages/garages.
  useEffect(() => {
    if (!garageId || !['Invoices', 'Payments', 'Work Orders'].includes(section)) {
      setRegisterJobContexts({})
      return
    }
    let cancelled = false
    const rows = section === 'Work Orders' ? workOrderRows : invoiceRows
    const jobs = [...new Map(rows.map(row => [row.jobCardId, row.jobCardId])).values()]
    if (jobs.length === 0) { setRegisterJobContexts({}); return }
    setRegisterJobContexts({})
    const load = async () => {
      const jobCards = await Promise.all(jobs.map(async jobId => {
        try { return await garageApi.jobCard(garageId, jobId) } catch { return null }
      }))
      const customerIds = [...new Set(jobCards.filter((job): job is JobCard => job !== null).map(job => job.customerId))]
      const customerData = await Promise.all(customerIds.map(async customerId => {
        try {
          const [customer, vehicles] = await Promise.all([garageApi.customer(garageId, customerId), garageApi.vehicles(garageId, customerId)])
          return { customerId, customer, vehicles }
        } catch { return { customerId, customer: undefined, vehicles: [] as Vehicle[] } }
      }))
      if (cancelled) return
      const customers = new Map(customerData.map(item => [item.customerId, item.customer]))
      const vehicles = new Map(customerData.flatMap(item => item.vehicles.map(vehicle => [vehicle.id, vehicle] as const)))
      const contexts: Record<string, { customer?: Customer; vehicle?: Vehicle }> = {}
      jobCards.forEach(job => {
        if (job) contexts[job.id] = { customer: customers.get(job.customerId), vehicle: vehicles.get(job.vehicleId) }
      })
      setRegisterJobContexts(contexts)
    }
    void load()
    return () => { cancelled = true }
  }, [garageId, section, invoiceRows, workOrderRows])

  const selectInvoice = async (invoice: Invoice) => {
    if (!garageId) return
    if (paymentOutcomeUnknown && selectedInvoice?.id !== invoice.id) {
      setError('Resolve the pending payment outcome before switching invoices. Retry the same payment with its retained idempotency key.')
      return
    }
    const requestId = ++invoiceRequestId.current
    const selectedGarageId = garageId
    setSelectedInvoice(invoice)
    setSelectedJobContext(null)
    setInvoicePaymentsRows([])
    setResourceId(invoice.id)
    setError('')
    setMessage('')
    try {
      const [fresh, payments] = await Promise.all([
        garageApi.invoice(selectedGarageId, invoice.id),
        paymentsCapabilityEnabled ? garageApi.invoicePayments(selectedGarageId, invoice.id) : Promise.resolve([] as InvoicePayment[]),
      ])
      if (requestId !== invoiceRequestId.current || activeGarageId.current !== selectedGarageId) return
      setSelectedInvoice(fresh)
      setInvoicePaymentsRows(payments)
      void loadJobContext(invoice.jobCardId, selectedGarageId).then(context => {
        if (requestId === invoiceRequestId.current && activeGarageId.current === selectedGarageId) setSelectedJobContext(context)
      }).catch(() => {
        if (requestId === invoiceRequestId.current && activeGarageId.current === selectedGarageId) setSelectedJobContext(null)
      })
    } catch (e) {
      if (requestId !== invoiceRequestId.current || activeGarageId.current !== selectedGarageId) return
      setError(e instanceof Error ? e.message : 'Unable to load invoice details.')
    }
  }

  const selectWorkOrder = async (order: WorkOrder) => {
    if (!garageId) return
    const requestId = ++workOrderRequestId.current
    const selectedGarageId = garageId
    setSelectedWorkOrder(order)
    setSelectedJobContext(null)
    setResourceId(order.id)
    setError('')
    try {
      const detail = await garageApi.workOrder(selectedGarageId, order.id)
      if (requestId !== workOrderRequestId.current || activeGarageId.current !== selectedGarageId) return
      setSelectedWorkOrder(detail)
      void loadJobContext(order.jobCardId, selectedGarageId).then(context => {
        if (requestId === workOrderRequestId.current && activeGarageId.current === selectedGarageId) setSelectedJobContext(context)
      }).catch(() => {
        if (requestId === workOrderRequestId.current && activeGarageId.current === selectedGarageId) setSelectedJobContext(null)
      })
    } catch (e) {
      if (requestId !== workOrderRequestId.current || activeGarageId.current !== selectedGarageId) return
      setError(e instanceof Error ? e.message : 'Unable to load work order details.')
    }
  }
  const refreshOperationalLists = async () => {
    if (!garageId) return
    if (section === 'Work Orders') {
      const page = await garageApi.workOrders(garageId, registerStatus === 'ALL' ? undefined : registerStatus as WorkOrder['status'], operationalPage, 20)
      setWorkOrderRows(page.content)
      setOperationalTotalPages(page.totalPages)
    } else {
      const page = await garageApi.invoices(garageId, registerStatus === 'ALL' ? undefined : registerStatus as Invoice['status'], operationalPage, 20)
      setInvoiceRows(page.content)
      setOperationalTotalPages(page.totalPages)
    }
  }

  const pagination = <div className="ops-pagination"><button type="button" className="button button-secondary" disabled={listLoading || operationalPage <= 0} onClick={() => setOperationalPage(page => Math.max(0, page - 1))}>Previous</button><span>Page {operationalPage + 1}{operationalTotalPages > 0 ? ` of ${operationalTotalPages}` : ''}</span><button type="button" className="button button-secondary" disabled={listLoading || operationalTotalPages === 0 || operationalPage + 1 >= operationalTotalPages} onClick={() => setOperationalPage(page => page + 1)}>Next</button></div>
  const registerFilter = <><label className="module-field ops-register-filter">Status<select value={registerStatus} onChange={event => { setRegisterStatus(event.target.value); setOperationalPage(0); setSelectedInvoice(null); setSelectedWorkOrder(null) }}><option value="ALL">All statuses</option>{(section === 'Work Orders' ? ['OPEN','IN_PROGRESS','ON_HOLD','COMPLETED','CANCELLED'] : ['DRAFT','ISSUED','PARTIALLY_PAID','PAID','CANCELLED']).map(status => <option key={status} value={status}>{status.replaceAll('_',' ')}</option>)}</select></label><label className="module-field ops-register-filter">Search this page<input type="search" value={registerSearch} onChange={event=>setRegisterSearch(event.target.value)} placeholder="Invoice / job card ID"/></label><label className="module-field ops-register-filter">From<input type="date" value={registerFromDate} onChange={event=>setRegisterFromDate(event.target.value)}/></label><label className="module-field ops-register-filter">To<input type="date" min={registerFromDate || undefined} value={registerToDate} onChange={event=>setRegisterToDate(event.target.value)}/></label></>

  const matchesRegisterFilters = (row: Invoice | WorkOrder) => {
    const query = registerSearch.trim().toLowerCase()
    const searchable = [row.id, row.jobCardId, row.status].join(' ').toLowerCase()
    const createdDate = row.createdAt
    const day = createdDate ? new Date(createdDate).toLocaleDateString('en-CA') : ''
    return (!query || searchable.includes(query)) && (!registerFromDate || day >= registerFromDate) && (!registerToDate || day <= registerToDate)
  }
  const visibleInvoiceRows = invoiceRows.filter(matchesRegisterFilters)
  const visibleWorkOrderRows = workOrderRows.filter(matchesRegisterFilters)

  const titleMap: Record<string,string> = {
    'Quotes & Estimates':'Estimates and quotes','Work Orders':'Work orders','Invoices':'Invoices',
    Payments:'Payments','Pickup & Drop':'Pickup and drop operations',Settings:'Garage configuration',
    Reports:'Reports','Bookings':'Booking lookup and management',
  }
  const heading = titleMap[section] ?? section
  const subheading = section === 'Reports'
    ? 'Review live workshop, booking and revenue performance for your garage.'
    : 'Actions below call the live backend. These resources are created and retrieved in their parent-resource context; no mock records are shown.'

  let panel: ReactNode = null
  if (section === 'Quotes & Estimates') panel = <>
    <section className="panel workflow-panel"><h2>Vehicle inspection</h2><p>Create an inspection, add checklist findings, retrieve the inspection and mark it complete. The inspection item IDs are then used to create a quote.</p>
      {field('Job card ID',jobCardId,setJobCardId)}{field('Inspection ID',inspectionId,setInspectionId)}{field('Overall notes',notes,setNotes)}
      <div className="workflow-actions">{button('Create inspection',async()=>{const created=await garageApi.createInspection(garageId!,jobCardId,notes);setInspectionId((created as {id:string}).id);return created},!jobCardId)}{button('Load inspection',()=>garageApi.inspection(garageId!,inspectionId),!inspectionId)}{button('Complete inspection',()=>garageApi.completeInspection(garageId!,inspectionId),!inspectionId)}</div>
      <div className="workflow-grid">{select('Category',inspectionCategory,setInspectionCategory,['ENGINE','BRAKES','TYRES','BATTERY','AC','ELECTRICAL','EXTERIOR','INTERIOR'])}{select('Condition',inspectionCondition,setInspectionCondition,['GOOD','ATTENTION_REQUIRED','CRITICAL','NOT_CHECKED'])}{field('Checklist item',checklistItem,setChecklistItem)}{field('Recommended action',recommendedAction,setRecommendedAction)}{field('Estimated cost (paise)',estimatedCost,setEstimatedCost,'number')}</div>
      <div className="workflow-actions">{button('Add checklist finding',()=>garageApi.addInspectionItems(garageId!,inspectionId,[{category:inspectionCategory,checklistItem,condition:inspectionCondition,notes,recommendedAction,estimatedCost:Number(estimatedCost)}]),!inspectionId || !checklistItem)}{button('Update checklist item',()=>garageApi.updateInspectionItem(garageId!,inspectionId,itemId,{category:inspectionCategory,checklistItem,condition:inspectionCondition,notes,recommendedAction,estimatedCost:Number(estimatedCost)}),!inspectionId || !itemId || !checklistItem)}</div>
    </section>
    <section className="panel workflow-panel"><h2>Estimates</h2><p>Create, retrieve, edit line items and transition estimate status.</p>
      <form onSubmit={submit(async () => { const created = await garageApi.createEstimate(garageId!, jobCardId, notes); setEstimateId((created as {id:string}).id); return created }, 'Estimate creation')}>{field('Job card ID',jobCardId,setJobCardId)}{field('Notes',notes,setNotes)}<button className="button button-primary" disabled={busy || !jobCardId}>Create estimate</button></form>
      <div className="workflow-actions">{button('Load estimate',()=>garageApi.estimate(garageId!,estimateId),!estimateId)}{button('Send',()=>garageApi.estimateAction(garageId!,estimateId,'send'),!estimateId)}{button('Approve',()=>garageApi.estimateAction(garageId!,estimateId,'approve'),!estimateId)}{button('Reject',()=>garageApi.estimateAction(garageId!,estimateId,'reject'),!estimateId)}{button('Cancel',()=>garageApi.estimateAction(garageId!,estimateId,'cancel'),!estimateId)}</div>
      <div className="workflow-grid">{field('Estimate ID',estimateId,setEstimateId)}{select('Line item type',itemType,setItemType,itemTypes)}{field('Description',description,setDescription)}{field('Quantity',quantity,setQuantity,'number')}{field('Unit price (paise)',unitPrice,setUnitPrice,'number')}{field('Discount (paise)',discount,setDiscount,'number')}{field('Tax (paise)',tax,setTax,'number')}</div>
      <div className="workflow-actions">{button('Add estimate item',()=>garageApi.addEstimateItem(garageId!,estimateId,{type:itemType,description,quantity:Number(quantity),unitPrice:Number(unitPrice),discount:Number(discount),tax:Number(tax)}),!estimateId || !description)}{button('Update estimate item',()=>garageApi.updateEstimateItem(garageId!,estimateId,itemId,{type:itemType,description,quantity:Number(quantity),unitPrice:Number(unitPrice),discount:Number(discount),tax:Number(tax)}),!estimateId || !itemId || !description)}{button('Delete estimate item',()=>{if(!window.confirm('Delete this estimate line item?')) return Promise.resolve({cancelled:true});return garageApi.deleteEstimateItem(garageId!,estimateId,itemId)},!estimateId || !itemId)}</div>
    </section>
    <section className="panel workflow-panel"><h2>Quotes</h2><p>Quote creation is based on completed inspection items and configured garage services.</p>
      {field('Job card ID',jobCardId,setJobCardId)}{field('Inspection item ID',itemId,setItemId)}{field('Garage service ID',serviceId,setServiceId)}{select('Quote item type',itemType,setItemType,itemTypes)}{field('Quantity',quantity,setQuantity,'number')}{field('Discount (paise)',discount,setDiscount,'number')}{field('Quote notes',notes,setNotes)}
      <div className="workflow-actions">{button('Create quote from inspection item',async()=>{const created=await garageApi.createQuote(garageId!,jobCardId,{notes,items:[{inspectionItemId:itemId,serviceId,type:itemType,quantity:Number(quantity),discount:Number(discount)}]});setQuoteId((created as {id:string}).id);return created},!jobCardId || !itemId || !serviceId)}{button('Add quote item',()=>garageApi.addQuoteItem(garageId!,quoteId,{serviceId,type:itemType,quantity:Number(quantity),discount:Number(discount)}),!quoteId || !serviceId)}{button('Send quote',()=>garageApi.quoteAction(garageId!,quoteId,'send'),!quoteId)}{button('Cancel quote',()=>garageApi.quoteAction(garageId!,quoteId,'cancel'),!quoteId)}</div>
      <p className="workflow-hint">The quote API has create/add/send/cancel routes but no quote GET-by-ID route in the current backend. The create response is shown below.</p>
    </section>
  </>
  else if (section === 'Work Orders') panel = <>
    <OperationalRegister title="Workshop work queue" description="Track active work, planned parts and labour, and completion progress." count={workOrderRows.length} loading={listLoading} filter={registerFilter} error={listError} emptyMessage="No work orders found. Create one from an active job card below." pagination={operationalTotalPages > 1 ? pagination : undefined}>
      {visibleWorkOrderRows.map(order=><OperationalRegisterRow key={order.id} selected={selectedWorkOrder?.id===order.id} onClick={()=>void selectWorkOrder(order)} title={registerJobContexts[order.jobCardId]?.customer?.name || 'Customer unavailable'} subtitle={registerJobContexts[order.jobCardId]?.vehicle ? `${registerJobContexts[order.jobCardId]?.vehicle?.registrationNumber} · ${registerJobContexts[order.jobCardId]?.vehicle?.make} ${registerJobContexts[order.jobCardId]?.vehicle?.model}` : `Job card ${order.jobCardId.slice(0,8)} · ${order.items.length} line items`} status={order.status} total={formatINR(order.items.reduce((sum,item)=>sum+item.unitPrice*item.plannedQuantity-item.discount+item.tax,0))} />)}
    </OperationalRegister>
    <section className="panel workflow-panel"><h2>Create work order</h2><p>Start from an existing job card. No IDs need to be copied from another screen.</p>
      <JobCardPicker garageId={garageId!} value={jobCardId} onChange={setJobCardId} />
      {button('Create work order',async()=>{const created=await garageApi.createWorkOrder(garageId!,jobCardId);setSelectedWorkOrder(created);setResourceId(created.id);await refreshOperationalLists();return created},!jobCardId)}
    </section>
    {selectedWorkOrder && <section className="panel workflow-panel"><div className="ops-section-heading"><div><h2>Work order detail</h2><p>{selectedJobContext?.customer?.name || 'Customer details unavailable'} · {selectedJobContext?.vehicle ? `${selectedJobContext.vehicle.registrationNumber} · ${selectedJobContext.vehicle.make} ${selectedJobContext.vehicle.model}` : 'Vehicle details unavailable'} · Job card {selectedWorkOrder.jobCardId.slice(0,8)} · Updated {new Date(selectedWorkOrder.updatedAt).toLocaleString('en-IN')}</p></div><span className={'ops-status '+selectedWorkOrder.status.toLowerCase().replaceAll('_','-')}>{selectedWorkOrder.status.replaceAll('_',' ')}</span></div>
      <div className="ops-line-list">{selectedWorkOrder.items.map(item=>{const draft=workItemDrafts[item.id]??{actualQuantity:String(item.plannedQuantity),technicianNotes:''};return <WorkOrderItemRow key={item.id} item={item} actualQuantity={draft.actualQuantity} technicianNotes={draft.technicianNotes} busy={busy} formatINR={formatINR} onActualQuantityChange={value=>setWorkItemDrafts(rows=>({...rows,[item.id]:{...draft,actualQuantity:value}}))} onTechnicianNotesChange={value=>setWorkItemDrafts(rows=>({...rows,[item.id]:{...draft,technicianNotes:value}}))} onComplete={()=>void run('Work item completion',async()=>{const actual=Number(draft.actualQuantity);if(!Number.isFinite(actual)||actual<=0)throw new Error('Actual quantity must be greater than zero.');if(actual>item.plannedQuantity)throw new Error('Actual quantity cannot exceed the planned quantity.');const updated=await garageApi.completeWorkOrderItem(garageId!,selectedWorkOrder.id,item.id,{actualQuantity:actual,technicianNotes:draft.technicianNotes.trim()||undefined});const detail=await garageApi.workOrder(garageId!,selectedWorkOrder.id);setSelectedWorkOrder(detail);setWorkItemDrafts(rows=>{const next={...rows};delete next[item.id];return next});setMessage('Work item completed.');return updated})} />})}</div>
      {selectedWorkOrder.status==='OPEN' || selectedWorkOrder.status==='IN_PROGRESS' ? <div className="ops-editor"><div className="workflow-grid">{select('Item type',itemType,setItemType,itemTypes)}{field('Description',description,setDescription)}{field('Quantity',quantity,setQuantity,'number')}{field('Unit price (₹)',unitPrice,setUnitPrice,'number')}</div>{button('Add line item',async()=>{const created=await garageApi.addWorkOrderItem(garageId!,selectedWorkOrder.id,{type:itemType,description,quantity:Number(quantity),unitPrice:Math.round(Number(unitPrice)*100)});setSelectedWorkOrder(await garageApi.workOrder(garageId!,selectedWorkOrder.id));setDescription('');return created},!description.trim()||Number(quantity)<1||Number(unitPrice)<0)}</div>:null}
      <div className="workflow-actions">{button('Map approved quote',async()=>{await garageApi.mapWorkOrderQuote(garageId!,selectedWorkOrder.id);setSelectedWorkOrder(await garageApi.workOrder(garageId!,selectedWorkOrder.id));return {updated:true}},!selectedWorkOrder.quoteId)}{button('Map estimate items',async()=>{await garageApi.mapWorkOrderEstimate(garageId!,selectedWorkOrder.id);setSelectedWorkOrder(await garageApi.workOrder(garageId!,selectedWorkOrder.id));return {updated:true}},!selectedWorkOrder.estimateId)}
        {selectedWorkOrder.status==='OPEN'&&button('Start work',async()=>{const updated=await garageApi.transitionWorkOrder(garageId!,selectedWorkOrder.id,'IN_PROGRESS');setSelectedWorkOrder(await garageApi.workOrder(garageId!,selectedWorkOrder.id));await refreshOperationalLists();return updated})}
        {selectedWorkOrder.status==='IN_PROGRESS'&&button('Put on hold',async()=>{const updated=await garageApi.transitionWorkOrder(garageId!,selectedWorkOrder.id,'ON_HOLD');setSelectedWorkOrder(await garageApi.workOrder(garageId!,selectedWorkOrder.id));await refreshOperationalLists();return updated})}
        {selectedWorkOrder.status==='ON_HOLD'&&button('Resume work',async()=>{const updated=await garageApi.transitionWorkOrder(garageId!,selectedWorkOrder.id,'IN_PROGRESS');setSelectedWorkOrder(await garageApi.workOrder(garageId!,selectedWorkOrder.id));await refreshOperationalLists();return updated})}
        {['OPEN','IN_PROGRESS','ON_HOLD'].includes(selectedWorkOrder.status)&&button('Cancel work order',async()=>{if(!window.confirm('Cancel this work order?'))return {cancelled:true};const updated=await garageApi.transitionWorkOrder(garageId!,selectedWorkOrder.id,'CANCELLED');setSelectedWorkOrder(await garageApi.workOrder(garageId!,selectedWorkOrder.id));await refreshOperationalLists();return updated})}
        {['OPEN','IN_PROGRESS'].includes(selectedWorkOrder.status)&&button('Complete work order',async()=>{if(!window.confirm('Complete work order '+selectedWorkOrder.id.slice(0,8)+'? Confirm all line items and actual quantities first.'))return {cancelled:true};const updated=await garageApi.transitionWorkOrder(garageId!,selectedWorkOrder.id,'COMPLETED');setSelectedWorkOrder(await garageApi.workOrder(garageId!,selectedWorkOrder.id));await refreshOperationalLists();return updated},selectedWorkOrder.items.some(item=>!item.completedAt))}</div>
    </section>}
  </>
  else if (section === 'Invoices' || section === 'Payments') panel = <>
    <OperationalRegister title={section==='Payments'?'Payment collection':'Invoice register'} description={section==='Payments'?'Select an invoice to review its payment history and collect an outstanding balance.':'Review draft, issued, partially paid and settled invoices.'} count={invoiceRows.length} loading={listLoading} filter={registerFilter} error={listError} emptyMessage="No invoices found for this garage." pagination={operationalTotalPages > 1 ? pagination : undefined}>
      {visibleInvoiceRows.map(invoice=><OperationalRegisterRow key={invoice.id} selected={selectedInvoice?.id===invoice.id} onClick={()=>void selectInvoice(invoice)} title={registerJobContexts[invoice.jobCardId]?.customer?.name || `Invoice ${invoice.id.slice(0,8)}`} subtitle={`${registerJobContexts[invoice.jobCardId]?.vehicle ? `${registerJobContexts[invoice.jobCardId]?.vehicle?.registrationNumber} · ${registerJobContexts[invoice.jobCardId]?.vehicle?.make} ${registerJobContexts[invoice.jobCardId]?.vehicle?.model}` : `Job card ${invoice.jobCardId.slice(0,8)}`} · ${new Date(invoice.createdAt).toLocaleDateString('en-IN')}`} status={invoice.status} total={formatINR(invoice.total)} />)}
    </OperationalRegister>
    {section==='Invoices' && <section className="panel workflow-panel"><h2>Create invoice</h2><p>Choose a job card and create its invoice. Totals and tax are calculated by the backend.</p>
      <JobCardPicker garageId={garageId!} value={jobCardId} onChange={setJobCardId} serviceLabel="Workshop service" />
      {field('Invoice notes',notes,setNotes)}
      {button('Create draft invoice',async()=>{const created=await garageApi.createInvoice(garageId!,jobCardId,notes);setSelectedInvoice(created);setResourceId(created.id);await refreshOperationalLists();return created},!jobCardId)}
    </section>}
    {selectedInvoice && <section className="panel workflow-panel"><div className="ops-section-heading"><div><h2>Invoice {selectedInvoice.id.slice(0,8)}</h2><p>{selectedJobContext?.customer?.name || 'Customer details unavailable'} · {selectedJobContext?.vehicle ? `${selectedJobContext.vehicle.registrationNumber} · ${selectedJobContext.vehicle.make} ${selectedJobContext.vehicle.model}` : 'Vehicle details unavailable'} · Job card {selectedInvoice.jobCardId.slice(0,8)} · Created {new Date(selectedInvoice.createdAt).toLocaleString('en-IN')}</p></div><span className={'ops-status '+selectedInvoice.status.toLowerCase().replaceAll('_','-')}>{selectedInvoice.status.replaceAll('_',' ')}</span></div>
      <div className="ops-financial-grid"><div><small>Invoice total</small><b>{formatINR(selectedInvoice.total)}</b></div><div><small>Paid</small><b>{formatINR(selectedInvoice.amountPaid)}</b></div><div><small>Balance due</small><b>{formatINR(Math.max(0,selectedInvoice.total-selectedInvoice.amountPaid))}</b></div></div>
      <div className="ops-breakdown"><span>Subtotal <b>{formatINR(selectedInvoice.subtotal)}</b></span><span>Discount <b>{formatINR(selectedInvoice.discount)}</b></span><span>Tax <b>{formatINR(selectedInvoice.tax)}</b></span><span>Pickup & drop <b>{formatINR(selectedInvoice.pickupDropCharges)}</b></span></div>
      <div className="workflow-actions">{selectedInvoice.status==='DRAFT'&&button('Issue invoice',async()=>{if(!window.confirm('Issue invoice '+selectedInvoice.id.slice(0,8)+' for '+formatINR(selectedInvoice.total)+'? Review the total before issuing.'))return {cancelled:true};const updated=await garageApi.issueInvoice(garageId!,selectedInvoice.id);setSelectedInvoice(updated);await refreshOperationalLists();return updated})}{['DRAFT','ISSUED'].includes(selectedInvoice.status)&&button('Cancel invoice',async()=>{if(!window.confirm('Cancel invoice '+selectedInvoice.id.slice(0,8)+' for '+formatINR(selectedInvoice.total)+'? This is a financial record.'))return {cancelled:true};const updated=await garageApi.cancelInvoice(garageId!,selectedInvoice.id);setSelectedInvoice(updated);await refreshOperationalLists();return updated})}</div>
      <h3 className="ops-subheading">Payment history</h3>
      {invoicePaymentsRows.length===0?<div className="ops-empty compact">No payments recorded yet.</div>:<div className="ops-line-list">{invoicePaymentsRows.map(payment=><div className="ops-line" key={payment.id}><div><b>{formatINR(payment.amount)} · {payment.method}</b><small>{payment.reference||'No reference'} · {new Date(payment.paidAt).toLocaleString('en-IN')}</small></div></div>)}</div>}
      {section==='Payments'&&<div className="ops-payment-form"><h3 className="ops-subheading">Collect payment</h3><p>Remaining balance: <b>{formatINR(Math.max(0,selectedInvoice.total-selectedInvoice.amountPaid))}</b></p>
        {field('Amount (₹)',paymentAmount,setPaymentAmount,'number',paymentOutcomeUnknown)}{select('Payment method',paymentMethod,setPaymentMethod,['CASH','UPI','CARD','BANK_TRANSFER'],paymentOutcomeUnknown)}{field('Reference / transaction ID',paymentReference,setPaymentReference,'text',paymentOutcomeUnknown)}
        {button(paymentOutcomeUnknown?'Retry same payment':'Record payment',async()=>{const rupees=Number(paymentAmount);const amount=Math.round(rupees*100);if(!Number.isFinite(rupees)||!Number.isSafeInteger(amount)||amount<=0)throw new Error('Enter a valid payment amount greater than ₹0.');const balance=selectedInvoice.total-selectedInvoice.amountPaid;if(amount>balance)throw new Error('Payment cannot exceed the outstanding balance.');if(!window.confirm('Record '+formatINR(amount)+' against invoice '+selectedInvoice.id.slice(0,8)+'? Outstanding after payment will be '+formatINR(balance-amount)+'.'))return {cancelled:true};const key=paymentIdempotencyKey??crypto.randomUUID();setPaymentIdempotencyKey(key);try{const updatedPayment=await garageApi.recordInvoicePayment(garageId!,selectedInvoice.id,key,{amount,method:paymentMethod,reference:paymentReference.trim()||undefined});setPaymentIdempotencyKey(null);setPaymentOutcomeUnknown(false);setPaymentAmount('');setPaymentReference('');await selectInvoice(selectedInvoice);await refreshOperationalLists();return updatedPayment}catch(error){const uncertain=!(error instanceof ApiError)||error.status>=500;if(uncertain){setPaymentOutcomeUnknown(true);throw new Error('Payment outcome could not be confirmed. Do not create a new payment. Retry only with the same request and retained idempotency key.')}setPaymentIdempotencyKey(null);setPaymentOutcomeUnknown(false);throw error}},!Number.isFinite(Number(paymentAmount))||Number(paymentAmount)<=0||!Number.isSafeInteger(Math.round(Number(paymentAmount)*100))||Math.round(Number(paymentAmount)*100)>selectedInvoice.total-selectedInvoice.amountPaid||!['ISSUED','PARTIALLY_PAID'].includes(selectedInvoice.status))}
        <p className="workflow-hint">Amounts are entered in rupees and sent in paise. A retry after a network error reuses the same idempotency key.</p>{paymentOutcomeUnknown&&<div className="api-banner api-banner-error" role="alert">Payment outcome unknown. Do not start another payment. Retry only with the same amount, method and reference.</div>}
      </div>}
    </section>}
  </>
  else if (section === 'Pickup & Drop') panel = <>
    <section className="panel workflow-panel"><h2>Vehicle transfer</h2><p>Create and manage transfers from a job card. There is no garage-wide transfer list endpoint; use the job-card lookup.</p>
      {field('Job card ID',jobCardId,setJobCardId)}{select('Transfer type',transferType,setTransferType,['PICKUP','DROP'])}{field('Address',transferAddress,setTransferAddress)}<div className="workflow-grid">{field('Latitude',transferLat,setTransferLat,'number')}{field('Longitude',transferLng,setTransferLng,'number')}{field('Distance (km)',transferDistance,setTransferDistance,'number')}{field('Scheduled at',transferSchedule,setTransferSchedule,'datetime-local')}</div>
      <div className="workflow-actions">{button('Create transfer',async()=>{const latitude=Number(transferLat),longitude=Number(transferLng),distanceKm=Number(transferDistance);if(!transferLat.trim()||!transferLng.trim()||!Number.isFinite(latitude)||latitude < -90||latitude > 90)throw new Error('Enter a valid latitude between -90 and 90.');if(!transferLng.trim()||!Number.isFinite(longitude)||longitude < -180||longitude > 180)throw new Error('Enter a valid longitude between -180 and 180.');if(!transferDistance.trim()||!Number.isFinite(distanceKm)||distanceKm < 0)throw new Error('Enter a valid non-negative distance.');const created=await garageApi.createVehicleTransfer(garageId!,jobCardId,{type:transferType,addressLine:transferAddress,latitude,longitude,distanceKm,scheduledAt:transferSchedule || undefined});setTransferId((created as {id:string}).id);return created},!jobCardId || !transferAddress.trim() || !transferLat.trim() || !transferLng.trim() || !transferDistance.trim())}{button('Load transfer',()=>garageApi.vehicleTransfer(garageId!,transferId),!transferId)}{button('List transfers for job card',()=>garageApi.transferByJobCard(garageId!,jobCardId),!jobCardId)}</div>
      {select('Transfer status',transferStatus,setTransferStatus,transferStatuses)}{field('Driver / assigned person ID',personId,setPersonId)}
      <div className="workflow-actions">{button('Transition transfer',()=>garageApi.transitionVehicleTransfer(garageId!,transferId,{status:transferStatus,driverId:personId || undefined,odometer:odometer ? Number(odometer) : undefined,fuelLevel:fuelLevel || undefined,conditionNotes:notes || undefined}),!transferId)}{button('Assign pickup role',()=>garageApi.assignTransfer(garageId!,transferId,personId,'PICKUP'),!transferId || !personId)}{button('Assign delivery role',()=>garageApi.assignTransfer(garageId!,transferId,personId,'DELIVERY'),!transferId || !personId)}{button('Start tracking',()=>garageApi.startTransferTracking(garageId!,transferId,personId),!transferId || !personId)}{button('Stop tracking',()=>garageApi.stopTransferTracking(garageId!,transferId,personId),!transferId || !personId)}</div>
    </section>
    <section className="panel workflow-panel"><h2>OTP and proof of transfer</h2>{field('Transfer ID',transferId,setTransferId)}{select('OTP purpose',otpPurpose,setOtpPurpose,['PICKUP','DELIVERY','CUSTOMER_REGISTRATION'])}
      <div className="workflow-actions">{button('Request OTP',async()=>{setOtpVerified(false);await garageApi.requestTransferOtp(garageId!,transferId,otpPurpose);return {requested:true}},!transferId)}{field('OTP',otp,setOtp)}{button('Verify OTP',async()=>{await garageApi.verifyTransferOtp(garageId!,transferId,otpPurpose,otp);setOtpVerified(true);return {verified:true}} ,!transferId || !otp)}</div>
      {select('Proof type',proofType,setProofType,['PICKUP','DELIVERY'])}<div className="workflow-grid">{field('Odometer',odometer,setOdometer,'number')}{field('Fuel level',fuelLevel,setFuelLevel)}{field('Evidence URL',evidenceUrl,setEvidenceUrl)}</div>{field('Condition notes',notes,setNotes)}
      {button('Record proof',()=>garageApi.recordTransferProof(garageId!,transferId,{type:proofType,odometer:odometer ? Number(odometer) : undefined,fuelLevel:fuelLevel || undefined,conditionNotes:notes || undefined,evidenceUrl:evidenceUrl || undefined}),!transferId || !otpVerified || otpPurpose !== proofType)}
      {(!otpVerified || otpPurpose !== proofType) && <p className="workflow-hint">Verify the matching {proofType.toLowerCase()} OTP before recording this proof.</p>}
      <section className="workflow-panel"><h3>Live location and public tracking</h3>{field('Tracking token',trackingToken,setTrackingToken)}<div className="workflow-grid">{field('Latitude',trackingLatitude,setTrackingLatitude,'number')}{field('Longitude',trackingLongitude,setTrackingLongitude,'number')}{field('Accuracy (meters)',trackingAccuracy,setTrackingAccuracy,'number')}</div><div className="workflow-actions">{button('Submit driver location',()=>{const latitude=Number(trackingLatitude),longitude=Number(trackingLongitude),accuracy=trackingAccuracy===''?undefined:Number(trackingAccuracy);if(!trackingLatitude.trim()||!Number.isFinite(latitude)||latitude < -90||latitude > 90)throw new Error('Enter a valid latitude between -90 and 90.');if(!trackingLongitude.trim()||!Number.isFinite(longitude)||longitude < -180||longitude > 180)throw new Error('Enter a valid longitude between -180 and 180.');if(accuracy!==undefined&&(!Number.isFinite(accuracy)||accuracy<0))throw new Error('Accuracy must be a non-negative number.');return garageApi.updateTransferLocation(transferId,personId,trackingToken,{latitude,longitude,accuracyMeters:accuracy,recordedAt:new Date().toISOString()})},!transferId || !personId || !trackingToken || !trackingLatitude.trim() || !trackingLongitude.trim())}{button('View public tracking',()=>garageApi.publicTransferTracking(trackingToken),!trackingToken)}</div></section>
    </section>
    <section className="panel workflow-panel"><h2>Pickup & Drop pricing</h2><p>Configure the fee model used by transfer requests.</p>
      {button('Save pricing',()=>{const baseFee=Number(unitPrice),includedKm=Number(quantity),perKmFee=Number(discount);if(!unitPrice.trim()||!Number.isSafeInteger(baseFee)||baseFee<0)throw new Error('Base fee must be a non-negative whole amount in paise.');if(!quantity.trim()||!Number.isFinite(includedKm)||includedKm<0)throw new Error('Included kilometres must be a non-negative number.');if(!discount.trim()||!Number.isSafeInteger(perKmFee)||perKmFee<0)throw new Error('Per-kilometre fee must be a non-negative whole amount in paise.');return garageApi.savePickupDropPricing(garageId!,{pickupEnabled:true,dropEnabled:true,baseFee,includedKm,perKmFee})},!unitPrice.trim()||!quantity.trim()||!discount.trim()||!Number.isSafeInteger(Number(unitPrice))||Number(unitPrice)<0||!Number.isFinite(Number(quantity))||Number(quantity)<0||!Number.isSafeInteger(Number(discount))||Number(discount)<0)}
      <div className="workflow-grid">{field('Base fee (paise)',unitPrice,setUnitPrice,'number')}{field('Included km',quantity,setQuantity,'number')}{field('Per-km fee (paise)',discount,setDiscount,'number')}</div>
    </section>
  </>
  else if (section === 'Settings') panel = <>
    <section className="panel workflow-panel"><h2>Garage profile</h2><div className="workflow-grid">{field('Garage name',garageName,setGarageName)}{field('Phone',garagePhone,setGaragePhone)}{field('Email',garageEmail,setGarageEmail)}</div>{button('Save garage profile',()=>garageApi.updateGarage(garageId!,{name:garageName.trim(),phone:garagePhone.trim(),email:garageEmail.trim()}))}</section>
    <section className="panel workflow-panel"><h2>Services</h2><div className="workflow-grid">{select('Service type',serviceType,setServiceType,['GENERAL_SERVICE','BRAKE','AC','TYRE','BATTERY','ENGINE','ELECTRICAL','DENTING_PAINTING','ROADSIDE_ASSISTANCE'])}{field('Category',serviceCategory,setServiceCategory)}{field('Display name',serviceName,setServiceName)}{field('Duration (minutes)',serviceDuration,setServiceDuration,'number')}{field('Base price (paise)',servicePrice,setServicePrice,'number')}<label className="module-field">Active<input type="checkbox" checked={serviceActive} onChange={e=>setServiceActive(e.target.checked)}/></label></div>
      <div className="workflow-actions">{button('Save service',async()=>{const saved=await garageApi.saveGarageService(garageId!,serviceType,{category:serviceCategory,displayName:serviceName,durationMinutes:Number(serviceDuration),basePrice:Number(servicePrice),active:serviceActive});setServiceRows(await garageApi.garageServices(garageId!,false));return saved})}{button('Refresh services',async()=>{const rows=await garageApi.garageServices(garageId!,false);setServiceRows(rows);return rows})}{button('Set service active',async()=>{const saved=await garageApi.setGarageServiceActive(garageId!,serviceType,serviceActive);setServiceRows(await garageApi.garageServices(garageId!,false));return saved})}</div>
      {serviceRows.map((row:any)=><div className="workflow-row" key={row.id}><b>{row.displayName}</b><span>{row.serviceType} · {row.durationMinutes} min · {row.active?'Active':'Inactive'}</span><button type="button" onClick={()=>{setServiceType(row.serviceType);setServiceCategory(row.category);setServiceName(row.displayName);setServiceDuration(String(row.durationMinutes));setServicePrice(String(row.basePrice));setServiceActive(row.active)}}>Edit</button></div>)}
    </section>
    <section className="panel workflow-panel"><h2>Capacity and working hours</h2><p className="workflow-hint">{capacityLoaded ? 'Current saved service-bay capacity is loaded from the backend.' : 'Capacity could not be loaded. You can enter a value and save it.'}</p><div className="workflow-grid">{field('Service bays',capacity,setCapacity,'number')}<div className="module-field"><span>Saved capacity</span><b>{capacityLoaded ? capacity + ' service bays' : 'Not loaded'}</b></div></div>{button('Save capacity',async()=>{const saved=await garageApi.setGarageCapacity(garageId!,Number(capacity));setCapacity(String(saved.serviceBays));setCapacityLoaded(true);return saved},!capacity || !Number.isInteger(Number(capacity)) || Number(capacity) < 1)}
      <div className="workflow-grid">{select('Day',workingDay,setWorkingDay,['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY','SUNDAY'])}{field('Opens',openTime,setOpenTime,'time')}{field('Closes',closeTime,setCloseTime,'time')}<label className="module-field">Closed<input type="checkbox" checked={dayClosed} onChange={e=>setDayClosed(e.target.checked)}/></label></div>{button('Save working hours',async()=>{const saved=await garageApi.setWorkingHours(garageId!,workingDay,{openTime:dayClosed?undefined:openTime,closeTime:dayClosed?undefined:closeTime,closed:dayClosed});setWorkingHoursRows(rows=>[...rows.filter(row=>row.day!==saved.day),saved]);return saved},!dayClosed && (!openTime || !closeTime || openTime >= closeTime))}
      <div className="workflow-row"><b>Configured working days</b><span>{workingHoursRows.filter(row=>!row.closed).length} open · {workingHoursRows.filter(row=>row.closed).length} closed</span></div>
    </section>
    <section className="panel workflow-panel"><h2>Closures and capabilities</h2>{field('Closure date',closureDate,setClosureDate,'date')}{field('Reason',closureReason,setClosureReason)}{button('Add closure',async()=>{const saved=await garageApi.addGarageClosure(garageId!,{closureDate,reason:closureReason || undefined});setClosureRows(rows=>[...rows.filter(row=>row.id!==saved.id),saved].sort((a,b)=>a.closureDate.localeCompare(b.closureDate)));return saved},!closureDate)}
      {closureRows.length===0 ? <p className="workflow-hint">No upcoming or recorded closures were returned.</p> : closureRows.map(row=><div className="workflow-row" key={row.id}><b>{new Date(row.closureDate+'T00:00:00').toLocaleDateString('en-IN')}</b><span>{row.reason || 'No reason provided'}</span></div>)}
      {capabilities.map((cap:any)=><label className="workflow-row" key={cap.key}><span><b>{cap.name}</b><small>{cap.description}</small></span><input type="checkbox" checked={cap.enabled} onChange={e=>setCapabilities(rows=>rows.map(r=>r.key===cap.key?{...r,enabled:e.target.checked}:r))}/></label>)}
      {button('Save capabilities',async()=>{const rows=await garageApi.setCapabilities(garageId!,Object.fromEntries(capabilities.map((cap:any)=>[cap.key,{enabled:cap.enabled}])));setCapabilities(rows);return rows},capabilities.length===0)}
    </section>
  </>
  else if (section === 'Reports') panel = <section className="panel workflow-panel"><h2>Garage performance</h2><p>Live, server-calculated metrics. Choose a date range to refresh revenue figures; amounts are returned by the backend in paise.</p>
    <div className="workflow-grid">
      {field('From date',reportFromDate,setReportFromDate,'date')}
      {field('To date',reportToDate,setReportToDate,'date')}
    </div>
    {reportFromDate && reportToDate && reportFromDate > reportToDate && <p className="api-banner api-banner-error">Start date must be on or before end date.</p>}
    {reportLoading && <p className="workflow-hint">Refreshing report…</p>}
    <div className="workflow-grid">
      <div className="metric-card"><div className="metric-top"><span>Total revenue</span></div><div className="metric-value">{reportRevenue ? formatINR(reportRevenue.totalRevenue) : '—'}</div><div className="metric-foot"><span>{reportRevenue ? reportRevenue.invoiceCount + ' invoices' : 'Unavailable'}</span></div></div>
      <div className="metric-card"><div className="metric-top"><span>Collected</span></div><div className="metric-value">{reportRevenue ? formatINR(reportRevenue.totalCollected) : '—'}</div><div className="metric-foot"><span>{reportRevenue ? reportRevenue.paidInvoiceCount + ' paid invoices' : 'Unavailable'}</span></div></div>
      <div className="metric-card"><div className="metric-top"><span>Outstanding</span></div><div className="metric-value">{reportRevenue ? formatINR(reportRevenue.outstanding) : '—'}</div><div className="metric-foot"><span>Selected period</span></div></div>
      <div className="metric-card"><div className="metric-top"><span>Active job cards</span></div><div className="metric-value">{reportSummary ? reportSummary.activeJobCards : '—'}</div><div className="metric-foot"><span>{reportSummary ? reportSummary.totalJobCards + ' total job cards' : 'Unavailable'}</span></div></div>
    </div>
    <p className="workflow-hint">{reportRevenue ? 'Period: ' + reportRevenue.fromDate + ' to ' + reportRevenue.toDate : 'Revenue data is unavailable for your current permissions or this period.'}</p>
    <div className="ops-section-heading"><div><h3>Revenue transactions</h3><p>Invoice-level collection and outstanding balances. All monetary API values are in paise.</p></div><label className="module-field ops-register-filter">Payment status<select value={reportPaymentStatus} onChange={event=>{setReportPaymentStatus(event.target.value);setReportTransactionPage(0)}}><option value="ALL">All statuses</option><option value="PAID">Paid</option><option value="PARTIALLY_PAID">Partially paid</option><option value="UNPAID">Unpaid</option></select></label></div>
    {reportTransactions?.content.length ? <div className="ops-line-list">{reportTransactions.content.map(row=><div className="ops-line" key={row.invoiceId}><div><b>{row.customer?.name || 'Customer'} · {formatINR(row.invoiceTotal)}</b><small>Invoice {row.invoiceId.slice(0,8)} · Job card {row.jobCardId.slice(0,8)} · {new Date(row.invoiceDate).toLocaleDateString('en-IN')} · {row.status.replaceAll('_',' ')}</small><small>Collected {formatINR(row.amountCollected)} · Outstanding {formatINR(row.outstandingAmount)}{row.customer?.phone ? ' · '+row.customer.phone : ''}</small>{row.payments?.length ? <small>{row.payments.length} payment(s): {row.payments.map(payment=>formatINR(payment.amount)+' '+payment.method).join(' · ')}</small> : null}</div></div>)}</div> : <div className="ops-empty compact">{reportLoading ? 'Loading transactions…' : 'No revenue transactions found for this period and filter.'}</div>}
    <div className="ops-pagination"><button type="button" className="button button-secondary" disabled={!reportTransactions || reportTransactionPage<=0} onClick={()=>setReportTransactionPage(page=>Math.max(0,page-1))}>Previous</button><span>Page {reportTransactionPage+1}{reportTransactions?.totalPages ? ' of '+reportTransactions.totalPages : ''} · {reportTransactions?.totalElements ?? 0} transactions</span><button type="button" className="button button-secondary" disabled={!reportTransactions || reportTransactions.last || reportTransactionPage+1>=reportTransactions.totalPages} onClick={()=>setReportTransactionPage(page=>page+1)}>Next</button></div>
  </section>
  else if (section === 'Bookings') panel = <section className="panel workflow-panel"><h2>Booking lookup</h2><p>Search a booking by its reference. The booking queue is available in the Bookings workspace.</p>{field('Booking ID',bookingId,setBookingId)}<div className="workflow-actions">{button('Load booking',()=>garageApi.booking(garageId!,bookingId),!bookingId)}{button('Confirm booking',()=>garageApi.updateBookingStatus(garageId!,bookingId,'CONFIRMED'),!bookingId)}{button('Cancel booking',()=>garageApi.updateBookingStatus(garageId!,bookingId,'CANCELLED'),!bookingId)}{button('Mark completed',()=>garageApi.updateBookingStatus(garageId!,bookingId,'COMPLETED'),!bookingId)}</div>{field('New start time',transferSchedule,setTransferSchedule,'datetime-local')}{button('Reschedule booking',()=>garageApi.rescheduleBooking(garageId!,bookingId,transferSchedule),!bookingId || !transferSchedule)}</section>

  if ((section === 'Invoices' || section === 'Payments') && billingCapabilityEnabled === false) {
    panel = <section className="premium-access-panel">
      <div className="premium-access-crown">✦</div>
      <span className="premium-access-eyebrow">PREMIUM SUBSCRIPTION</span>
      <h2>{section === 'Invoices' ? 'Unlock Invoice Management' : 'Unlock Payments & Collections'}</h2>
      <p>{section === 'Invoices' ? 'Invoice creation, issuing and financial records are not enabled for your current garage plan.' : 'Invoice access and payment collection are not enabled for your current garage plan.'} Upgrade to GaragePilot Premium to unlock this workspace.</p>
      <div className="premium-access-footnote">Contact GaragePilot support or your account administrator to upgrade your subscription.</div>
    </section>
  } else if (section === 'Payments' && billingCapabilityEnabled === true && paymentsCapabilityEnabled === false) {
    panel = <>
      <section className="panel workflow-panel">
        <div className="premium-inline-prompt"><div><span className="premium-access-eyebrow">PREMIUM FEATURE</span><h3>Payment collection requires Premium</h3><p>Your garage can view invoices, but recording and reviewing payments requires the Payments capability.</p></div><span className="premium-access-crown">✦</span></div>
      </section>
      <OperationalRegister title="Invoices" description="Invoices available to your garage." count={invoiceRows.length} loading={listLoading} filter={registerFilter} error={listError} emptyMessage="No invoices found for this garage.">
        {visibleInvoiceRows.map(invoice=><OperationalRegisterRow key={invoice.id} selected={selectedInvoice?.id===invoice.id} onClick={()=>void selectInvoice(invoice)} title={registerJobContexts[invoice.jobCardId]?.customer?.name || `Invoice ${invoice.id.slice(0,8)}`} subtitle={`Job card ${invoice.jobCardId.slice(0,8)} · ${new Date(invoice.createdAt).toLocaleDateString('en-IN')}`} status={invoice.status} total={formatINR(invoice.total)} />)}
      </OperationalRegister>
    </>
  }
  return <div className="workspace">
    <div className="workspace-heading"><div><h2>{heading}</h2><p>{subheading}</p></div></div>
    {!garageId && <div className="api-banner api-banner-error">No active garage membership found for this account.</div>}
    {error && <div className="api-banner api-banner-error">{error}</div>}
    {message && <div className="module-demo-note">{message}</div>}
    {panel}

  </div>
}
