function formatINR(paise: number) { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(paise / 100) }

import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { garageApi, type GarageServiceType, type DashboardSummary, type DashboardRevenue } from './api'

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
  const [result, setResult] = useState<unknown>(null)
  const [reportSummary, setReportSummary] = useState<DashboardSummary | null>(null)
  const [reportRevenue, setReportRevenue] = useState<DashboardRevenue | null>(null)

  const run = async (label: string, operation: () => Promise<unknown>) => {
    if (!garageId) { setError('No active garage membership is available.'); return }
    setBusy(true); setError(''); setMessage('')
    try { const value = await operation(); setResult(value ?? { success: true }); if (value && typeof value === 'object' && !Array.isArray(value) && 'id' in value && typeof (value as {id?:unknown}).id === 'string') setResourceId((value as {id:string}).id); setMessage(label + ' completed successfully.'); return true }
    catch (e) { setError(e instanceof Error ? e.message : 'The backend request failed.'); return false }
    finally { setBusy(false) }
  }
  const submit = (fn: () => Promise<unknown>, label: string) => (event: FormEvent) => { event.preventDefault(); void run(label, fn) }
  const recordPayment = async () => {
    const key = paymentIdempotencyKey ?? crypto.randomUUID()
    setPaymentIdempotencyKey(key)
    const succeeded = await run('Payment recording', () => garageApi.recordInvoicePayment(garageId!, resourceId, key, { amount: Number(paymentAmount), method: paymentMethod, reference: paymentReference || undefined }))
    if (succeeded) setPaymentIdempotencyKey(null)
  }
  const json = (value: unknown) => <pre className="workflow-json">{JSON.stringify(value, null, 2)}</pre>
  const field = (label: string, value: string, set: (v: string) => void, type = 'text') => <label className="module-field">{label}<input type={type} value={value} onChange={e => set(e.target.value)} /></label>
  const select = <T extends string,>(label: string, value: T, set: (v: T) => void, values: readonly T[]) => <label className="module-field">{label}<select value={value} onChange={e => set(e.target.value as T)}>{values.map(v => <option key={v} value={v}>{v.replaceAll('_',' ')}</option>)}</select></label>
  const button = (label: string, action: () => Promise<unknown>, disabled = false) => <button type="button" className="button button-secondary" disabled={busy || disabled} onClick={() => void run(label, action)}>{label}</button>
  const idFields = <>{field('Job card ID', jobCardId, setJobCardId)}{field('Resource ID', resourceId, setResourceId)}{field('Item ID (when needed)', itemId, setItemId)}</>

  useEffect(() => {
    setOtpVerified(false)
  }, [resourceId, otpPurpose, otp])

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

  const titleMap: Record<string,string> = {
    'Quotes & Estimates':'Estimates and quotes','Work Orders':'Work orders','Invoices':'Invoices',
    Payments:'Payments','Pickup & Drop':'Pickup and drop operations',Settings:'Garage configuration',
    Reports:'Reports','Bookings':'Booking lookup and management',
  }
  const heading = titleMap[section] ?? section
  const subheading = section === 'Reports'
    ? 'The current backend does not expose a garage-wide reporting or analytics endpoint.'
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
  else if (section === 'Work Orders') panel = <section className="panel workflow-panel"><h2>Work order lifecycle</h2><p>Create a work order from a job card, map an estimate/quote, add and complete items, and transition its status.</p>
    {idFields}
    <div className="workflow-actions">{button('Create work order',()=>garageApi.createWorkOrder(garageId!,jobCardId),!jobCardId)}{button('Load work order',()=>garageApi.workOrder(garageId!,resourceId),!resourceId)}{button('Map quote items',()=>garageApi.mapWorkOrderQuote(garageId!,resourceId),!resourceId)}{button('Map estimate items',()=>garageApi.mapWorkOrderEstimate(garageId!,resourceId),!resourceId)}</div>
    <div className="workflow-grid">{select('Item type',itemType,setItemType,itemTypes)}{field('Description',description,setDescription)}{field('Stock item ID (optional)',serviceId,setServiceId)}{field('Quantity',quantity,setQuantity,'number')}{field('Unit price (paise)',unitPrice,setUnitPrice,'number')}{field('Actual quantity',estimatedCost,setEstimatedCost,'number')}</div>
    <div className="workflow-actions">{button('Add work-order item',()=>garageApi.addWorkOrderItem(garageId!,resourceId,{type:itemType,description,stockItemId:serviceId || null,quantity:Number(quantity),unitPrice:Number(unitPrice)}),!resourceId || !description)}{button('Complete item',()=>garageApi.completeWorkOrderItem(garageId!,resourceId,itemId,{actualQuantity:Number(estimatedCost),technicianNotes:notes}),!resourceId || !itemId)}{select('Next status',transferStatus,setTransferStatus,['OPEN','IN_PROGRESS','ON_HOLD','COMPLETED','CANCELLED'])}{button('Transition work order',()=>garageApi.transitionWorkOrder(garageId!,resourceId,transferStatus),!resourceId)}</div>
  </section>
  else if (section === 'Invoices' || section === 'Payments') panel = <section className="panel workflow-panel"><h2>{section === 'Payments' ? 'Record and review payments' : 'Invoice lifecycle'}</h2><p>Invoices and payments are contextual to a job card/invoice. The backend does not expose garage-wide invoice/payment collections.</p>
    {field('Job card ID',jobCardId,setJobCardId)}{field('Invoice ID',resourceId,setResourceId)}{field('Invoice notes',notes,setNotes)}
    <div className="workflow-actions">{button('Create invoice',()=>garageApi.createInvoice(garageId!,jobCardId,notes),!jobCardId)}{button('Load invoice',()=>garageApi.invoice(garageId!,resourceId),!resourceId)}{button('Issue invoice',()=>garageApi.issueInvoice(garageId!,resourceId),!resourceId)}{button('Cancel invoice',()=>{if(!window.confirm('Cancel this invoice? This changes the live financial record.')) return Promise.resolve({cancelled:true});return garageApi.cancelInvoice(garageId!,resourceId)},!resourceId)}{button('Load invoice payments',()=>garageApi.invoicePayments(garageId!,resourceId),!resourceId)}</div>
    <div className="workflow-grid">{field('Payment amount (paise)',paymentAmount,setPaymentAmount,'number')}{select('Payment method',paymentMethod,setPaymentMethod,['CASH','UPI','CARD','BANK_TRANSFER'])}{field('Payment reference',paymentReference,setPaymentReference)}</div>
    {button('Record payment',recordPayment,!resourceId || Number(paymentAmount) <= 0)}
    <p className="workflow-hint">The same idempotency key is reused if you retry after a network error. A new key is created only after a successful payment or when starting a new payment.</p>
  </section>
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
    {result !== null && <section className="panel workflow-panel"><div className="workflow-result-head"><h2>Latest backend response</h2><button type="button" className="button button-secondary" onClick={()=>setResult(null)}>Clear</button></div>{json(result)}</section>}
  </div>
}
