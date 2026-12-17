import { useEffect, useState } from 'react'
import JobCardPicker from './JobCardPicker'
import { ApiError, garageApi, type Customer, type Vehicle, type JobCard, type WorkOrder, type Invoice, type InvoicePayment, type GarageService, type StockItem } from '../api'

type InspectionItem = { id: string; category: string; checklistItem: string; condition: string; notes?: string; recommendedAction?: string; estimatedCost?: number }
type Inspection = { id: string; status: 'DRAFT'|'COMPLETED'; overallNotes?: string; items: InspectionItem[] }
type EstimateItem = { id: string; type: string; description: string; quantity: number; unitPrice: number; discount: number; tax: number; total: number }
type Estimate = { id: string; status: string; subtotal: number; discount: number; tax: number; total: number; notes?: string; items: EstimateItem[] }
type Quote = { id: string; status: string; notes?: string }

type Props = { garageId: string }

const categories = ['ENGINE','BRAKES','TYRES','BATTERY','AC','ELECTRICAL','EXTERIOR','INTERIOR']
const conditions = ['GOOD','ATTENTION_REQUIRED','CRITICAL','NOT_CHECKED']
const itemTypes = ['LABOUR','PART','SERVICE','OTHER']

function inr(paise: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 }).format(paise / 100)
}

