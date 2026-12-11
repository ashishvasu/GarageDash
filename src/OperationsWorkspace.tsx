import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import JobCardPicker from './operations/JobCardPicker'
import { garageApi, type GarageServiceType, type DashboardSummary, type DashboardRevenue, type Invoice, type InvoicePayment, type WorkOrder, type JobCard, type Customer, type Vehicle } from './api'

function formatINR(paise: number) { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(paise / 100) }


type Props = { section: string; garageId?: string }
const itemTypes = ['LABOUR', 'PART', 'SERVICE', 'OTHER'] as const
const transferStatuses = ['REQUESTED','SCHEDULED','DRIVER_ASSIGNED','EN_ROUTE_TO_PICKUP','PICKED_UP','AT_GARAGE','READY_FOR_DROP','EN_ROUTE_TO_CUSTOMER','DELIVERED','CANCELLED']

export default function OperationsWorkspace({ section, garageId }: Props) {
  const [jobCardId, setJobCardId] = useState('')
  const [resourceId, setResourceId] = useState('')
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
  const [actualQuantity, setActualQuantity] = useState('1')
  const [technicianNotes, setTechnicianNotes] = useState('')
  const [transferType, setTransferType] = useState<'PICKUP'|'DROP'>('PICKUP')
  const [transferAddress, setTransferAddress] = useState('')
  const [transferLat, setTransferLat] = useState('0')
  const [transferLng, setTransferLng] = useState('0')
  const [transferDistance, setTransferDistance] = useState('0')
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
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [reportSummary, setReportSummary] = useState<DashboardSummary | null>(null)
  const [reportRevenue, setReportRevenue] = useState<DashboardRevenue | null>(null)
  const [jobCardOptions, setJobCardOptions] = useState<JobCard[]>([])
  const [jobCardPage, setJobCardPage] = useState(0)
  const [jobCardTotalPages, setJobCardTotalPages] = useState(0)
  const [jobCardCustomerFilter, setJobCardCustomerFilter] = useState('')
  const [jobCardVehicleFilter, setJobCardVehicleFilter] = useState('')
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
  const field = (label: string, value: string, set: (v: string) => void, type = 'text') => <label className="module-field">{label}<input type={type} value={value} onChange={e => set(e.target.value)} /></label>
  const select = <T extends string,>(label: string, value: T, set: (v: T) => void, values: readonly T[]) => <label className="module-field">{label}<select value={value} onChange={e => set(e.target.value as T)}>{values.map(v => <option key={v} value={v}>{v.replaceAll('_',' ')}</option>)}</select></label>
  const button = (label: string, action: () => Promise<unknown>, disabled = false) => <button type="button" className="button button-secondary" disabled={busy || disabled} onClick={() => void run(label, action)}>{label}</button>

  useEffect(() => {
    setOtpVerified(false)
  }, [resourceId, otpPurpose, otp])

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
    setJobCardOptions([])
    setResourceId('')
    setJobCardId('')
    setPaymentIdempotencyKey(null)
    setPaymentAmount('')
    setPaymentReference('')
    setError('')
    setMessage('')
    setListError('')
    setOperationalPage(0)
    setOperationalTotalPages(0)
    setJobCardPage(0)
    setJobCardTotalPages(0)
    setJobCardCustomerFilter('')
    setJobCardVehicleFilter('')
  }, [garageId])

  useEffect(() => {
    if (!garageId || section !== 'Reports') return
    let cancelled = false
    const to = new Date()
    const from = new Date(to)
    from.setDate(from.getDate() - 29)
    const date = (value: Date) => {
      const year = value.getFullYear()
      const month = String(value.getMonth() + 1).padStart(2, '0')
      const day = String(value.getDate()).padStart(2, '0')
      return year + '-' + month + '-' + day
    }
    Promise.allSettled([garageApi.dashboardSummary(garageId), garageApi.dashboardRevenue(garageId, date(from), date(to))]).then(([summary, revenue]) => {
      if (cancelled) return
      if (summary.status === 'fulfilled') setReportSummary(summary.value)
      else setError(summary.reason instanceof Error ? summary.reason.message : 'Dashboard summary is unavailable')
      if (revenue.status === 'fulfilled') setReportRevenue(revenue.value)
      else setError(revenue.reason instanceof Error ? revenue.reason.message : 'Revenue report is unavailable')
    })
    return () => { cancelled = true }
  }, [garageId, section])

  useEffect(() => {
    if (!garageId || section !== 'Settings') return
    let cancelled = false
    garageApi.garageServices(garageId, false).then(rows => { if (!cancelled) setServiceRows(rows) }).catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : 'Unable to load services') })
    garageApi.capabilities(garageId).then(rows => { if (!cancelled) setCapabilities(rows) }).catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : 'Unable to load capabilities') })
    return () => { cancelled = true }
  }, [garageId, section])

  useEffect(() => {
    if (!garageId || !['Invoices','Payments','Work Orders'].includes(section)) return
    let cancelled = false
    setListLoading(true)
    setListError('')
    const load = section === 'Work Orders'
      ? garageApi.workOrders(garageId, undefined, operationalPage, 20)
      : garageApi.invoices(garageId, undefined, operationalPage, 20)
    load.then(page => {
      if (cancelled) return
      setOperationalTotalPages(page.totalPages)
      if (section === 'Work Orders') setWorkOrderRows(page.content as WorkOrder[])
      else setInvoiceRows(page.content as Invoice[])
    }).catch(error => {
      if (!cancelled) setListError(error instanceof Error ? error.message : 'The operational list could not be loaded.')
    }).finally(() => { if (!cancelled) setListLoading(false) })
    return () => { cancelled = true }
  }, [garageId, section, operationalPage])

  useEffect(() => {
    if (!garageId || !['Invoices','Work Orders'].includes(section)) return
    let cancelled = false
    const statuses: JobCard['status'][] = ['OPEN','IN_PROGRESS','READY_FOR_DELIVERY','CLOSED','CANCELLED']
    garageApi.jobCards(garageId, statuses, jobCardPage, 20, jobCardCustomerFilter.trim() || undefined, jobCardVehicleFilter.trim() || undefined)
      .then(page => {
        if (cancelled) return
        setJobCardOptions(page.content)
        setJobCardTotalPages(page.totalPages)
      })
      .catch(error => {
        if (!cancelled) setListError(error instanceof Error ? error.message : 'Job card options could not be loaded.')
      })
    return () => { cancelled = true }
  }, [garageId, section, jobCardPage, jobCardCustomerFilter, jobCardVehicleFilter])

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
        garageApi.invoicePayments(selectedGarageId, invoice.id),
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
      const page = await garageApi.workOrders(garageId, undefined, operationalPage, 20)
      setWorkOrderRows(page.content)
      setOperationalTotalPages(page.totalPages)
    } else {
      const page = await garageApi.invoices(garageId, undefined, operationalPage, 20)
      setInvoiceRows(page.content)
      setOperationalTotalPages(page.totalPages)
    }
  }

  const pagination = <div className="ops-pagination"><button type="button" className="button button-secondary" disabled={listLoading || operationalPage <= 0} onClick={() => setOperationalPage(page => Math.max(0, page - 1))}>Previous</button><span>Page {operationalPage + 1}{operationalTotalPages > 0 ? ` of ${operationalTotalPages}` : ''}</span><button type="button" className="button button-secondary" disabled={listLoading || operationalTotalPages === 0 || operationalPage + 1 >= operationalTotalPages} onClick={() => setOperationalPage(page => page + 1)}>Next</button></div>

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
      {field('Job card ID',jobCardId,setJobCardId)}{field('Inspection ID',resourceId,setResourceId)}{field('Overall notes',notes,setNotes)}
      <div className="workflow-actions">{button('Create inspection',()=>garageApi.createInspection(garageId!,jobCardId,notes),!jobCardId)}{button('Load inspection',()=>garageApi.inspection(garageId!,resourceId),!resourceId)}{button('Complete inspection',()=>garageApi.completeInspection(garageId!,resourceId),!resourceId)}</div>
      <div className="workflow-grid">{select('Category',inspectionCategory,setInspectionCategory,['ENGINE','BRAKES','TYRES','BATTERY','AC','ELECTRICAL','EXTERIOR','INTERIOR'])}{select('Condition',inspectionCondition,setInspectionCondition,['GOOD','ATTENTION_REQUIRED','CRITICAL','NOT_CHECKED'])}{field('Checklist item',checklistItem,setChecklistItem)}{field('Recommended action',recommendedAction,setRecommendedAction)}{field('Estimated cost (paise)',estimatedCost,setEstimatedCost,'number')}</div>
      <div className="workflow-actions">{button('Add checklist finding',()=>garageApi.addInspectionItems(garageId!,resourceId,[{category:inspectionCategory,checklistItem,condition:inspectionCondition,notes,recommendedAction,estimatedCost:Number(estimatedCost)}]),!resourceId || !checklistItem)}{button('Update checklist item',()=>garageApi.updateInspectionItem(garageId!,resourceId,itemId,{category:inspectionCategory,checklistItem,condition:inspectionCondition,notes,recommendedAction,estimatedCost:Number(estimatedCost)}),!resourceId || !itemId || !checklistItem)}</div>
    </section>
    <section className="panel workflow-panel"><h2>Estimates</h2><p>Create, retrieve, edit line items and transition estimate status.</p>
      <form onSubmit={submit(() => garageApi.createEstimate(garageId!, jobCardId, notes), 'Estimate creation')}>{field('Job card ID',jobCardId,setJobCardId)}{field('Notes',notes,setNotes)}<button className="button button-primary" disabled={busy || !jobCardId}>Create estimate</button></form>
      <div className="workflow-actions">{button('Load estimate',()=>garageApi.estimate(garageId!,resourceId),!resourceId)}{button('Send',()=>garageApi.estimateAction(garageId!,resourceId,'send'),!resourceId)}{button('Approve',()=>garageApi.estimateAction(garageId!,resourceId,'approve'),!resourceId)}{button('Reject',()=>garageApi.estimateAction(garageId!,resourceId,'reject'),!resourceId)}{button('Cancel',()=>garageApi.estimateAction(garageId!,resourceId,'cancel'),!resourceId)}</div>
      <div className="workflow-grid">{field('Estimate ID',resourceId,setResourceId)}{select('Line item type',itemType,setItemType,itemTypes)}{field('Description',description,setDescription)}{field('Quantity',quantity,setQuantity,'number')}{field('Unit price (paise)',unitPrice,setUnitPrice,'number')}{field('Discount (paise)',discount,setDiscount,'number')}{field('Tax (paise)',tax,setTax,'number')}</div>
      <div className="workflow-actions">{button('Add estimate item',()=>garageApi.addEstimateItem(garageId!,resourceId,{type:itemType,description,quantity:Number(quantity),unitPrice:Number(unitPrice),discount:Number(discount),tax:Number(tax)}),!resourceId || !description)}{button('Update estimate item',()=>garageApi.updateEstimateItem(garageId!,resourceId,itemId,{type:itemType,description,quantity:Number(quantity),unitPrice:Number(unitPrice),discount:Number(discount),tax:Number(tax)}),!resourceId || !itemId || !description)}{button('Delete estimate item',()=>{if(!window.confirm('Delete this estimate line item?')) return Promise.resolve({cancelled:true});return garageApi.deleteEstimateItem(garageId!,resourceId,itemId)},!resourceId || !itemId)}</div>
    </section>
    <section className="panel workflow-panel"><h2>Quotes</h2><p>Quote creation is based on completed inspection items and configured garage services.</p>
      {field('Job card ID',jobCardId,setJobCardId)}{field('Inspection item ID',itemId,setItemId)}{field('Garage service ID',serviceId,setServiceId)}{select('Quote item type',itemType,setItemType,itemTypes)}{field('Quantity',quantity,setQuantity,'number')}{field('Discount (paise)',discount,setDiscount,'number')}{field('Quote notes',notes,setNotes)}
      <div className="workflow-actions">{button('Create quote from inspection item',()=>garageApi.createQuote(garageId!,jobCardId,{notes,items:[{inspectionItemId:itemId,serviceId,type:itemType,quantity:Number(quantity),discount:Number(discount)}]}),!jobCardId || !itemId || !serviceId)}{button('Add quote item',()=>garageApi.addQuoteItem(garageId!,resourceId,{serviceId,type:itemType,quantity:Number(quantity),discount:Number(discount)}),!resourceId || !serviceId)}{button('Send quote',()=>garageApi.quoteAction(garageId!,resourceId,'send'),!resourceId)}{button('Cancel quote',()=>garageApi.quoteAction(garageId!,resourceId,'cancel'),!resourceId)}</div>
      <p className="workflow-hint">The quote API has create/add/send/cancel routes but no quote GET-by-ID route in the current backend. The create response is shown below.</p>
    </section>
  </>
  else if (section === 'Work Orders') panel = <>
    <section className="panel workflow-panel">
      <div className="ops-section-heading"><div><h2>Workshop work queue</h2><p>Track active work, planned parts and labour, and completion progress.</p></div><span className="ops-count">{workOrderRows.length} loaded</span></div>
      {listError && <div className="api-banner api-banner-error">{listError}</div>}
      {listLoading ? <div className="ops-empty">Loading work orders…</div> : workOrderRows.length === 0 ? <div className="ops-empty">No work orders found. Create one from an active job card below.</div> :
        <div className="ops-record-list">{workOrderRows.map(order=><button type="button" className={'ops-record '+(selectedWorkOrder?.id===order.id?'selected':'')} key={order.id} onClick={()=>void selectWorkOrder(order)}>
          <span className="ops-record-main"><b>{registerJobContexts[order.jobCardId]?.customer?.name || 'Customer details loading'}</b><small>{registerJobContexts[order.jobCardId]?.vehicle ? `${registerJobContexts[order.jobCardId]?.vehicle?.registrationNumber} · ${registerJobContexts[order.jobCardId]?.vehicle?.make} ${registerJobContexts[order.jobCardId]?.vehicle?.model}` : `Job card ${order.jobCardId.slice(0,8)} · ${order.items.length} line items`}</small></span><span className={'ops-status '+order.status.toLowerCase().replaceAll('_','-')}>{order.status.replaceAll('_',' ')}</span><b className="ops-record-total">{formatINR(order.items.reduce((sum,item)=>sum+item.unitPrice*item.plannedQuantity-item.discount+item.tax,0))}</b>
        </button>)}</div>}{!listLoading && operationalTotalPages > 1 && pagination}
    </section>
    <section className="panel workflow-panel"><h2>Create work order</h2><p>Start from an existing job card. No IDs need to be copied from another screen.</p>
      <JobCardPicker value={jobCardId} onChange={setJobCardId} options={jobCardOptions} customerFilter={jobCardCustomerFilter} onCustomerFilterChange={value=>{setJobCardCustomerFilter(value);setJobCardPage(0)}} vehicleFilter={jobCardVehicleFilter} onVehicleFilterChange={value=>{setJobCardVehicleFilter(value);setJobCardPage(0)}} page={jobCardPage} totalPages={jobCardTotalPages} onPageChange={setJobCardPage} loading={listLoading} />
      {button('Create work order',async()=>{const created=await garageApi.createWorkOrder(garageId!,jobCardId);setSelectedWorkOrder(created);setResourceId(created.id);await refreshOperationalLists();return created},!jobCardId)}
    </section>
    {selectedWorkOrder && <section className="panel workflow-panel"><div className="ops-section-heading"><div><h2>Work order detail</h2><p>{selectedJobContext?.customer?.name || 'Customer details unavailable'} · {selectedJobContext?.vehicle ? `${selectedJobContext.vehicle.registrationNumber} · ${selectedJobContext.vehicle.make} ${selectedJobContext.vehicle.model}` : 'Vehicle details unavailable'} · Job card {selectedWorkOrder.jobCardId.slice(0,8)} · Updated {new Date(selectedWorkOrder.updatedAt).toLocaleString('en-IN')}</p></div><span className={'ops-status '+selectedWorkOrder.status.toLowerCase().replaceAll('_','-')}>{selectedWorkOrder.status.replaceAll('_',' ')}</span></div>
      <div className="ops-line-list">{selectedWorkOrder.items.map(item=><div className="ops-line" key={item.id}><div><b>{item.description}</b><small>{item.type} · Planned {item.plannedQuantity} · Actual {item.actualQuantity}{item.completedAt?' · Completed':''}</small></div><strong>{formatINR(item.unitPrice*item.plannedQuantity-item.discount+item.tax)}</strong>{!item.completedAt && <div className="ops-complete-item"><label className="module-field">Actual quantity<input type="number" min="0.01" step="0.01" value={actualQuantity} onChange={e=>setActualQuantity(e.target.value)}/></label><label className="module-field">Technician notes<input value={technicianNotes} onChange={e=>setTechnicianNotes(e.target.value)}/></label><button type="button" disabled={busy || !Number.isFinite(Number(actualQuantity)) || Number(actualQuantity)<=0} onClick={()=>void run('Work item completion',async()=>{const updated=await garageApi.completeWorkOrderItem(garageId!,selectedWorkOrder.id,item.id,{actualQuantity:Number(actualQuantity),technicianNotes:technicianNotes.trim()||undefined});const detail=await garageApi.workOrder(garageId!,selectedWorkOrder.id);setSelectedWorkOrder(detail);setMessage('Work item completed.');setActualQuantity('1');setTechnicianNotes('');return updated})}>Complete</button></div>}</div>)}</div>
      {selectedWorkOrder.status==='OPEN' || selectedWorkOrder.status==='IN_PROGRESS' ? <div className="ops-editor"><div className="workflow-grid">{select('Item type',itemType,setItemType,itemTypes)}{field('Description',description,setDescription)}{field('Quantity',quantity,setQuantity,'number')}{field('Unit price (₹)',unitPrice,setUnitPrice,'number')}</div>{button('Add line item',async()=>{const created=await garageApi.addWorkOrderItem(garageId!,selectedWorkOrder.id,{type:itemType,description,quantity:Number(quantity),unitPrice:Math.round(Number(unitPrice)*100)});setSelectedWorkOrder(await garageApi.workOrder(garageId!,selectedWorkOrder.id));setDescription('');return created},!description.trim()||Number(quantity)<1||Number(unitPrice)<0)}</div>:null}
      <div className="workflow-actions">{button('Map approved quote',async()=>{await garageApi.mapWorkOrderQuote(garageId!,selectedWorkOrder.id);setSelectedWorkOrder(await garageApi.workOrder(garageId!,selectedWorkOrder.id));return {updated:true}},!selectedWorkOrder.quoteId)}{button('Map estimate items',async()=>{await garageApi.mapWorkOrderEstimate(garageId!,selectedWorkOrder.id);setSelectedWorkOrder(await garageApi.workOrder(garageId!,selectedWorkOrder.id));return {updated:true}},!selectedWorkOrder.estimateId)}
        {selectedWorkOrder.status==='OPEN'&&button('Start work',async()=>{const updated=await garageApi.transitionWorkOrder(garageId!,selectedWorkOrder.id,'IN_PROGRESS');setSelectedWorkOrder(await garageApi.workOrder(garageId!,selectedWorkOrder.id));await refreshOperationalLists();return updated})}
        {selectedWorkOrder.status==='IN_PROGRESS'&&button('Put on hold',async()=>{const updated=await garageApi.transitionWorkOrder(garageId!,selectedWorkOrder.id,'ON_HOLD');setSelectedWorkOrder(await garageApi.workOrder(garageId!,selectedWorkOrder.id));await refreshOperationalLists();return updated})}
        {selectedWorkOrder.status==='ON_HOLD'&&button('Resume work',async()=>{const updated=await garageApi.transitionWorkOrder(garageId!,selectedWorkOrder.id,'IN_PROGRESS');setSelectedWorkOrder(await garageApi.workOrder(garageId!,selectedWorkOrder.id));await refreshOperationalLists();return updated})}
        {['OPEN','IN_PROGRESS','ON_HOLD'].includes(selectedWorkOrder.status)&&button('Cancel work order',async()=>{if(!window.confirm('Cancel this work order?'))return {cancelled:true};const updated=await garageApi.transitionWorkOrder(garageId!,selectedWorkOrder.id,'CANCELLED');setSelectedWorkOrder(await garageApi.workOrder(garageId!,selectedWorkOrder.id));await refreshOperationalLists();return updated})}
        {['OPEN','IN_PROGRESS'].includes(selectedWorkOrder.status)&&button('Complete work order',async()=>{if(!window.confirm('Mark this work order completed?'))return {cancelled:true};const updated=await garageApi.transitionWorkOrder(garageId!,selectedWorkOrder.id,'COMPLETED');setSelectedWorkOrder(await garageApi.workOrder(garageId!,selectedWorkOrder.id));await refreshOperationalLists();return updated},selectedWorkOrder.items.some(item=>!item.completedAt))}</div>
    </section>}
  </>
  else if (section === 'Invoices' || section === 'Payments') panel = <>
    <section className="panel workflow-panel">
      <div className="ops-section-heading"><div><h2>{section==='Payments'?'Payment collection':'Invoice register'}</h2><p>{section==='Payments'?'Select an invoice to review its payment history and collect an outstanding balance.':'Review draft, issued, partially paid and settled invoices.'}</p></div><span className="ops-count">{invoiceRows.length} loaded</span></div>
      {listError && <div className="api-banner api-banner-error">{listError}</div>}
      {listLoading ? <div className="ops-empty">Loading invoices…</div> : invoiceRows.length===0 ? <div className="ops-empty">No invoices found for this garage.</div> :
        <div className="ops-record-list">{invoiceRows.map(invoice=><button type="button" className={'ops-record '+(selectedInvoice?.id===invoice.id?'selected':'')} key={invoice.id} onClick={()=>void selectInvoice(invoice)}>
          <span className="ops-record-main"><b>{registerJobContexts[invoice.jobCardId]?.customer?.name || `Invoice ${invoice.id.slice(0,8)}`}</b><small>{registerJobContexts[invoice.jobCardId]?.vehicle ? `${registerJobContexts[invoice.jobCardId]?.vehicle?.registrationNumber} · ${registerJobContexts[invoice.jobCardId]?.vehicle?.make} ${registerJobContexts[invoice.jobCardId]?.vehicle?.model}` : `Job card ${invoice.jobCardId.slice(0,8)}`} · {new Date(invoice.createdAt).toLocaleDateString('en-IN')}</small></span><span className={'ops-status '+invoice.status.toLowerCase().replaceAll('_','-')}>{invoice.status.replaceAll('_',' ')}</span><b className="ops-record-total">{formatINR(invoice.total)}</b>
        </button>)}</div>}{!listLoading && operationalTotalPages > 1 && pagination}
    </section>
    {section==='Invoices' && <section className="panel workflow-panel"><h2>Create invoice</h2><p>Choose a job card and create its invoice. Totals and tax are calculated by the backend.</p>
      <JobCardPicker value={jobCardId} onChange={setJobCardId} options={jobCardOptions} customerFilter={jobCardCustomerFilter} onCustomerFilterChange={value=>{setJobCardCustomerFilter(value);setJobCardPage(0)}} vehicleFilter={jobCardVehicleFilter} onVehicleFilterChange={value=>{setJobCardVehicleFilter(value);setJobCardPage(0)}} page={jobCardPage} totalPages={jobCardTotalPages} onPageChange={setJobCardPage} loading={listLoading} serviceLabel="Workshop service" />
      {field('Invoice notes',notes,setNotes)}
      {button('Create draft invoice',async()=>{const created=await garageApi.createInvoice(garageId!,jobCardId,notes);setSelectedInvoice(created);setResourceId(created.id);await refreshOperationalLists();return created},!jobCardId)}
    </section>}
    {selectedInvoice && <section className="panel workflow-panel"><div className="ops-section-heading"><div><h2>Invoice {selectedInvoice.id.slice(0,8)}</h2><p>{selectedJobContext?.customer?.name || 'Customer details unavailable'} · {selectedJobContext?.vehicle ? `${selectedJobContext.vehicle.registrationNumber} · ${selectedJobContext.vehicle.make} ${selectedJobContext.vehicle.model}` : 'Vehicle details unavailable'} · Job card {selectedInvoice.jobCardId.slice(0,8)} · Created {new Date(selectedInvoice.createdAt).toLocaleString('en-IN')}</p></div><span className={'ops-status '+selectedInvoice.status.toLowerCase().replaceAll('_','-')}>{selectedInvoice.status.replaceAll('_',' ')}</span></div>
      <div className="ops-financial-grid"><div><small>Invoice total</small><b>{formatINR(selectedInvoice.total)}</b></div><div><small>Paid</small><b>{formatINR(selectedInvoice.amountPaid)}</b></div><div><small>Balance due</small><b>{formatINR(Math.max(0,selectedInvoice.total-selectedInvoice.amountPaid))}</b></div></div>
      <div className="ops-breakdown"><span>Subtotal <b>{formatINR(selectedInvoice.subtotal)}</b></span><span>Discount <b>{formatINR(selectedInvoice.discount)}</b></span><span>Tax <b>{formatINR(selectedInvoice.tax)}</b></span><span>Pickup & drop <b>{formatINR(selectedInvoice.pickupDropCharges)}</b></span></div>
      <div className="workflow-actions">{selectedInvoice.status==='DRAFT'&&button('Issue invoice',async()=>{const updated=await garageApi.issueInvoice(garageId!,selectedInvoice.id);setSelectedInvoice(updated);await refreshOperationalLists();return updated})}{['DRAFT','ISSUED'].includes(selectedInvoice.status)&&button('Cancel invoice',async()=>{if(!window.confirm('Cancel this invoice? This changes a financial record.'))return {cancelled:true};const updated=await garageApi.cancelInvoice(garageId!,selectedInvoice.id);setSelectedInvoice(updated);await refreshOperationalLists();return updated})}</div>
      <h3 className="ops-subheading">Payment history</h3>
      {invoicePaymentsRows.length===0?<div className="ops-empty compact">No payments recorded yet.</div>:<div className="ops-line-list">{invoicePaymentsRows.map(payment=><div className="ops-line" key={payment.id}><div><b>{formatINR(payment.amount)} · {payment.method}</b><small>{payment.reference||'No reference'} · {new Date(payment.paidAt).toLocaleString('en-IN')}</small></div></div>)}</div>}
      {section==='Payments'&&<div className="ops-payment-form"><h3 className="ops-subheading">Collect payment</h3><p>Remaining balance: <b>{formatINR(Math.max(0,selectedInvoice.total-selectedInvoice.amountPaid))}</b></p>
        {field('Amount (₹)',paymentAmount,setPaymentAmount,'number')}{select('Payment method',paymentMethod,setPaymentMethod,['CASH','UPI','CARD','BANK_TRANSFER'])}{field('Reference / transaction ID',paymentReference,setPaymentReference)}
        {button('Record payment',async()=>{const rupees=Number(paymentAmount);const amount=Math.round(rupees*100);if(!Number.isFinite(rupees)||!Number.isSafeInteger(amount)||amount<=0)throw new Error('Enter a valid payment amount greater than ₹0.');const balance=selectedInvoice.total-selectedInvoice.amountPaid;if(amount>balance)throw new Error('Payment cannot exceed the outstanding balance.');const key=paymentIdempotencyKey??crypto.randomUUID();setPaymentIdempotencyKey(key);const updatedPayment=await garageApi.recordInvoicePayment(garageId!,selectedInvoice.id,key,{amount,method:paymentMethod,reference:paymentReference.trim()||undefined});setPaymentIdempotencyKey(null);setPaymentAmount('');setPaymentReference('');await selectInvoice(selectedInvoice);await refreshOperationalLists();return updatedPayment},!Number.isFinite(Number(paymentAmount))||Number(paymentAmount)<=0||!Number.isSafeInteger(Math.round(Number(paymentAmount)*100))||Math.round(Number(paymentAmount)*100)>selectedInvoice.total-selectedInvoice.amountPaid||!['ISSUED','PARTIALLY_PAID'].includes(selectedInvoice.status))}
        <p className="workflow-hint">Payment retries retain their idempotency key. Amounts are entered in rupees and sent in paise.</p>
      </div>}
    </section>}
  </>
  else if (section === 'Pickup & Drop') panel = <>
    <section className="panel workflow-panel"><h2>Vehicle transfer</h2><p>Create and manage transfers from a job card. There is no garage-wide transfer list endpoint; use the job-card lookup.</p>
      {field('Job card ID',jobCardId,setJobCardId)}{select('Transfer type',transferType,setTransferType,['PICKUP','DROP'])}{field('Address',transferAddress,setTransferAddress)}<div className="workflow-grid">{field('Latitude',transferLat,setTransferLat,'number')}{field('Longitude',transferLng,setTransferLng,'number')}{field('Distance (km)',transferDistance,setTransferDistance,'number')}{field('Scheduled at',transferSchedule,setTransferSchedule,'datetime-local')}</div>
      <div className="workflow-actions">{button('Create transfer',()=>garageApi.createVehicleTransfer(garageId!,jobCardId,{type:transferType,addressLine:transferAddress,latitude:Number(transferLat),longitude:Number(transferLng),distanceKm:Number(transferDistance),scheduledAt:transferSchedule || undefined}),!jobCardId || !transferAddress)}{button('Load transfer',()=>garageApi.vehicleTransfer(garageId!,resourceId),!resourceId)}{button('List transfers for job card',()=>garageApi.transferByJobCard(garageId!,jobCardId),!jobCardId)}</div>
      {select('Transfer status',transferStatus,setTransferStatus,transferStatuses)}{field('Driver / assigned person ID',personId,setPersonId)}
      <div className="workflow-actions">{button('Transition transfer',()=>garageApi.transitionVehicleTransfer(garageId!,resourceId,{status:transferStatus,driverId:personId || undefined,odometer:odometer ? Number(odometer) : undefined,fuelLevel:fuelLevel || undefined,conditionNotes:notes || undefined}),!resourceId)}{button('Assign pickup role',()=>garageApi.assignTransfer(garageId!,resourceId,personId,'PICKUP'),!resourceId || !personId)}{button('Assign delivery role',()=>garageApi.assignTransfer(garageId!,resourceId,personId,'DELIVERY'),!resourceId || !personId)}{button('Start tracking',()=>garageApi.startTransferTracking(garageId!,resourceId,personId),!resourceId || !personId)}{button('Stop tracking',()=>garageApi.stopTransferTracking(garageId!,resourceId,personId),!resourceId || !personId)}</div>
    </section>
    <section className="panel workflow-panel"><h2>OTP and proof of transfer</h2>{field('Transfer ID',resourceId,setResourceId)}{select('OTP purpose',otpPurpose,setOtpPurpose,['PICKUP','DELIVERY','CUSTOMER_REGISTRATION'])}
      <div className="workflow-actions">{button('Request OTP',async()=>{setOtpVerified(false);await garageApi.requestTransferOtp(garageId!,resourceId,otpPurpose);return {requested:true}},!resourceId)}{field('OTP',otp,setOtp)}{button('Verify OTP',async()=>{await garageApi.verifyTransferOtp(garageId!,resourceId,otpPurpose,otp);setOtpVerified(true);return {verified:true}} ,!resourceId || !otp)}</div>
      {select('Proof type',proofType,setProofType,['PICKUP','DELIVERY'])}<div className="workflow-grid">{field('Odometer',odometer,setOdometer,'number')}{field('Fuel level',fuelLevel,setFuelLevel)}{field('Evidence URL',evidenceUrl,setEvidenceUrl)}</div>{field('Condition notes',notes,setNotes)}
      {button('Record proof',()=>garageApi.recordTransferProof(garageId!,resourceId,{type:proofType,odometer:odometer ? Number(odometer) : undefined,fuelLevel:fuelLevel || undefined,conditionNotes:notes || undefined,evidenceUrl:evidenceUrl || undefined}),!resourceId || !otpVerified || otpPurpose !== proofType)}
      {(!otpVerified || otpPurpose !== proofType) && <p className="workflow-hint">Verify the matching {proofType.toLowerCase()} OTP before recording this proof.</p>}
      <section className="workflow-panel"><h3>Live location and public tracking</h3>{field('Tracking token',trackingToken,setTrackingToken)}<div className="workflow-grid">{field('Latitude',trackingLatitude,setTrackingLatitude,'number')}{field('Longitude',trackingLongitude,setTrackingLongitude,'number')}{field('Accuracy (meters)',trackingAccuracy,setTrackingAccuracy,'number')}</div><div className="workflow-actions">{button('Submit driver location',()=>garageApi.updateTransferLocation(resourceId,personId,trackingToken,{latitude:Number(trackingLatitude),longitude:Number(trackingLongitude),accuracyMeters:trackingAccuracy ? Number(trackingAccuracy) : undefined,recordedAt:new Date().toISOString()}),!resourceId || !personId || !trackingToken || !trackingLatitude || !trackingLongitude)}{button('View public tracking',()=>garageApi.publicTransferTracking(trackingToken),!trackingToken)}</div></section>
    </section>
    <section className="panel workflow-panel"><h2>Pickup & Drop pricing</h2><p>Configure the fee model used by transfer requests.</p>
      {button('Save pricing',()=>garageApi.savePickupDropPricing(garageId!,{pickupEnabled:true,dropEnabled:true,baseFee:Number(unitPrice),includedKm:Number(quantity),perKmFee:Number(discount)}))}
      <div className="workflow-grid">{field('Base fee (paise)',unitPrice,setUnitPrice,'number')}{field('Included km',quantity,setQuantity,'number')}{field('Per-km fee (paise)',discount,setDiscount,'number')}</div>
    </section>
  </>
  else if (section === 'Settings') panel = <>
    <section className="panel workflow-panel"><h2>Garage profile</h2><div className="workflow-grid">{field('Garage name',garageName,setGarageName)}{field('Phone',garagePhone,setGaragePhone)}{field('Email',garageEmail,setGarageEmail)}</div>{button('Save garage profile',()=>garageApi.updateGarage(garageId!,{name:garageName || undefined,phone:garagePhone || undefined,email:garageEmail || undefined}))}</section>
    <section className="panel workflow-panel"><h2>Services</h2><div className="workflow-grid">{select('Service type',serviceType,setServiceType,['GENERAL_SERVICE','BRAKE','AC','TYRE','BATTERY','ENGINE','ELECTRICAL','DENTING_PAINTING','ROADSIDE_ASSISTANCE'])}{field('Category',serviceCategory,setServiceCategory)}{field('Display name',serviceName,setServiceName)}{field('Duration (minutes)',serviceDuration,setServiceDuration,'number')}{field('Base price (paise)',servicePrice,setServicePrice,'number')}<label className="module-field">Active<input type="checkbox" checked={serviceActive} onChange={e=>setServiceActive(e.target.checked)}/></label></div>
      <div className="workflow-actions">{button('Save service',async()=>{const saved=await garageApi.saveGarageService(garageId!,serviceType,{category:serviceCategory,displayName:serviceName,durationMinutes:Number(serviceDuration),basePrice:Number(servicePrice),active:serviceActive});setServiceRows(await garageApi.garageServices(garageId!,false));return saved})}{button('Refresh services',async()=>{const rows=await garageApi.garageServices(garageId!,false);setServiceRows(rows);return rows})}{button('Set service active',async()=>{const saved=await garageApi.setGarageServiceActive(garageId!,serviceType,serviceActive);setServiceRows(await garageApi.garageServices(garageId!,false));return saved})}</div>
      {serviceRows.map((row:any)=><div className="workflow-row" key={row.id}><b>{row.displayName}</b><span>{row.serviceType} · {row.durationMinutes} min · {row.active?'Active':'Inactive'}</span><button type="button" onClick={()=>{setServiceType(row.serviceType);setServiceCategory(row.category);setServiceName(row.displayName);setServiceDuration(String(row.durationMinutes));setServicePrice(String(row.basePrice));setServiceActive(row.active)}}>Edit</button></div>)}
    </section>
    <section className="panel workflow-panel"><h2>Capacity and working hours</h2><p className="workflow-hint">The current backend exposes write endpoints but no read endpoints for capacity or working hours. Existing values are intentionally not guessed. Enter the exact values you want to save.</p>{field('Service bays',capacity,setCapacity,'number')}{button('Save capacity',()=>garageApi.setGarageCapacity(garageId!,Number(capacity)),!capacity || Number(capacity) < 1)}
      <div className="workflow-grid">{select('Day',workingDay,setWorkingDay,['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY','SUNDAY'])}{field('Opens',openTime,setOpenTime,'time')}{field('Closes',closeTime,setCloseTime,'time')}<label className="module-field">Closed<input type="checkbox" checked={dayClosed} onChange={e=>setDayClosed(e.target.checked)}/></label></div>{button('Save working hours',()=>garageApi.setWorkingHours(garageId!,workingDay,{openTime:dayClosed?undefined:openTime,closeTime:dayClosed?undefined:closeTime,closed:dayClosed}),!dayClosed && (!openTime || !closeTime || openTime >= closeTime))}
    </section>
    <section className="panel workflow-panel"><h2>Closures and capabilities</h2>{field('Closure date',closureDate,setClosureDate,'date')}{field('Reason',closureReason,setClosureReason)}{button('Add closure',()=>garageApi.addGarageClosure(garageId!,{closureDate,reason:closureReason || undefined}),!closureDate)}
      {capabilities.map((cap:any)=><label className="workflow-row" key={cap.key}><span><b>{cap.name}</b><small>{cap.description}</small></span><input type="checkbox" checked={cap.enabled} onChange={e=>setCapabilities(rows=>rows.map(r=>r.key===cap.key?{...r,enabled:e.target.checked}:r))}/></label>)}
      {button('Save capabilities',async()=>{const rows=await garageApi.setCapabilities(garageId!,Object.fromEntries(capabilities.map((cap:any)=>[cap.key,{enabled:cap.enabled}])));setCapabilities(rows);return rows},capabilities.length===0)}
    </section>
  </>
  else if (section === 'Reports') panel = <section className="panel workflow-panel"><h2>Garage performance</h2><p>Live, server-calculated metrics. Revenue figures cover the last 30 calendar days and are returned by the backend in paise.</p>
    <div className="workflow-grid">
      <div className="metric-card"><div className="metric-top"><span>Total revenue</span></div><div className="metric-value">{reportRevenue ? formatINR(reportRevenue.totalRevenue) : '—'}</div><div className="metric-foot"><span>{reportRevenue ? reportRevenue.invoiceCount + ' invoices' : 'Unavailable'}</span></div></div>
      <div className="metric-card"><div className="metric-top"><span>Collected</span></div><div className="metric-value">{reportRevenue ? formatINR(reportRevenue.totalCollected) : '—'}</div><div className="metric-foot"><span>{reportRevenue ? reportRevenue.paidInvoiceCount + ' paid invoices' : 'Unavailable'}</span></div></div>
      <div className="metric-card"><div className="metric-top"><span>Outstanding</span></div><div className="metric-value">{reportRevenue ? formatINR(reportRevenue.outstanding) : '—'}</div><div className="metric-foot"><span>Last 30 days</span></div></div>
      <div className="metric-card"><div className="metric-top"><span>Active job cards</span></div><div className="metric-value">{reportSummary ? reportSummary.activeJobCards : '—'}</div><div className="metric-foot"><span>{reportSummary ? reportSummary.totalJobCards + ' total job cards' : 'Unavailable'}</span></div></div>
    </div>
    <p className="workflow-hint">{reportRevenue ? 'Period: ' + reportRevenue.fromDate + ' to ' + reportRevenue.toDate : 'Revenue data is unavailable for your current permissions or this period.'}</p>
  </section>
  else if (section === 'Bookings') panel = <section className="panel workflow-panel"><h2>Booking lookup</h2><p>Search a booking by its reference. The booking queue is available in the Bookings workspace.</p>{field('Booking ID',resourceId,setResourceId)}<div className="workflow-actions">{button('Load booking',()=>garageApi.booking(garageId!,resourceId),!resourceId)}{button('Confirm booking',()=>garageApi.updateBookingStatus(garageId!,resourceId,'CONFIRMED'),!resourceId)}{button('Cancel booking',()=>garageApi.updateBookingStatus(garageId!,resourceId,'CANCELLED'),!resourceId)}{button('Mark completed',()=>garageApi.updateBookingStatus(garageId!,resourceId,'COMPLETED'),!resourceId)}</div>{field('New start time',transferSchedule,setTransferSchedule,'datetime-local')}{button('Reschedule booking',()=>garageApi.rescheduleBooking(garageId!,resourceId,transferSchedule),!resourceId || !transferSchedule)}</section>

  return <div className="workspace">
    <div className="workspace-heading"><div><h2>{heading}</h2><p>{subheading}</p></div></div>
    {!garageId && <div className="api-banner api-banner-error">No active garage membership found for this account.</div>}
    {error && <div className="api-banner api-banner-error">{error}</div>}
    {message && <div className="module-demo-note">{message}</div>}
    {panel}

  </div>
}