export default function JobCardLifecycle({ garageId }: Props) {
  const [jobCardId, setJobCardId] = useState('')
  const [job, setJob] = useState<JobCard | null>(null)
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [vehicle, setVehicle] = useState<Vehicle | null>(null)
  const [inspection, setInspection] = useState<Inspection | null>(null)
  const [estimate, setEstimate] = useState<Estimate | null>(null)
  const [quote, setQuote] = useState<Quote | null>(null)
  const [services, setServices] = useState<GarageService[]>([])
  const [selectedFindingId, setSelectedFindingId] = useState('')
  const [selectedServiceId, setSelectedServiceId] = useState('')
  const [quoteNotes, setQuoteNotes] = useState('')
  const [workOrder, setWorkOrder] = useState<WorkOrder | null>(null)
  const [stockItems, setStockItems] = useState<StockItem[]>([])
  const [selectedStockItemId, setSelectedStockItemId] = useState('')
  const [workItemType, setWorkItemType] = useState<'LABOUR'|'PART'|'SERVICE'|'OTHER'>('LABOUR')
  const [workItemDescription, setWorkItemDescription] = useState('')
  const [workItemQuantity, setWorkItemQuantity] = useState('1')
  const [workItemPrice, setWorkItemPrice] = useState('0')
  const [actualQuantities, setActualQuantities] = useState<Record<string,string>>({})
  const [workItemNotes, setWorkItemNotes] = useState<Record<string,string>>({})
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [payments, setPayments] = useState<InvoicePayment[]>([])
  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'CASH'|'UPI'|'CARD'|'BANK_TRANSFER'>('UPI')
  const [paymentReference, setPaymentReference] = useState('')
  const [paymentIdempotencyKey, setPaymentIdempotencyKey] = useState<string | null>(null)
  const [paymentOutcomeUnknown, setPaymentOutcomeUnknown] = useState(false)
  const [inspectionNotes, setInspectionNotes] = useState('')
  const [category, setCategory] = useState('ENGINE')
  const [condition, setCondition] = useState('ATTENTION_REQUIRED')
  const [checklistItem, setChecklistItem] = useState('')
  const [findingNotes, setFindingNotes] = useState('')
  const [recommendedAction, setRecommendedAction] = useState('')
  const [estimatedCost, setEstimatedCost] = useState('0')
  const [estimateNotes, setEstimateNotes] = useState('')
  const [itemType, setItemType] = useState('LABOUR')
  const [itemDescription, setItemDescription] = useState('')
  const [itemQuantity, setItemQuantity] = useState('1')
  const [itemPrice, setItemPrice] = useState('0')
  const [itemDiscount, setItemDiscount] = useState('0')
  const [itemTax, setItemTax] = useState('0')
  const [jobDiagnosis, setJobDiagnosis] = useState('')
  const [workPerformed, setWorkPerformed] = useState('')
  const [technicianNotes, setTechnicianNotes] = useState('')
  const [odometer, setOdometer] = useState('')
  const [reportedIssue, setReportedIssue] = useState('')
  const [invoiceNotes, setInvoiceNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    setJobCardId(''); setJob(null); setCustomer(null); setVehicle(null)
    setInspection(null); setEstimate(null); setQuote(null); setWorkOrder(null); setInvoice(null); setPayments([]); setPaymentIdempotencyKey(null); setPaymentOutcomeUnknown(false)
    setError(''); setMessage('')
    garageApi.garageServices(garageId, true).then(setServices).catch(() => setServices([]))
    garageApi.inventory(garageId,0,100).then(page=>setStockItems(page.content.filter(item=>item.active))).catch(()=>setStockItems([]))
  }, [garageId])

  const perform = async (label: string, action: () => Promise<unknown>) => {
    setLoading(true); setError(''); setMessage('')
    try {
      await action()
      setMessage(label + ' completed.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : label + ' failed.')
    } finally { setLoading(false) }
  }

  const loadJob = async () => {
    if (!jobCardId) return
    await perform('Job card loaded', async () => {
      const fresh = await garageApi.jobCard(garageId, jobCardId)
      const [customerRow, vehicles] = await Promise.all([
        garageApi.customer(garageId, fresh.customerId),
        garageApi.vehicles(garageId, fresh.customerId),
      ])
      setJob(fresh); setCustomer(customerRow); setVehicle(vehicles.find(row => row.id === fresh.vehicleId) ?? null)
      setOdometer(fresh.odometerReading == null ? '' : String(fresh.odometerReading))
      setReportedIssue(fresh.reportedIssue || '')
      setJobDiagnosis(fresh.diagnosis || '')
      setWorkPerformed(fresh.workPerformed || '')
      setTechnicianNotes(fresh.technicianNotes || '')
      setInspection(null); setEstimate(null); setQuote(null); setWorkOrder(null); setInvoice(null); setPayments([]); setPaymentIdempotencyKey(null); setPaymentOutcomeUnknown(false)
      // Rehydrate linked resources through the supported garage-scoped search endpoints.
      const [orders, invoices] = await Promise.allSettled([
        garageApi.workOrders(garageId, undefined, 0, 20, fresh.id),
        garageApi.invoices(garageId, undefined, 0, 20, fresh.id),
      ])
      if (orders.status === 'fulfilled' && orders.value.content.length) {
        const order = await garageApi.workOrder(garageId, orders.value.content[0].id)
        setWorkOrder(order)
        if (order.quoteId) setQuote({id:order.quoteId,status:'LINKED'})
        if (order.estimateId) {
          try { setEstimate(await garageApi.estimate(garageId, order.estimateId) as Estimate) } catch { /* estimate access may be restricted */ }
        }
      }
      if (invoices.status === 'fulfilled' && invoices.value.content.length) {
        const latestInvoice = await garageApi.invoice(garageId, invoices.value.content[0].id)
        setInvoice(latestInvoice)
        try { setPayments(await garageApi.invoicePayments(garageId, latestInvoice.id)) } catch { setPayments([]) }
      }
    })
  }

  const refreshWorkOrder = async (id: string) => setWorkOrder(await garageApi.workOrder(garageId, id))

  return <section className="panel workflow-panel">
    <div className="ops-section-heading"><div><h2>Job card lifecycle</h2><p>Load one job card and manage its inspection, estimate, work order and invoice from the same workspace.</p></div></div>
    <JobCardPicker garageId={garageId} value={jobCardId} onChange={value => { setJobCardId(value); setJob(null); setInspection(null); setEstimate(null); setWorkOrder(null); setInvoice(null) }} />
    <div className="workflow-actions"><button type="button" className="button button-primary" disabled={!jobCardId || loading} onClick={() => void loadJob()}>Load job card</button></div>
    {error && <div className="api-banner api-banner-error" role="alert">{error}</div>}
    {message && <p className="module-demo-note" role="status">{message}</p>}
    {loading && <p className="workflow-hint" aria-live="polite">Saving or loading…</p>}
    {job && <>
      <div className="ops-section-heading"><div><h3>{customer?.name || 'Customer'} · {vehicle ? vehicle.registrationNumber + ' · ' + vehicle.make + ' ' + vehicle.model : 'Vehicle details unavailable'}</h3><p>Job card {job.id} · Created {new Date(job.createdAt).toLocaleString('en-IN')}</p><p>{job.reportedIssue || 'No reported issue'}</p></div><span className={'ops-status ' + job.status.toLowerCase().replaceAll('_','-')}>{job.status.replaceAll('_',' ')}</span></div>
      <div className="workflow-grid">
        <label className="module-field">Odometer<input type="number" min="0" value={odometer} onChange={e=>setOdometer(e.target.value)} /></label>
        <label className="module-field">Reported issue<input value={reportedIssue} onChange={e=>setReportedIssue(e.target.value)} /></label>
        <label className="module-field">Diagnosis<input value={jobDiagnosis} onChange={e=>setJobDiagnosis(e.target.value)} /></label>
        <label className="module-field">Work performed<input value={workPerformed} onChange={e=>setWorkPerformed(e.target.value)} /></label>
        <label className="module-field">Technician notes<input value={technicianNotes} onChange={e=>setTechnicianNotes(e.target.value)} /></label>
      </div>
      <div className="workflow-actions">
        <button type="button" className="button button-secondary" disabled={loading || ['CLOSED','CANCELLED'].includes(job.status)} onClick={() => void perform('Job card update', async()=>{const updated=await garageApi.updateJobCard(garageId,job.id,{odometerReading:odometer.trim()?Number(odometer):undefined,reportedIssue,diagnosis:jobDiagnosis,workPerformed,technicianNotes});setJob(updated)})}>Save job card</button>
        {job.status==='OPEN' && <button type="button" className="button button-secondary" disabled={loading} onClick={()=>void perform('Job started',async()=>setJob(await garageApi.updateJobCardStatus(garageId,job.id,'IN_PROGRESS')))}>Start job</button>}
        {job.status==='IN_PROGRESS' && <button type="button" className="button button-secondary" disabled={loading} onClick={()=>void perform('Job marked ready',async()=>setJob(await garageApi.updateJobCardStatus(garageId,job.id,'READY_FOR_DELIVERY')))}>Mark ready for delivery</button>}
        {job.status==='READY_FOR_DELIVERY' && <button type="button" className="button button-secondary" disabled={loading} onClick={()=>void perform('Job closed',async()=>setJob(await garageApi.updateJobCardStatus(garageId,job.id,'CLOSED')))}>Close job card</button>}
      </div>
      <div className="workflow-grid">
        <section className="workflow-panel">
          <h3>1. Inspection</h3>
          {!inspection ? <><label className="module-field">Overall notes<input value={inspectionNotes} onChange={e=>setInspectionNotes(e.target.value)} /></label><button type="button" className="button button-secondary" disabled={loading} onClick={()=>void perform('Inspection created',async()=>setInspection(await garageApi.createInspection(garageId,job.id,inspectionNotes) as Inspection))}>Create inspection</button></> : <>
            <p className="workflow-hint">Inspection {inspection.id} · {inspection.status}</p>
            <div className="workflow-grid">
              <label className="module-field">Category<select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(v=><option key={v}>{v}</option>)}</select></label>
              <label className="module-field">Condition<select value={condition} onChange={e=>setCondition(e.target.value)}>{conditions.map(v=><option key={v}>{v}</option>)}</select></label>
              <label className="module-field">Finding<input value={checklistItem} onChange={e=>setChecklistItem(e.target.value)} /></label>
              <label className="module-field">Recommended action<input value={recommendedAction} onChange={e=>setRecommendedAction(e.target.value)} /></label>
              <label className="module-field">Estimated cost (₹)<input type="number" min="0" value={estimatedCost} onChange={e=>setEstimatedCost(e.target.value)} /></label>
              <label className="module-field">Notes<input value={findingNotes} onChange={e=>setFindingNotes(e.target.value)} /></label>
            </div>
            <button type="button" className="button button-secondary" disabled={loading || inspection.status!=='DRAFT' || !checklistItem.trim() || !Number.isFinite(Number(estimatedCost)) || Number(estimatedCost)<0} onClick={()=>void perform('Finding added',async()=>{await garageApi.addInspectionItems(garageId,inspection.id,[{category,condition,checklistItem,notes:findingNotes,recommendedAction,estimatedCost:Math.round(Number(estimatedCost)*100)}]);setInspection(await garageApi.inspection(garageId,inspection.id) as Inspection);setChecklistItem('');setFindingNotes('');setRecommendedAction('')})}>Add finding</button>
            {inspection.items?.map(item=><div className="workflow-row" key={item.id}><b>{item.checklistItem}</b><span>{item.category} · {item.condition}{item.recommendedAction ? ' · ' + item.recommendedAction : ''}</span></div>)}
            {inspection.status==='DRAFT' && <button type="button" className="button button-secondary" disabled={loading || !inspection.items?.length} onClick={()=>void perform('Inspection completed',async()=>{await garageApi.completeInspection(garageId,inspection.id);setInspection(await garageApi.inspection(garageId,inspection.id) as Inspection)})}>Complete inspection</button>}
          </>}
        </section>
        <section className="workflow-panel">
          <h3>2. Estimate</h3>
          {!estimate ? <><label className="module-field">Estimate notes<input value={estimateNotes} onChange={e=>setEstimateNotes(e.target.value)} /></label><button type="button" className="button button-secondary" disabled={loading} onClick={()=>void perform('Estimate created',async()=>setEstimate(await garageApi.createEstimate(garageId,job.id,estimateNotes) as Estimate))}>Create estimate</button></> : <>
            <p className="workflow-hint">Estimate {estimate.id} · {estimate.status} · Total {inr(estimate.total)}</p>
            <div className="workflow-grid">
              <label className="module-field">Type<select value={itemType} onChange={e=>setItemType(e.target.value)}>{itemTypes.map(v=><option key={v}>{v}</option>)}</select></label>
              <label className="module-field">Description<input value={itemDescription} onChange={e=>setItemDescription(e.target.value)} /></label>
              <label className="module-field">Quantity<input type="number" min="1" value={itemQuantity} onChange={e=>setItemQuantity(e.target.value)} /></label>
              <label className="module-field">Unit price (₹)<input type="number" min="0" value={itemPrice} onChange={e=>setItemPrice(e.target.value)} /></label>
              <label className="module-field">Discount (₹)<input type="number" min="0" value={itemDiscount} onChange={e=>setItemDiscount(e.target.value)} /></label>
              <label className="module-field">Tax (₹)<input type="number" min="0" value={itemTax} onChange={e=>setItemTax(e.target.value)} /></label>
            </div>
            <button type="button" className="button button-secondary" disabled={loading || estimate.status!=='DRAFT' || !itemDescription.trim() || !Number.isSafeInteger(Number(itemQuantity)) || Number(itemQuantity)<1 || [itemPrice,itemDiscount,itemTax].some(v=>!Number.isFinite(Number(v))||Number(v)<0)} onClick={()=>void perform('Estimate item added',async()=>{await garageApi.addEstimateItem(garageId,estimate.id,{type:itemType,description:itemDescription,quantity:Number(itemQuantity),unitPrice:Math.round(Number(itemPrice)*100),discount:Math.round(Number(itemDiscount)*100),tax:Math.round(Number(itemTax)*100)});setEstimate(await garageApi.estimate(garageId,estimate.id) as Estimate);setItemDescription('')})}>Add estimate item</button>
            {estimate.items?.map(item=><div className="workflow-row" key={item.id}><b>{item.description}</b><span>{item.quantity} × {inr(item.unitPrice)} · {inr(item.total)}</span></div>)}
            <div className="workflow-actions">
              {estimate.status==='DRAFT' && <button type="button" className="button button-secondary" disabled={loading || !estimate.items?.length} onClick={()=>void perform('Estimate sent',async()=>{await garageApi.estimateAction(garageId,estimate.id,'send');setEstimate(await garageApi.estimate(garageId,estimate.id) as Estimate)})}>Send estimate</button>}
              {estimate.status==='SENT' && <button type="button" className="button button-secondary" disabled={loading} onClick={()=>void perform('Estimate approved',async()=>{await garageApi.estimateAction(garageId,estimate.id,'approve');setEstimate(await garageApi.estimate(garageId,estimate.id) as Estimate)})}>Approve estimate</button>}
            </div>
          </>}
        </section>
      </div>
      <section className="workflow-panel">
        <h3>3. Quote</h3>
        {!quote ? <>
          <div className="workflow-grid">
            <label className="module-field">Inspection finding<select value={selectedFindingId} onChange={e=>setSelectedFindingId(e.target.value)}><option value="">Choose an inspection finding</option>{inspection?.items?.map(item=><option key={item.id} value={item.id}>{item.checklistItem} · {item.condition}</option>)}</select></label>
            <label className="module-field">Garage service<select value={selectedServiceId} onChange={e=>setSelectedServiceId(e.target.value)}><option value="">Choose a configured service</option>{services.map(service=><option key={service.id} value={service.id}>{service.displayName} · {inr(service.basePrice)}</option>)}</select></label>
            <label className="module-field">Quote notes<input value={quoteNotes} onChange={e=>setQuoteNotes(e.target.value)} /></label>
          </div>
          <button type="button" className="button button-secondary" disabled={loading || inspection?.status!=='COMPLETED' || !selectedFindingId || !selectedServiceId} onClick={()=>void perform('Quote created',async()=>{const created=await garageApi.createQuote(garageId,job.id,{notes:quoteNotes,items:[{inspectionItemId:selectedFindingId,serviceId:selectedServiceId,type:'SERVICE',quantity:1,discount:0}]}) as Quote;setQuote(created)})}>Create quote from finding</button>
          {inspection?.status!=='COMPLETED' && <p className="workflow-hint">Complete the inspection before creating a quote.</p>}
          {services.length===0 && <p className="workflow-hint">No active configured garage services are available.</p>}
        </> : <>
          <p className="workflow-hint">Quote {quote.id} · {quote.status}. Quote detail retrieval is not exposed by the backend.</p>
          {quote.status!=='LINKED' && quote.status!=='SENT' && <button type="button" className="button button-secondary" disabled={loading} onClick={()=>void perform('Quote sent',async()=>setQuote(await garageApi.quoteAction(garageId,quote.id,'send') as Quote))}>Send quote</button>}
        </>}
      </section>
      <div className="workflow-grid">
        <section className="workflow-panel"><h3>4. Work order</h3>{!workOrder ? (
          <>
            <button type="button" className="button button-secondary" disabled={loading || job.status!=='IN_PROGRESS'} onClick={()=>void perform('Work order created',async()=>setWorkOrder(await garageApi.createWorkOrder(garageId,job.id)))}>Create work order</button>
            {job.status!=='IN_PROGRESS' && <p className="workflow-hint">Start the job card before creating its work order.</p>}
          </>
        ) : <>
          <p className="workflow-hint">{workOrder.id} · {workOrder.status} · {workOrder.items.length} items</p>
          {workOrder.items.map(item=><div className="workflow-row" key={item.id}><div><b>{item.description}</b><small>{item.type} · {item.completedAt?'Completed':item.actualQuantity+'/'+item.plannedQuantity+' actual/planned'} · {inr(item.unitPrice)} per unit</small>{!item.completedAt && <div className="workflow-grid"><label className="module-field">Actual quantity<input type="number" min="0" max={item.plannedQuantity} value={actualQuantities[item.id] ?? String(item.plannedQuantity)} onChange={e=>setActualQuantities(rows=>({...rows,[item.id]:e.target.value}))}/></label><label className="module-field">Technician notes<input value={workItemNotes[item.id] ?? item.technicianNotes ?? ''} onChange={e=>setWorkItemNotes(rows=>({...rows,[item.id]:e.target.value}))}/></label><button type="button" className="button button-secondary" disabled={loading || (item.type==='PART' && !item.stockItemId)} onClick={()=>void perform('Work item completed',async()=>{const actual=Number(actualQuantities[item.id] ?? item.plannedQuantity);if(!Number.isSafeInteger(actual)||actual<0||actual>item.plannedQuantity)throw new Error('Actual quantity must be a whole number between zero and planned quantity.');await garageApi.completeWorkOrderItem(garageId,workOrder.id,item.id,{actualQuantity:actual,technicianNotes:workItemNotes[item.id] ?? item.technicianNotes ?? ''});await refreshWorkOrder(workOrder.id)})}>Complete item</button>{item.type==='PART' && !item.stockItemId && <p className="workflow-hint">This part has no linked inventory item. Add it again with a stock item before recording consumption.</p>}</div>}</div></div>)}
          {['OPEN','IN_PROGRESS'].includes(workOrder.status) && <div className="workflow-panel"><h4>Add work item</h4><div className="workflow-grid"><label className="module-field">Type<select value={workItemType} onChange={e=>setWorkItemType(e.target.value as typeof workItemType)}>{itemTypes.map(v=><option key={v}>{v}</option>)}</select></label><label className="module-field">Description<input value={workItemDescription} onChange={e=>setWorkItemDescription(e.target.value)}/></label><label className="module-field">Quantity<input type="number" min="1" value={workItemQuantity} onChange={e=>setWorkItemQuantity(e.target.value)}/></label><label className="module-field">Unit price (₹)<input type="number" min="0" value={workItemPrice} onChange={e=>setWorkItemPrice(e.target.value)}/></label>{workItemType==='PART' && <label className="module-field">Stock item<select value={selectedStockItemId} onChange={e=>setSelectedStockItemId(e.target.value)}><option value="">Select stock item</option>{stockItems.map(item=><option key={item.id} value={item.id}>{item.name} · {item.quantityOnHand} available</option>)}</select></label>}</div><button type="button" className="button button-secondary" disabled={loading || !workItemDescription.trim() || !Number.isSafeInteger(Number(workItemQuantity)) || Number(workItemQuantity)<1 || !Number.isFinite(Number(workItemPrice)) || Number(workItemPrice)<0 || (workItemType==='PART' && !selectedStockItemId)} onClick={()=>void perform('Work item added',async()=>{await garageApi.addWorkOrderItem(garageId,workOrder.id,{type:workItemType,description:workItemDescription,stockItemId:workItemType==='PART'?selectedStockItemId:undefined,quantity:Number(workItemQuantity),unitPrice:Math.round(Number(workItemPrice)*100)});await refreshWorkOrder(workOrder.id);setWorkItemDescription('');setSelectedStockItemId('')})}>Add work item</button></div>}
          <div className="workflow-actions">
            {workOrder.status==='OPEN' && <button type="button" className="button button-secondary" disabled={loading} onClick={()=>void perform('Work started',async()=>{await garageApi.transitionWorkOrder(garageId,workOrder.id,'IN_PROGRESS');await refreshWorkOrder(workOrder.id)})}>Start work</button>}
            {workOrder.status==='IN_PROGRESS' && <button type="button" className="button button-secondary" disabled={loading} onClick={()=>void perform('Work placed on hold',async()=>{await garageApi.transitionWorkOrder(garageId,workOrder.id,'ON_HOLD');await refreshWorkOrder(workOrder.id)})}>Put on hold</button>}
            {workOrder.status==='ON_HOLD' && <button type="button" className="button button-secondary" disabled={loading} onClick={()=>void perform('Work resumed',async()=>{await garageApi.transitionWorkOrder(garageId,workOrder.id,'IN_PROGRESS');await refreshWorkOrder(workOrder.id)})}>Resume work</button>}
            {['OPEN','IN_PROGRESS','ON_HOLD'].includes(workOrder.status) && <button type="button" className="button button-secondary" disabled={loading} onClick={()=>void perform('Work order cancelled',async()=>{if(!window.confirm('Cancel this work order?'))return;await garageApi.transitionWorkOrder(garageId,workOrder.id,'CANCELLED');await refreshWorkOrder(workOrder.id)})}>Cancel work order</button>}
            {workOrder.status==='IN_PROGRESS' && <button type="button" className="button button-secondary" disabled={loading || workOrder.items.some(item=>!item.completedAt)} onClick={()=>void perform('Work order completed',async()=>{await garageApi.transitionWorkOrder(garageId,workOrder.id,'COMPLETED');await refreshWorkOrder(workOrder.id);setJob(await garageApi.jobCard(garageId,job.id))})}>Complete work order</button>}
          </div>
          {workOrder.estimateId && <button type="button" className="button button-secondary" disabled={loading || workOrder.status!=='OPEN' || workOrder.items.length>0} onClick={()=>void perform('Estimate items mapped',async()=>{await garageApi.mapWorkOrderEstimate(garageId,workOrder.id);await refreshWorkOrder(workOrder.id)})}>Map estimate items</button>}
          {workOrder.quoteId && <button type="button" className="button button-secondary" disabled={loading || workOrder.status!=='OPEN' || workOrder.items.length>0} onClick={()=>void perform('Quote items mapped',async()=>{await garageApi.mapWorkOrderQuote(garageId,workOrder.id);await refreshWorkOrder(workOrder.id)})}>Map quote items</button>}
        </>}</section>
        <section className="workflow-panel"><h3>5. Invoice</h3>{!invoice ? <><label className="module-field">Invoice notes<input value={invoiceNotes} onChange={e=>setInvoiceNotes(e.target.value)} /></label><button type="button" className="button button-secondary" disabled={loading || workOrder?.status!=='COMPLETED'} onClick={()=>void perform('Draft invoice created',async()=>{const fresh=await garageApi.createInvoice(garageId,job.id,invoiceNotes);setInvoice(fresh);setPayments([])})}>Create draft invoice</button></> : <>
          <p className="workflow-hint">Invoice {invoice.id} · {invoice.status}</p><div className="ops-financial-grid"><div><small>Total</small><b>{inr(invoice.total)}</b></div><div><small>Collected</small><b>{inr(invoice.amountPaid)}</b></div><div><small>Balance</small><b>{inr(Math.max(0,invoice.total-invoice.amountPaid))}</b></div></div>
          {invoice.status==='DRAFT' && <button type="button" className="button button-secondary" disabled={loading} onClick={()=>void perform('Invoice issued',async()=>{const fresh=await garageApi.issueInvoice(garageId,invoice.id);setInvoice(fresh);setPayments(await garageApi.invoicePayments(garageId,invoice.id))})}>Issue invoice</button>}
          <div className="ops-subheading">Payment history</div>
          {payments.length===0 ? <p className="workflow-hint">No payments recorded yet.</p> : payments.map(payment=><div className="workflow-row" key={payment.id}><b>{inr(payment.amount)} · {payment.method}</b><span>{payment.reference || 'No reference'} · {new Date(payment.paidAt).toLocaleString('en-IN')}</span></div>)}
          {['ISSUED','PARTIALLY_PAID'].includes(invoice.status) && <>
            <h4>Collect payment</h4>
            <div className="workflow-grid">
              <label className="module-field">Amount (₹)<input type="number" min="0.01" step="0.01" value={paymentAmount} disabled={paymentOutcomeUnknown} onChange={e=>setPaymentAmount(e.target.value)} /></label>
              <label className="module-field">Method<select value={paymentMethod} disabled={paymentOutcomeUnknown} onChange={e=>setPaymentMethod(e.target.value as typeof paymentMethod)}>{['CASH','UPI','CARD','BANK_TRANSFER'].map(method=><option key={method}>{method}</option>)}</select></label>
              <label className="module-field">Reference<input value={paymentReference} disabled={paymentOutcomeUnknown} onChange={e=>setPaymentReference(e.target.value)} /></label>
            </div>
            <button type="button" className="button button-secondary" disabled={!paymentAmount.trim() || !Number.isSafeInteger(Math.round(Number(paymentAmount)*100)) || Number(paymentAmount)<=0 || Math.round(Number(paymentAmount)*100)>invoice.total-invoice.amountPaid || loading} onClick={()=>void perform(paymentOutcomeUnknown?'Retry payment':'Record payment',async()=>{
              const amount=Math.round(Number(paymentAmount)*100)
              if(!Number.isSafeInteger(amount)||amount<=0||amount>invoice.total-invoice.amountPaid) throw new Error('Enter a valid amount not exceeding the outstanding balance.')
              if(!window.confirm('Record '+inr(amount)+' against this invoice?')) return
              const key=paymentIdempotencyKey ?? crypto.randomUUID()
              setPaymentIdempotencyKey(key)
              try {
                await garageApi.recordInvoicePayment(garageId,invoice.id,key,{amount,method:paymentMethod,reference:paymentReference.trim()||undefined})
              } catch(reason) {
                if(!(reason instanceof ApiError)||reason.status>=500){setPaymentOutcomeUnknown(true);throw new Error('Payment outcome is unknown. Retry only with the same amount, method and reference; the same idempotency key will be reused.')}
                setPaymentIdempotencyKey(null);setPaymentOutcomeUnknown(false);throw reason
              }
              setPaymentIdempotencyKey(null);setPaymentOutcomeUnknown(false);setPaymentAmount('');setPaymentReference('')
              try {
                const [fresh, history]=await Promise.all([garageApi.invoice(garageId,invoice.id),garageApi.invoicePayments(garageId,invoice.id)])
                setInvoice(fresh);setPayments(history)
              } catch {
                setMessage('Payment recorded. Invoice totals or payment history could not be refreshed; reload this job card to reconcile the latest server state.')
              }
            })}>{paymentOutcomeUnknown?'Retry same payment':'Record payment'}</button>
            {paymentOutcomeUnknown && <div className="api-banner api-banner-error" role="alert">Payment outcome unknown. Do not change the payment details or start another payment. Retry with the same request.</div>}
          </>}
          <p className="workflow-hint">Amounts are entered in rupees and sent in paise. Payment writes use an idempotency key to prevent duplicate collection on retry.</p>
        </>}</section>
      </div>
    </>}
  </section>
}
