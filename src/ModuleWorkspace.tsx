import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { garageApi, type JobCard, type Customer, type Vehicle, type Booking, type BookingStatus, type GarageService, type GarageServiceType, type AvailabilitySlot } from './api'
import JobCardLifecycle from './operations/JobCardLifecycle'
import { ArrowRight, Plus, Search, SlidersHorizontal, X, Eye, CalendarDays, Users, CarFront, Wrench, FileText, CreditCard, Package, Truck, ShieldCheck, ChartNoAxesCombined, Settings, CircleHelp, LockKeyhole, Crown } from 'lucide-react'

type RecordItem = { id: string; title: string; subtitle: string; detail: string; status: string; amount?: string; resourceId?: string; customerId?: string }
type JobCardResource = { kind: string; id: string; status?: string }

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

export default function ModuleWorkspace({ section, search, garageId, createSignal = 0 }: { section: string; search: string; garageId?: string; createSignal?: number }) {
  const [filter, setFilter] = useState('All statuses')
  const [selected, setSelected] = useState<RecordItem | null>(null)
  const [creating, setCreating] = useState(false)
  const [liveRecords, setLiveRecords] = useState<RecordItem[] | null>(null)
  const [inventoryPage, setInventoryPage] = useState(0)
  const [inventoryHasMore, setInventoryHasMore] = useState(false)
  const [inventoryCapabilityEnabled, setInventoryCapabilityEnabled] = useState<boolean | null>(null)
  const [bookingPage, setBookingPage] = useState(0)
  const [bookingHasMore, setBookingHasMore] = useState(false)
  const [customerPage, setCustomerPage] = useState(0)
  const [customerHasMore, setCustomerHasMore] = useState(false)
  const [nextJobCardPage, setNextJobCardPage] = useState(1)
  const [jobCardsHaveMore, setJobCardsHaveMore] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [customers, setCustomers] = useState<Customer[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [customerId, setCustomerId] = useState('')
  const [vehicleId, setVehicleId] = useState('')
  const [odometerReading, setOdometerReading] = useState('')
  const [reportedIssue, setReportedIssue] = useState('')
  const [saving, setSaving] = useState(false)
  const [mutationError, setMutationError] = useState('')
  const [mutationMessage, setMutationMessage] = useState('')
  const [detailJob, setDetailJob] = useState<JobCard | null>(null)
  const [jobDiagnosis, setJobDiagnosis] = useState('')
  const [jobWorkPerformed, setJobWorkPerformed] = useState('')
  const [jobTechnicianNotes, setJobTechnicianNotes] = useState('')
  const [jobCardResources, setJobCardResources] = useState<JobCardResource[]>([])
  const [detailLoading, setDetailLoading] = useState(false)
  const [bookingServices, setBookingServices] = useState<GarageService[]>([])
  const [selectedServiceTypes, setSelectedServiceTypes] = useState<GarageServiceType[]>(['GENERAL_SERVICE'])
  const [bookingDate, setBookingDate] = useState(new Date().toLocaleDateString('en-CA'))
  const [bookingSlots, setBookingSlots] = useState<AvailabilitySlot[]>([])
  const [selectedSlot, setSelectedSlot] = useState('')
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [bookingRecord, setBookingRecord] = useState<Booking | null>(null)
  const [bookingCustomer, setBookingCustomer] = useState<Customer | null>(null)
  const [bookingVehicle, setBookingVehicle] = useState<Vehicle | null>(null)
  const [bookingContextLoading, setBookingContextLoading] = useState(false)
  const [bookingLookupId, setBookingLookupId] = useState('')
  const [bookingRescheduleTime, setBookingRescheduleTime] = useState('')
  const [bookingCreatedJobCardId, setBookingCreatedJobCardId] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [vehicleActive, setVehicleActive] = useState(true)
  const [vehicleCustomerFilter, setVehicleCustomerFilter] = useState('')
  const [stockMovements, setStockMovements] = useState<unknown[] | null>(null)
  const [consumeQuantity, setConsumeQuantity] = useState('1')
  const [consumeJobCardId, setConsumeJobCardId] = useState('')
  const [inventorySku, setInventorySku] = useState('')
  const [inventoryName, setInventoryName] = useState('')
  const [inventoryBrand, setInventoryBrand] = useState('')
  const [inventoryCategory, setInventoryCategory] = useState('')
  const [inventoryPrice, setInventoryPrice] = useState('')
  const [inventoryQuantity, setInventoryQuantity] = useState('0')
  const [inventoryReorder, setInventoryReorder] = useState('0')
  const [staffName, setStaffName] = useState('')
  const [staffPhone, setStaffPhone] = useState('')
  const [staffEmail, setStaffEmail] = useState('')
  const [staffRole, setStaffRole] = useState('STAFF')
  const [vehicleRegistration, setVehicleRegistration] = useState('')
  const [vehicleMake, setVehicleMake] = useState('')
  const [vehicleModel, setVehicleModel] = useState('')
  const [vehicleOdometer, setVehicleOdometer] = useState('0')
  const [vehicleType, setVehicleType] = useState<'CAR'|'BIKE'>('CAR')
  const [vehicleHistory, setVehicleHistory] = useState<unknown[] | null>(null)
  const [stockAdjustmentQuantity, setStockAdjustmentQuantity] = useState('1')
  const [stockAdjustmentType, setStockAdjustmentType] = useState<'PURCHASE'|'ADJUSTMENT_IN'|'ADJUSTMENT_OUT'|'RETURN'>('PURCHASE')
  const [stockAdjustmentNote, setStockAdjustmentNote] = useState('')
  const liveSections = ['Job Cards', 'Customers', 'Vehicles', 'Inventory', 'Staff', 'Bookings']

  useEffect(() => {
    if (!selected && !creating) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setSelected(null); setCreating(false) }
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [selected, creating])

  useEffect(() => {
    if (!createSignal || !['Bookings', 'Job Cards', 'Customers'].includes(section)) return
    setMutationError(''); setMutationMessage(''); setCreating(true)
  }, [createSignal, section])

  useEffect(() => {
    let cancelled = false
    setLiveRecords(null)
    setNextJobCardPage(1); setJobCardsHaveMore(false)
    setInventoryPage(0); setInventoryHasMore(false); setInventoryCapabilityEnabled(null); setBookingPage(0); setBookingHasMore(false)
    setSelected(null); setDetailJob(null); setBookingRecord(null); setBookingCustomer(null); setBookingVehicle(null); setCreating(false)
    setError('')
    if (!garageId || !liveSections.includes(section)) return
    setLoading(true)
    const load = async (): Promise<RecordItem[]> => {
      if (section === 'Customers') {
        const rows = await garageApi.customers(garageId, 0, 20, search)
        setCustomerPage(0); setCustomerHasMore(rows.length === 20)
        return rows.map(row => ({ id: row.id, title: row.name, subtitle: row.phone || row.email || 'No contact details', detail: row.email || 'Garage customer', status: 'ACTIVE' }))
      }
      if (section === 'Vehicles') {
        const rows = await garageApi.customers(garageId, 0, 20, search)
        setCustomers(rows)
        if (!vehicleCustomerFilter) return rows.map(customer => ({ id: customer.id, title: customer.name, subtitle: customer.phone || customer.email || 'No contact details', detail: 'Select this customer to load their vehicles', status: 'CUSTOMER' }))
        const customer = rows.find(row => row.id === vehicleCustomerFilter)
        if (!customer) return []
        const vehicles = await garageApi.vehicles(garageId, customer.id)
        return vehicles.map(vehicle => ({ id: vehicle.id, customerId: customer.id, title: vehicle.registrationNumber, subtitle: customer.name + ' · ' + vehicle.make + ' ' + vehicle.model, detail: [vehicle.variant, vehicle.fuelType, vehicle.manufacturingYear].filter(Boolean).join(' · ') || 'Vehicle profile', status: vehicle.active ? 'ACTIVE' : 'INACTIVE' }))
      }
      if (section === 'Inventory') {
        const capabilities = await garageApi.capabilities(garageId)
        const inventoryCapability = capabilities.find(capability => capability.key === 'INVENTORY')
        const enabled = inventoryCapability?.enabled === true
        setInventoryCapabilityEnabled(enabled)
        if (!enabled) return []
        const page = await garageApi.inventory(garageId, 0, 20)
        setInventoryPage(page.number ?? page.page ?? 0); setInventoryHasMore(page.hasNext ?? !page.last)
        return page.content.map(row => ({ id: row.id, title: row.name, subtitle: [row.sku, row.brand, row.category].filter(Boolean).join(' · '), detail: 'Reorder level: ' + row.reorderLevel, status: row.quantityOnHand <= row.reorderLevel ? 'LOW STOCK' : 'IN STOCK', amount: row.quantityOnHand + ' units' }))
      }
      if (section === 'Bookings') {
        const page = await garageApi.bookings(garageId, filter === 'All statuses' ? undefined : filter as BookingStatus, 0, 20)
        setBookingPage(page.number ?? page.page ?? 0); setBookingHasMore(page.hasNext ?? !page.last)
        return mapBookingRecords(page.content, garageId)
      }
      if (section === 'Staff') {
        const rows = await garageApi.staff(garageId)
        return rows.map(row => ({ id: row.id, resourceId: row.userId, title: row.name, subtitle: row.phone, detail: row.role, status: row.active ? 'ACTIVE' : 'INACTIVE' }))
      }
      const statuses: JobCard['status'][] = ['OPEN', 'IN_PROGRESS', 'READY_FOR_DELIVERY', 'CLOSED', 'CANCELLED']
      const page = await garageApi.jobCards(garageId, statuses, 0, 50)
      setNextJobCardPage(1); setJobCardsHaveMore(page.hasNext ?? !page.last)
      return page.content.map(row => ({ id: row.id, title: 'Job card ' + row.id.slice(0, 8), subtitle: 'Customer ' + row.customerId.slice(0, 8) + ' · Vehicle ' + row.vehicleId.slice(0, 8), detail: row.reportedIssue || row.diagnosis || 'No job notes', status: row.status }))
    }
    load().then(rows => { if (!cancelled) setLiveRecords(rows) })
      .catch(reason => { if (!cancelled) setError(reason instanceof Error ? reason.message : 'Unable to load records') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [section, garageId, vehicleCustomerFilter, filter, search])


  useEffect(() => {
    let cancelled = false
    if (!garageId || (section !== 'Bookings' && (!creating || !['Job Cards','Vehicles'].includes(section)))) return
    garageApi.customers(garageId).then(rows => { if (!cancelled) setCustomers(rows) })
      .catch(reason => { if (!cancelled) setMutationError(reason instanceof Error ? reason.message : 'Unable to load customers') })
    if (section === 'Bookings') garageApi.garageServices(garageId).then(rows => {
      if (cancelled) return
      const activeServices = rows.filter(row => row.active)
      setBookingServices(activeServices)
      setSelectedServiceTypes(current => current.length && activeServices.some(service => service.serviceType === current[0]) ? current : activeServices[0] ? [activeServices[0].serviceType] : [])
    }).catch(reason => { if (!cancelled) setMutationError(reason instanceof Error ? reason.message : 'Unable to load garage services') })
    return () => { cancelled = true }
  }, [creating, section, garageId])

  useEffect(() => {
    let cancelled = false
    setVehicles([])
    setVehicleId('')
    if (!garageId || !customerId) return
    garageApi.vehicles(garageId, customerId).then(rows => { if (!cancelled) setVehicles(rows.filter(row => row.active)) })
      .catch(reason => { if (!cancelled) setMutationError(reason instanceof Error ? reason.message : 'Unable to load customer vehicles') })
    return () => { cancelled = true }
  }, [garageId, customerId])

  useEffect(() => {
    let cancelled = false
    setBookingSlots([]); setSelectedSlot('')
    if (!garageId || section !== 'Bookings' || !bookingDate) { setSlotsLoading(false); return }
    if (selectedServiceTypes.length === 0 || bookingServices.length === 0) { setSlotsLoading(false); return }
    setSlotsLoading(true)
    garageApi.availability(garageId, bookingDate, selectedServiceTypes).then(rows => { if (!cancelled) setBookingSlots(rows) })
      .catch(reason => { if (!cancelled) setMutationError(reason instanceof Error ? reason.message : 'Unable to load availability') })
      .finally(() => { if (!cancelled) setSlotsLoading(false) })
    return () => { cancelled = true }
  }, [garageId, section, bookingDate, bookingServices, selectedServiceTypes])

  async function mapBookingRecords(bookings: Booking[], selectedGarageId: string): Promise<RecordItem[]> {
    const customerIds = [...new Set(bookings.map(booking => booking.customerId))]
    const contexts = await Promise.all(customerIds.map(async customerId => {
      try {
        const [customer, customerVehicles] = await Promise.all([
          garageApi.customer(selectedGarageId, customerId),
          garageApi.vehicles(selectedGarageId, customerId),
        ])
        return { customerId, customer, vehicles: customerVehicles }
      } catch {
        return { customerId, customer: null, vehicles: [] as Vehicle[] }
      }
    }))
    const customersById = new Map(contexts.map(context => [context.customerId, context.customer]))
    const vehiclesById = new Map(contexts.flatMap(context => context.vehicles.map(vehicle => [vehicle.id, vehicle] as const)))
    return bookings.map(booking => {
      const customer = customersById.get(booking.customerId)
      const vehicle = vehiclesById.get(booking.vehicleId)
      return {
        id: booking.id,
        title: customer?.name || 'Booking ' + booking.id.slice(0, 8),
        subtitle: [vehicle?.registrationNumber, ...booking.serviceTypes, new Date(booking.startTime).toLocaleString('en-IN')].filter(Boolean).join(' · '),
        detail: vehicle ? [vehicle.make, vehicle.model].filter(Boolean).join(' ') : 'Customer or vehicle details unavailable',
        status: booking.status,
      }
    })
  }

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!garageId || !customerId || !vehicleId || !selectedSlot || selectedServiceTypes.length === 0) return
    setSaving(true); setMutationError(''); setMutationMessage('')
    try {
      const created = await garageApi.createBooking(garageId, { customerId, vehicleId, serviceTypes: selectedServiceTypes, startTime: bookingDate + 'T' + selectedSlot, customerNote: reportedIssue.trim() || undefined })
      setBookingRecord(created); setBookingLookupId(created.id)
      setBookingCustomer(customers.find(customer => customer.id === created.customerId) ?? null)
      setBookingVehicle(vehicles.find(vehicle => vehicle.id === created.vehicleId) ?? null)
      setBookingCreatedJobCardId(''); setMutationMessage('Booking created successfully.')
      setCreating(false); setCustomerId(''); setVehicleId(''); setReportedIssue(''); setSelectedSlot('')
    } catch (reason) { setMutationError(reason instanceof Error ? reason.message : 'Unable to create booking') }
    finally { setSaving(false) }
  }

  async function loadBookingContext(booking: Booking) {
    if (!garageId) return
    setBookingContextLoading(true)
    setBookingCustomer(null); setBookingVehicle(null)
    try {
      const [customer, vehicles] = await Promise.all([
        garageApi.customer(garageId, booking.customerId),
        garageApi.vehicles(garageId, booking.customerId),
      ])
      setBookingCustomer(customer)
      setBookingVehicle(vehicles.find(vehicle => vehicle.id === booking.vehicleId) ?? null)
    } catch {
      // Booking remains usable even if optional customer/vehicle enrichment is unavailable.
    } finally { setBookingContextLoading(false) }
  }

  async function lookupBooking(reference = bookingLookupId) {
    if (!garageId || !reference.trim()) return
    setSaving(true); setMutationError(''); setMutationMessage(''); setBookingRecord(null); setBookingCustomer(null); setBookingVehicle(null); setBookingCreatedJobCardId('')
    try {
      const booking = await garageApi.booking(garageId, reference.trim())
      setBookingRecord(booking); setBookingCreatedJobCardId('')
      await loadBookingContext(booking)
    } catch (reason) { setMutationError(reason instanceof Error ? reason.message : 'Unable to load booking') }
    finally { setSaving(false) }
  }

  async function createJobCardForBooking() {
    if (!garageId || !bookingRecord) return
    setSaving(true); setMutationError(''); setMutationMessage('')
    try {
      const created = await garageApi.createJobCardFromBooking(garageId, bookingRecord.id, { reportedIssue: bookingRecord.customerNote })
      setBookingCreatedJobCardId(created.id)
      setMutationMessage('Job card created from booking: ' + created.id)
    } catch (reason) { setMutationError(reason instanceof Error ? reason.message : 'Unable to create job card from booking') }
    finally { setSaving(false) }
  }

  async function changeBookingStatus(status: BookingStatus) {
    if (!garageId || !bookingRecord) return
    if (status === 'CANCELLED' && !window.confirm('Cancel this booking? This action will update the live booking.')) return
    if (status === 'NO_SHOW' && !window.confirm('Mark this appointment as a no-show?')) return
    setSaving(true); setMutationError(''); setMutationMessage('')
    try { const updated = await garageApi.updateBookingStatus(garageId, bookingRecord.id, status); setBookingRecord(updated); setMutationMessage('Booking status updated.') }
    catch (reason) { setMutationError(reason instanceof Error ? reason.message : 'Unable to update booking') }
    finally { setSaving(false) }
  }

  async function submitCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!garageId) return
    setSaving(true); setMutationError(''); setMutationMessage('')
    try {
      const created = await garageApi.createCustomer(garageId, { name: customerName.trim(), phone: customerPhone.trim(), email: customerEmail.trim() || undefined })
      const row: RecordItem = { id: created.id, title: created.name, subtitle: created.phone || created.email || 'No contact details', detail: created.email || 'Garage customer', status: 'ACTIVE' }
      setLiveRecords(current => [row, ...(current ?? []).filter(item => item.id !== row.id)])
      setMutationMessage('Customer created and linked to this garage.')
      setCreating(false); setCustomerName(''); setCustomerPhone(''); setCustomerEmail('')
    } catch (reason) { setMutationError(reason instanceof Error ? reason.message : 'Unable to create customer') }
    finally { setSaving(false) }
  }

  async function submitInventory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!garageId) return
    setSaving(true); setMutationError(''); setMutationMessage('')
    try {
      const created = await garageApi.createInventoryItem(garageId, { sku: inventorySku.trim(), name: inventoryName.trim(), brand: inventoryBrand.trim() || undefined, category: inventoryCategory.trim() || undefined, unitPrice: Math.round(Number(inventoryPrice) * 100), quantity: Number(inventoryQuantity), reorderLevel: Number(inventoryReorder) })
      const row: RecordItem = { id: created.id, title: created.name, subtitle: [created.sku, created.brand, created.category].filter(Boolean).join(' · '), detail: 'Reorder level: ' + created.reorderLevel, status: created.quantityOnHand <= created.reorderLevel ? 'LOW STOCK' : 'IN STOCK', amount: created.quantityOnHand + ' units' }
      setLiveRecords(current => [row, ...(current ?? []).filter(item => item.id !== row.id)])
      setMutationMessage('Inventory item created.')
      setCreating(false); setInventorySku(''); setInventoryName(''); setInventoryBrand(''); setInventoryCategory(''); setInventoryPrice(''); setInventoryQuantity('0'); setInventoryReorder('0')
    } catch (reason) { setMutationError(reason instanceof Error ? reason.message : 'Unable to create inventory item') }
    finally { setSaving(false) }
  }

  async function submitVehicle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!garageId || !customerId) return
    setSaving(true); setMutationError(''); setMutationMessage('')
    try {
      const created = await garageApi.createVehicle(garageId, customerId, { registrationNumber: vehicleRegistration.trim().toUpperCase(), make: vehicleMake.trim(), model: vehicleModel.trim(), odometerReading: Number(vehicleOdometer), vehicleType })
      const customer = customers.find(row => row.id === customerId)
      const record: RecordItem = { id: created.id, customerId, title: created.registrationNumber, subtitle: (customer?.name ?? 'Customer') + ' · ' + created.make + ' ' + created.model, detail: 'Odometer: ' + created.odometerReading + ' km', status: created.active ? 'ACTIVE' : 'INACTIVE' }
      setLiveRecords(current => [record, ...(current ?? []).filter(item => item.id !== record.id)])
      setMutationMessage('Vehicle registered and linked to the customer.')
      setCreating(false); setCustomerId(''); setVehicleRegistration(''); setVehicleMake(''); setVehicleModel(''); setVehicleOdometer('0'); setVehicleType('CAR')
    } catch (reason) { setMutationError(reason instanceof Error ? reason.message : 'Unable to register vehicle') }
    finally { setSaving(false) }
  }

  async function submitStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!garageId) return
    setSaving(true); setMutationError(''); setMutationMessage('')
    try {
      const created = await garageApi.createStaff(garageId, { name: staffName.trim(), phone: staffPhone.trim(), email: staffEmail.trim() || undefined, role: staffRole })
      const row: RecordItem = { id: created.id, resourceId: created.userId, title: created.name, subtitle: created.phone, detail: created.role, status: created.active ? 'ACTIVE' : 'INACTIVE' }
      setLiveRecords(current => [row, ...(current ?? []).filter(item => item.id !== row.id)])
      setMutationMessage('Staff member added.')
      setCreating(false); setStaffName(''); setStaffPhone(''); setStaffEmail(''); setStaffRole('STAFF')
    } catch (reason) { setMutationError(reason instanceof Error ? reason.message : 'Unable to add staff member') }
    finally { setSaving(false) }
  }

  async function submitJobCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!garageId || !customerId || !vehicleId) return
    setSaving(true); setMutationError(''); setMutationMessage('')
    try {
      const created = await garageApi.createJobCard(garageId, {
        customerId, vehicleId,
        ...(odometerReading.trim() ? { odometerReading: Number(odometerReading) } : {}),
        ...(reportedIssue.trim() ? { reportedIssue: reportedIssue.trim() } : {}),
      })
      const row: RecordItem = { id: created.id, title: 'Job card ' + created.id.slice(0, 8), subtitle: 'Customer ' + created.customerId.slice(0, 8) + ' · Vehicle ' + created.vehicleId.slice(0, 8), detail: created.reportedIssue || 'No job notes', status: created.status }
      setLiveRecords(current => [row, ...(current ?? []).filter(item => item.id !== row.id)])
      setMutationMessage('Job card created successfully.')
      setCreating(false); setCustomerId(''); setVehicleId(''); setOdometerReading(''); setReportedIssue('')
    } catch (reason) {
      setMutationError(reason instanceof Error ? reason.message : 'Unable to create job card')
    } finally { setSaving(false) }
  }

  async function loadMoreJobCards() {
    if (!garageId || !jobCardsHaveMore || loading) return
    setLoading(true); setError('')
    const statuses: JobCard['status'][] = ['OPEN', 'IN_PROGRESS', 'READY_FOR_DELIVERY', 'CLOSED', 'CANCELLED']
    try {
      const page = await garageApi.jobCards(garageId, statuses, nextJobCardPage, 50)
      const rows = page.content.map(row => ({ id: row.id, title: 'Job card ' + row.id.slice(0, 8), subtitle: 'Customer ' + row.customerId.slice(0, 8) + ' · Vehicle ' + row.vehicleId.slice(0, 8), detail: row.reportedIssue || row.diagnosis || 'No job notes', status: row.status }))
      setLiveRecords(current => [...(current ?? []), ...rows.filter(row => !(current ?? []).some(existing => existing.id === row.id))])
      setNextJobCardPage((page.number ?? page.page ?? 0) + 1); setJobCardsHaveMore(page.hasNext ?? !page.last)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to load more job cards') }
    finally { setLoading(false) }
  }

  async function loadMoreModuleRecords() {
    if (!garageId || loading) return
    setLoading(true); setError('')
    try {
      if (section === 'Inventory' && inventoryHasMore) {
        const page = await garageApi.inventory(garageId, inventoryPage + 1, 20)
        const rows = page.content.map(row => ({ id: row.id, title: row.name, subtitle: [row.sku, row.brand, row.category].filter(Boolean).join(' · '), detail: 'Reorder level: ' + row.reorderLevel, status: row.quantityOnHand <= row.reorderLevel ? 'LOW STOCK' : 'IN STOCK', amount: row.quantityOnHand + ' units' }))
        setLiveRecords(current => [...(current ?? []), ...rows.filter(row => !(current ?? []).some(existing => existing.id === row.id))])
        setInventoryPage(page.number ?? page.page ?? 0); setInventoryHasMore(page.hasNext ?? !page.last)
      } else if (section === 'Customers' && customerHasMore) {
        const rows = await garageApi.customers(garageId, customerPage + 1, 20, search)
        const mapped = rows.map(row => ({ id: row.id, title: row.name, subtitle: row.phone || row.email || 'No contact details', detail: row.email || 'Garage customer', status: 'ACTIVE' }))
        setLiveRecords(current => [...(current ?? []), ...mapped.filter(row => !(current ?? []).some(existing => existing.id === row.id))])
        setCustomerPage(page => page + 1); setCustomerHasMore(rows.length === 20)
      } else if (section === 'Bookings' && bookingHasMore) {
        const page = await garageApi.bookings(garageId, filter === 'All statuses' ? undefined : filter as BookingStatus, bookingPage + 1, 20)
        const rows = await mapBookingRecords(page.content, garageId)
        setLiveRecords(current => [...(current ?? []), ...rows.filter(row => !(current ?? []).some(existing => existing.id === row.id))])
        setBookingPage(page.number ?? page.page ?? 0); setBookingHasMore(page.hasNext ?? !page.last)
      }
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to load more records') }
    finally { setLoading(false) }
  }

  async function openJobCard(record: RecordItem) {
    if (section === 'Bookings') { setBookingLookupId(record.id); await lookupBooking(record.id); return }
    if (section === 'Vehicles' && !record.customerId) { setVehicleCustomerFilter(record.id); return }
    setSelected(record); setDetailJob(null); setVehicleHistory(null); setDetailLoading(true); setMutationError('')
    if (!garageId) { setDetailLoading(false); return }
    try {
      if (section === 'Job Cards') {
        setJobCardResources([])
        const job = await garageApi.jobCard(garageId, record.id)
        setDetailJob(job); setJobDiagnosis(job.diagnosis ?? ''); setJobWorkPerformed(job.workPerformed ?? ''); setJobTechnicianNotes(job.technicianNotes ?? '')
      }
      else if (section === 'Customers') {
        const customer = await garageApi.customer(garageId, record.id)
        setCustomerName(customer.name); setCustomerPhone(customer.phone ?? ''); setCustomerEmail(customer.email ?? '')
      }
      else if (section === 'Vehicles' && record.customerId) {
        const [vehicle, history] = await Promise.all([garageApi.vehicle(garageId, record.customerId, record.id), garageApi.vehicleHistory(garageId, record.customerId, record.id)])
        setVehicleRegistration(vehicle.registrationNumber); setVehicleMake(vehicle.make); setVehicleModel(vehicle.model); setVehicleOdometer(String(vehicle.odometerReading)); setVehicleActive(vehicle.active); setVehicleHistory(history)
      }
      else if (section === 'Inventory') setStockMovements(null)
    } catch (reason) { setMutationError(reason instanceof Error ? reason.message : 'Unable to load record details') }
    finally { setDetailLoading(false) }
  }

  async function adjustSelectedStock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!garageId || !selected) return
    setSaving(true); setMutationError(''); setMutationMessage('')
    try {
      const updated = await garageApi.adjustInventory(garageId, selected.id, { quantity: Number(stockAdjustmentQuantity), type: stockAdjustmentType, note: stockAdjustmentNote.trim() || undefined })
      setLiveRecords(current => (current ?? []).map(row => row.id === updated.id ? { ...row, detail: 'Reorder level: ' + updated.reorderLevel, status: updated.quantityOnHand <= updated.reorderLevel ? 'LOW STOCK' : 'IN STOCK', amount: updated.quantityOnHand + ' units' } : row))
      setSelected(current => current ? { ...current, detail: 'Reorder level: ' + updated.reorderLevel, status: updated.quantityOnHand <= updated.reorderLevel ? 'LOW STOCK' : 'IN STOCK', amount: updated.quantityOnHand + ' units' } : current)
      setMutationMessage('Stock movement recorded by the backend.')
    } catch (reason) { setMutationError(reason instanceof Error ? reason.message : 'Unable to adjust stock') }
    finally { setSaving(false) }
  }

  async function saveSelectedCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!garageId || !selected) return
    setSaving(true); setMutationError(''); setMutationMessage('')
    try {
      const updated = await garageApi.updateCustomer(garageId, selected.id, { name: customerName.trim(), phone: customerPhone.trim(), email: customerEmail.trim() || undefined })
      setLiveRecords(current => (current ?? []).map(row => row.id === selected.id ? { ...row, title: updated.name, subtitle: updated.phone || updated.email || 'No contact details', detail: updated.email || 'Garage customer' } : row))
      setSelected(current => current ? { ...current, title: updated.name, subtitle: updated.phone || updated.email || 'No contact details' } : current)
      setMutationMessage('Customer profile updated.')
    } catch (reason) { setMutationError(reason instanceof Error ? reason.message : 'Unable to update customer') }
    finally { setSaving(false) }
  }

  async function saveSelectedVehicle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!garageId || !selected?.customerId) return
    setSaving(true); setMutationError(''); setMutationMessage('')
    try {
      const updated = await garageApi.updateVehicle(garageId, selected.customerId, selected.id, { registrationNumber: vehicleRegistration.trim().toUpperCase(), make: vehicleMake.trim(), model: vehicleModel.trim(), odometerReading: Number(vehicleOdometer) })
      setLiveRecords(current => (current ?? []).map(row => row.id === selected.id ? { ...row, title: updated.registrationNumber, subtitle: row.subtitle.replace(/·.*$/, '· ' + updated.make + ' ' + updated.model), detail: 'Odometer: ' + updated.odometerReading + ' km' } : row))
      setSelected(current => current ? { ...current, title: updated.registrationNumber, detail: 'Odometer: ' + updated.odometerReading + ' km' } : current)
      setMutationMessage('Vehicle profile updated.')
    } catch (reason) { setMutationError(reason instanceof Error ? reason.message : 'Unable to update vehicle') }
    finally { setSaving(false) }
  }

  async function toggleSelectedVehicle() {
    if (!garageId || !selected?.customerId) return
    setSaving(true); setMutationError(''); setMutationMessage('')
    try {
      const updated = await garageApi.setVehicleActive(garageId, selected.customerId, selected.id, !vehicleActive)
      setVehicleActive(updated.active)
      setLiveRecords(current => (current ?? []).map(row => row.id === selected.id ? { ...row, status: updated.active ? 'ACTIVE' : 'INACTIVE' } : row))
      setSelected(current => current ? { ...current, status: updated.active ? 'ACTIVE' : 'INACTIVE' } : current)
      setMutationMessage(updated.active ? 'Vehicle activated.' : 'Vehicle deactivated.')
    } catch (reason) { setMutationError(reason instanceof Error ? reason.message : 'Unable to change vehicle status') }
    finally { setSaving(false) }
  }

  async function consumeSelectedStock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!garageId || !selected || !consumeJobCardId) return
    setSaving(true); setMutationError(''); setMutationMessage('')
    try {
      const updated = await garageApi.consumeInventory(garageId, selected.id, { quantity: Number(consumeQuantity), jobCardId: consumeJobCardId })
      setLiveRecords(current => (current ?? []).map(row => row.id === updated.id ? { ...row, detail: 'Reorder level: ' + updated.reorderLevel, status: updated.quantityOnHand <= updated.reorderLevel ? 'LOW STOCK' : 'IN STOCK', amount: updated.quantityOnHand + ' units' } : row))
      setSelected(current => current ? { ...current, amount: updated.quantityOnHand + ' units' } : current)
      setMutationMessage('Stock consumption recorded against the job card.')
    } catch (reason) { setMutationError(reason instanceof Error ? reason.message : 'Unable to consume stock') }
    finally { setSaving(false) }
  }

  async function loadSelectedMovements() {
    if (!garageId || !selected) return
    setSaving(true); setMutationError('')
    try { setStockMovements(await garageApi.inventoryMovements(garageId, selected.id)) }
    catch (reason) { setMutationError(reason instanceof Error ? reason.message : 'Unable to load stock movements') }
    finally { setSaving(false) }
  }

  async function deactivateSelectedStaff() {
    if (!garageId || !selected?.resourceId) return
    setSaving(true); setMutationError(''); setMutationMessage('')
    try {
      if (!window.confirm('Deactivate this staff membership? They will lose access to this garage.')) return
      await garageApi.deactivateStaff(garageId, selected.resourceId)
      setLiveRecords(current => (current ?? []).map(row => row.id === selected.id ? { ...row, status: 'INACTIVE' } : row))
      setSelected(current => current ? { ...current, status: 'INACTIVE' } : current)
      setMutationMessage('Staff membership deactivated.')
    } catch (reason) { setMutationError(reason instanceof Error ? reason.message : 'Unable to deactivate staff member') }
    finally { setSaving(false) }
  }

  async function removeSelectedCustomer() {
    if (!garageId || !selected) return
    setSaving(true); setMutationError(''); setMutationMessage('')
    try {
      if (!window.confirm('Remove this customer from the garage? Their global customer profile will remain.')) return
      await garageApi.removeCustomer(garageId, selected.id)
      setLiveRecords(current => (current ?? []).filter(row => row.id !== selected.id))
      setSelected(null); setMutationMessage('Customer association removed from this garage.')
    } catch (reason) { setMutationError(reason instanceof Error ? reason.message : 'Unable to remove customer') }
    finally { setSaving(false) }
  }

  async function createJobCardResource(kind: 'Inspection'|'Estimate'|'Work order'|'Invoice') {
    if (!garageId || !detailJob) return
    setSaving(true); setMutationError(''); setMutationMessage('')
    try {
      let result: unknown
      if (kind === 'Inspection') result = await garageApi.createInspection(garageId, detailJob.id)
      else if (kind === 'Estimate') result = await garageApi.createEstimate(garageId, detailJob.id)
      else if (kind === 'Work order') result = await garageApi.createWorkOrder(garageId, detailJob.id)
      else result = await garageApi.createInvoice(garageId, detailJob.id)
      const resource = result as { id?: string; status?: string }
      if (!resource?.id) throw new Error('The backend response did not include a resource reference.')
      setJobCardResources(current => [...current.filter(item => item.kind !== kind), { kind, id: resource.id!, status: resource.status }])
      setMutationMessage(kind + ' created successfully.')
    } catch (reason) { setMutationError(reason instanceof Error ? reason.message : 'Unable to create ' + kind.toLowerCase()) }
    finally { setSaving(false) }
  }

  async function saveJobCardDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!garageId || !detailJob) return
    setSaving(true); setMutationError(''); setMutationMessage('')
    try {
      const updated = await garageApi.updateJobCard(garageId, detailJob.id, {
        odometerReading: detailJob.odometerReading,
        reportedIssue: detailJob.reportedIssue,
        diagnosis: jobDiagnosis,
        workPerformed: jobWorkPerformed,
        technicianNotes: jobTechnicianNotes,
      })
      setDetailJob(updated)
      setLiveRecords(current => (current ?? []).map(row => row.id === updated.id ? { ...row, detail: updated.reportedIssue || updated.diagnosis || 'No job notes' } : row))
      setMutationMessage('Job card details saved.')
    } catch (reason) { setMutationError(reason instanceof Error ? reason.message : 'Unable to update job card') }
    finally { setSaving(false) }
  }

  async function changeJobCardStatus(status: JobCard['status']) {
    if (!garageId || !selected) return
    setSaving(true); setMutationError(''); setMutationMessage('')
    try {
      const updated = await garageApi.updateJobCardStatus(garageId, selected.id, status)
      setDetailJob(updated)
      setLiveRecords(current => (current ?? []).map(item => item.id === updated.id ? { ...item, status: updated.status } : item))
      setSelected(current => current ? { ...current, status: updated.status } : current)
      setMutationMessage('Job card status updated.')
    } catch (reason) { setMutationError(reason instanceof Error ? reason.message : 'Unable to update job card status') }
    finally { setSaving(false) }
  }

  const records = liveSections.includes(section) ? (liveRecords ?? []) : []
  const statuses = Array.from(new Set(records.map(record => record.status)))
  const visible = useMemo(() => records.filter(record =>
    (filter === 'All statuses' || record.status === filter) &&
    [record.id, record.title, record.subtitle, record.detail].join(' ').toLowerCase().includes(search.toLowerCase())
  ), [records, filter, search])
  const Icon = icons[section] ?? Settings

  return <section className="module-workspace">
    <div className="module-intro"><div className="module-icon"><Icon size={21}/></div><div><h2>{section}</h2><p>{descriptions[section] ?? 'Review performance and operational trends for your garage.'}</p></div></div>
    {section === 'Bookings' ? <div className="panel module-list-panel">
      <div className="module-list-header"><div><h2>Booking desk</h2><p>{loading ? 'Loading appointments…' : (liveRecords?.length ?? 0) + ' appointments on this page'} · Search and filter your garage booking queue.</p></div><div className="module-controls"><label className="module-filter"><SlidersHorizontal size={15}/><select value={filter} onChange={event=>setFilter(event.target.value)}><option>All statuses</option>{['REQUESTED','CONFIRMED','RESCHEDULED','COMPLETED','CANCELLED','NO_SHOW'].map(status=><option key={status}>{status}</option>)}</select></label><button className="button button-primary" onClick={() => { setMutationError(''); setMutationMessage(''); setCreating(true) }}><Plus size={16}/> Create booking</button></div></div>
      <div className="module-table-scroll"><table className="module-table"><thead><tr><th>BOOKING</th><th>APPOINTMENT</th><th>SERVICES</th><th>STATUS</th><th/></tr></thead><tbody>{visible.map(record=><tr key={record.id} onClick={()=>void openJobCard(record)}><td><b className="module-record-id">{record.id.slice(0,8)}</b><small>{record.title}</small></td><td>{record.subtitle}</td><td>{record.detail}</td><td><span className={'module-status '+record.status.toLowerCase().replaceAll('_','-')}>{record.status.replaceAll('_',' ')}</span></td><td><button className="module-view" aria-label={'View booking '+record.id} onClick={event=>{event.stopPropagation();void openJobCard(record)}}><Eye size={16}/></button></td></tr>)}</tbody></table>{!loading && visible.length===0 && <div className="module-empty">{error ? 'Bookings could not be loaded.' : 'No bookings match this filter.'}</div>}</div>
      {bookingHasMore && <div style={{padding:16,textAlign:'center'}}><button className="button button-secondary" onClick={()=>void loadMoreModuleRecords()} disabled={loading}>{loading?'Loading…':'Load more bookings'}</button></div>}
      <div style={{padding:20}}>
        <form onSubmit={event => { event.preventDefault(); void lookupBooking() }} style={{display:'flex',gap:10,alignItems:'end',flexWrap:'wrap'}}>
          <label className="module-field" style={{flex:1,minWidth:260}}>Find booking by reference<input value={bookingLookupId} onChange={event => setBookingLookupId(event.target.value)} placeholder="Paste booking ID"/></label>
          <button className="button button-secondary" type="submit" disabled={saving || !bookingLookupId.trim()}>Find booking</button>
        </form>
        {bookingRecord && <div className="module-detail-block booking-detail-card"><div className="booking-detail-heading"><div><small>BOOKING REFERENCE</small><b>{bookingRecord.id}</b></div><span className={'module-status ' + bookingRecord.status.toLowerCase().replaceAll('_','-')}>{bookingRecord.status.replaceAll('_',' ')}</span></div><div className="booking-context-grid"><div><small>CUSTOMER</small><b>{bookingContextLoading ? 'Loading…' : bookingCustomer?.name ?? bookingRecord.customerId}</b><span>{bookingCustomer?.phone ?? 'Contact details unavailable'}</span></div><div><small>VEHICLE</small><b>{bookingVehicle ? bookingVehicle.registrationNumber : bookingRecord.vehicleId}</b><span>{bookingVehicle ? [bookingVehicle.make, bookingVehicle.model].filter(Boolean).join(' ') : 'Vehicle details unavailable'}</span></div><div><small>APPOINTMENT</small><b>{new Date(bookingRecord.startTime).toLocaleDateString('en-IN',{weekday:'short',day:'2-digit',month:'short',year:'numeric'})}</b><span>{new Date(bookingRecord.startTime).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})} – {new Date(bookingRecord.endTime).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}</span></div><div><small>SERVICES</small><b>{bookingRecord.serviceTypes.map(type=>bookingServices.find(service=>service.serviceType===type)?.displayName ?? type.replaceAll('_',' ')).join(', ')}</b><span>{bookingRecord.bookingSource === 'CUSTOMER' ? 'Customer booking' : 'Created by garage staff'}</span></div></div>{bookingRecord.customerNote && <p className="booking-customer-note">{bookingRecord.customerNote}</p>}<div className="module-status-actions">
          {bookingRecord.status === 'REQUESTED' && <><button className="button button-primary" disabled={saving} onClick={() => void changeBookingStatus('CONFIRMED')}>Confirm booking</button><button className="button button-secondary" disabled={saving} onClick={() => void changeBookingStatus('CANCELLED')}>Cancel</button></>}
          {bookingRecord.status === 'CONFIRMED' && <button className="button button-primary" disabled={saving || !!bookingCreatedJobCardId} onClick={() => void createJobCardForBooking()}>Create job card from booking</button>}
          {['CONFIRMED','RESCHEDULED'].includes(bookingRecord.status) && <><button className="button button-primary" disabled={saving} onClick={() => void changeBookingStatus('COMPLETED')}>Mark completed</button><button className="button button-secondary" disabled={saving} onClick={() => void changeBookingStatus('NO_SHOW')}>Mark no-show</button><button className="button button-secondary" disabled={saving} onClick={() => void changeBookingStatus('CANCELLED')}>Cancel</button></>}
        </div>
          {['REQUESTED','CONFIRMED','RESCHEDULED'].includes(bookingRecord.status) && <form onSubmit={event=>{event.preventDefault();if(garageId && bookingRescheduleTime){setSaving(true);garageApi.rescheduleBooking(garageId,bookingRecord.id,bookingRescheduleTime).then(updated=>{setBookingRecord(updated);setBookingRescheduleTime('');setMutationMessage('Booking rescheduled.')}).catch(e=>setMutationError(e instanceof Error?e.message:'Unable to reschedule booking')).finally(()=>setSaving(false))}}}>
            <label className="module-field">New appointment time<input type="datetime-local" value={bookingRescheduleTime} onChange={e=>setBookingRescheduleTime(e.target.value)} required/></label>
            <button className="button button-secondary" type="submit" disabled={saving || !bookingRescheduleTime}>Reschedule booking</button>
          </form>}{bookingCreatedJobCardId && <div className="module-demo-note">Job card created: {bookingCreatedJobCardId}</div>}</div>}
        {mutationError && <div className="api-banner api-banner-error">{mutationError}</div>}
        {mutationMessage && <div className="module-demo-note">{mutationMessage}</div>}
      </div>
    </div> : section === 'Inventory' && inventoryCapabilityEnabled === false ? (
      <section className="premium-feature-panel">
        <div className="premium-feature-icon"><LockKeyhole size={25}/></div>
        <span className="premium-feature-eyebrow"><Crown size={14}/> PREMIUM FEATURE</span>
        <h2>Unlock Inventory Management</h2>
        <p>Inventory management is not enabled for your garage's current plan. Upgrade to GaragePilot Premium to manage stock, track parts usage, record stock movements and receive low-stock alerts.</p>
        <div className="premium-feature-list">
          <span><Package size={15}/> Parts and stock management</span>
          <span><ChartNoAxesCombined size={15}/> Stock movement and consumption history</span>
          <span><ShieldCheck size={15}/> Reorder-level monitoring</span>
        </div>
        <div className="premium-feature-footnote">Contact GaragePilot support or your account administrator to upgrade your plan.</div>
      </section>
    ) : section === 'Settings' || section === 'Help & Support' || section === 'Reports' ? (
      <div className="module-shortcuts">{(section === 'Settings'
        ? [['Garage profile','Business details, contact information and address'],['Services & pricing','Configure services offered by this garage'],['Working hours & capacity','Set operating hours, closures and slot capacity'],['Team & permissions','Manage team access and role permissions']]
        : section === 'Help & Support'
        ? [['Getting started','Learn the daily workflow for your garage'],['Bookings & job cards','Understand the service lifecycle'],['Billing & payments','Help with invoices, collections and reconciliation'],['Contact support','Get help with a product issue']]
        : [['Booking performance','Volume, confirmation and cancellation trends'],['Revenue summary','Collections and outstanding payments'],['Workshop productivity','Job card turnaround and workload'],['Inventory movement','Stock usage and reorder signals']]
      ).map(([heading, body]) => <button className="shortcut-card" key={heading} onClick={() => setSelected({id:'PREVIEW',title:heading,subtitle:section,detail:body,status:'PREVIEW'})}><span>{heading}</span><small>{body}</small><ArrowRight size={17}/></button>)}</div>
    ) : (
      <div className="panel module-list-panel">
        <div className="module-list-header"><div><h2>All {section.toLowerCase()}</h2><p>{liveSections.includes(section) ? (loading ? 'Loading from backend…' : error ? 'Backend request failed' : records.length + ' live records')  : 'Backend API not connected'}</p></div>
          <div className="module-controls">{section === 'Vehicles' && <label className="module-filter"><Users size={15}/><select value={vehicleCustomerFilter} onChange={event=>setVehicleCustomerFilter(event.target.value)}><option value="">Choose customer</option>{customers.map(customer=><option key={customer.id} value={customer.id}>{customer.name}</option>)}</select></label>}<label className="module-filter"><SlidersHorizontal size={15}/><select value={filter} onChange={event => setFilter(event.target.value)}><option>All statuses</option>{statuses.map(status => <option key={status}>{status}</option>)}</select></label><button className="button button-primary" onClick={() => { setMutationError(''); setMutationMessage(''); setCreating(true) }} disabled={section !== 'Job Cards' && !['Customers','Vehicles','Inventory','Staff'].includes(section)}><Plus size={16}/> Create new</button></div>
        </div>
        {error && <div className="api-banner api-banner-error">{error}</div>}
        <div className="module-table-scroll"><table className="module-table"><thead><tr><th>REFERENCE</th><th>RECORD</th><th>DETAILS</th><th>STATUS</th><th>AMOUNT</th><th/></tr></thead>
          <tbody>{visible.map(record => <tr key={record.id} onClick={() => void openJobCard(record)}><td><b className="module-record-id">{record.id}</b></td><td><b className="module-record-title">{record.title}</b><small>{record.subtitle}</small></td><td>{record.detail}</td><td><span className={'module-status ' + record.status.toLowerCase().replaceAll('_','-').replaceAll(' ','-')}>{record.status.replaceAll('_',' ')}</span></td><td>{record.amount ?? '—'}</td><td><button className="module-view" aria-label={'View ' + record.id} onClick={event => {event.stopPropagation();void openJobCard(record)}}><Eye size={16}/></button></td></tr>)}</tbody>
        </table>{!loading && visible.length === 0 && <div className="module-empty"><Search size={20}/>{error ? 'Records could not be loaded.' : 'No records available.'}</div>}</div>
        {section === 'Job Cards' && jobCardsHaveMore && <div style={{padding:16,textAlign:'center'}}><button className="button button-secondary" onClick={() => void loadMoreJobCards()} disabled={loading}>{loading ? 'Loading…' : 'Load more job cards'}</button></div>}
        {section === 'Inventory' && inventoryHasMore && <div style={{padding:16,textAlign:'center'}}><button className="button button-secondary" onClick={() => void loadMoreModuleRecords()} disabled={loading}>{loading ? 'Loading…' : 'Load more inventory'}</button></div>}
        {section === 'Customers' && customerHasMore && <div style={{padding:16,textAlign:'center'}}><button className="button button-secondary" onClick={() => void loadMoreModuleRecords()} disabled={loading}>{loading ? 'Loading…' : 'Load more customers'}</button></div>}
        <div className="module-list-footer"><span>Showing {visible.length} of {records.length} {liveSections.includes(section) ? 'live records on loaded pages' : 'records'}</span><span>{liveSections.includes(section) ? 'Backend API' : 'No backend endpoint connected'}</span></div>
      </div>
    )}
    {(selected || creating) && <div className="module-overlay" onClick={() => {setSelected(null);setCreating(false)}}><aside className="module-drawer" role="dialog" aria-modal="true" aria-labelledby="module-drawer-title" onClick={event => event.stopPropagation()}>
      <div className="module-drawer-head"><div><small>{creating ? 'NEW RECORD' : 'RECORD DETAILS'}</small><h2 id="module-drawer-title">{creating ? 'New ' + section.replace(/s$/,'').toLowerCase() : selected?.id}</h2></div><button className="module-close" onClick={() => {setSelected(null);setCreating(false)}} aria-label="Close"><X size={19}/></button></div>
      {creating && section === 'Vehicles' ? <form onSubmit={submitVehicle}>
        <p className="module-drawer-copy">Register a vehicle under an existing garage customer.</p>
        <label className="module-field">Customer<select required value={customerId} onChange={event => setCustomerId(event.target.value)}><option value="">Select customer</option>{customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name} · {customer.phone || customer.email || 'No contact'}</option>)}</select></label>
        <label className="module-field">Registration number<input required maxLength={30} value={vehicleRegistration} onChange={event => setVehicleRegistration(event.target.value.toUpperCase())} placeholder="e.g. HP12AB1234"/></label>
        <label className="module-field">Make<input required maxLength={100} value={vehicleMake} onChange={event => setVehicleMake(event.target.value)} /></label>
        <label className="module-field">Model<input required maxLength={100} value={vehicleModel} onChange={event => setVehicleModel(event.target.value)} /></label>
        <label className="module-field">Vehicle type<select value={vehicleType} onChange={event => setVehicleType(event.target.value as 'CAR'|'BIKE')}><option value="CAR">Car</option><option value="BIKE">Bike</option></select></label>
        <label className="module-field">Odometer reading (km)<input required type="number" min="0" step="1" value={vehicleOdometer} onChange={event => setVehicleOdometer(event.target.value)} /></label>
        {mutationError && <div className="api-banner api-banner-error">{mutationError}</div>}
        <button className="button button-primary module-drawer-action" type="submit" disabled={saving || !customerId || !vehicleRegistration.trim() || !vehicleMake.trim() || !vehicleModel.trim()}>{saving ? 'Registering…' : 'Register vehicle'}</button>
      </form> : creating && section === 'Customers' ? <form onSubmit={submitCustomer}>
        <p className="module-drawer-copy">Create a customer profile and associate it with this garage.</p>
        <label className="module-field">Customer name<input required maxLength={150} value={customerName} onChange={event => setCustomerName(event.target.value)} /></label>
        <label className="module-field">Mobile number<input required inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} value={customerPhone} onChange={event => setCustomerPhone(event.target.value)} placeholder="10-digit Indian mobile"/></label>
        <label className="module-field">Email<input type="email" maxLength={255} value={customerEmail} onChange={event => setCustomerEmail(event.target.value)} /></label>
        {mutationError && <div className="api-banner api-banner-error">{mutationError}</div>}
        <button className="button button-primary module-drawer-action" type="submit" disabled={saving || !customerName.trim() || !/^[6-9][0-9]{9}$/.test(customerPhone)}>{saving ? 'Saving…' : 'Create customer'}</button>
      </form> : creating && section === 'Inventory' ? <form onSubmit={submitInventory}>
        <p className="module-drawer-copy">Create a stock item. Price is entered in rupees and sent to the backend in paise.</p>
        <label className="module-field">SKU<input required maxLength={60} value={inventorySku} onChange={event => setInventorySku(event.target.value)} /></label>
        <label className="module-field">Item name<input required maxLength={200} value={inventoryName} onChange={event => setInventoryName(event.target.value)} /></label>
        <label className="module-field">Brand<input maxLength={100} value={inventoryBrand} onChange={event => setInventoryBrand(event.target.value)} /></label>
        <label className="module-field">Category<input maxLength={100} value={inventoryCategory} onChange={event => setInventoryCategory(event.target.value)} /></label>
        <label className="module-field">Unit price (₹)<input required type="number" min="0" step="0.01" value={inventoryPrice} onChange={event => setInventoryPrice(event.target.value)} /></label>
        <label className="module-field">Opening quantity<input required type="number" min="0" step="1" value={inventoryQuantity} onChange={event => setInventoryQuantity(event.target.value)} /></label>
        <label className="module-field">Reorder level<input required type="number" min="0" step="1" value={inventoryReorder} onChange={event => setInventoryReorder(event.target.value)} /></label>
        {mutationError && <div className="api-banner api-banner-error">{mutationError}</div>}
        <button className="button button-primary module-drawer-action" type="submit" disabled={saving || !inventorySku.trim() || !inventoryName.trim() || inventoryPrice === ''}>{saving ? 'Saving…' : 'Create stock item'}</button>
      </form> : creating && section === 'Staff' ? <form onSubmit={submitStaff}>
        <p className="module-drawer-copy">Invite a staff member to this garage. Access is enforced by backend permissions.</p>
        <label className="module-field">Full name<input required maxLength={150} value={staffName} onChange={event => setStaffName(event.target.value)} /></label>
        <label className="module-field">Mobile number<input required maxLength={20} value={staffPhone} onChange={event => setStaffPhone(event.target.value)} /></label>
        <label className="module-field">Email<input type="email" maxLength={255} value={staffEmail} onChange={event => setStaffEmail(event.target.value)} /></label>
        <label className="module-field">Role<select value={staffRole} onChange={event => setStaffRole(event.target.value)}><option value="STAFF">Staff</option><option value="MANAGER">Manager</option></select></label>
        {mutationError && <div className="api-banner api-banner-error">{mutationError}</div>}
        <button className="button button-primary module-drawer-action" type="submit" disabled={saving || !staffName.trim() || !staffPhone.trim()}>{saving ? 'Saving…' : 'Add staff member'}</button>
      </form> : creating && section === 'Bookings' ? <form onSubmit={submitBooking}>
        <p className="module-drawer-copy">Create a front-desk booking. Slot times and duration come directly from the garage availability API.</p>
        <label className="module-field">Customer<select required value={customerId} onChange={event => setCustomerId(event.target.value)}><option value="">Select customer</option>{customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name} · {customer.phone || customer.email || 'No contact'}</option>)}</select></label>
        <label className="module-field">Vehicle<select required value={vehicleId} onChange={event => setVehicleId(event.target.value)} disabled={!customerId}><option value="">Select vehicle</option>{vehicles.map(vehicle => <option key={vehicle.id} value={vehicle.id}>{vehicle.registrationNumber} · {vehicle.make} {vehicle.model}</option>)}</select></label>
        <div className="module-field booking-service-picker"><span>Services</span><div className="booking-service-options">{bookingServices.map(service => <label className="booking-service-option" key={service.serviceType}><input type="checkbox" checked={selectedServiceTypes.includes(service.serviceType)} onChange={() => setSelectedServiceTypes(current => current.includes(service.serviceType) ? current.filter(type => type !== service.serviceType) : [...current, service.serviceType])}/><span><b>{service.displayName}</b><small>{service.durationMinutes} min · ₹{(service.basePrice / 100).toLocaleString('en-IN',{maximumFractionDigits:2})}</small></span></label>)}</div><small className="booking-field-hint">Select one or more services. Availability is recalculated for the combined duration.</small></div>
        <label className="module-field">Date<input type="date" min={new Date().toLocaleDateString('en-CA')} value={bookingDate} onChange={event => setBookingDate(event.target.value)} required/></label>
        <div className="module-field"><span>Available slots</span>{slotsLoading ? <p>Loading availability…</p> : bookingSlots.length === 0 ? <p>No slots available for this date and service.</p> : <div className="module-status-actions">{bookingSlots.map(slot => <button key={slot.startTime} type="button" className={selectedSlot === slot.startTime ? 'button button-primary' : 'button button-secondary'} onClick={() => setSelectedSlot(slot.startTime)}>{slot.startTime.slice(0,5)} – {slot.endTime.slice(0,5)}</button>)}</div>}</div>
        <label className="module-field">Customer note<textarea rows={3} maxLength={1000} value={reportedIssue} onChange={event => setReportedIssue(event.target.value)} placeholder="Optional note for the garage"/></label>
        {mutationError && <div className="api-banner api-banner-error">{mutationError}</div>}
        <button className="button button-primary module-drawer-action" type="submit" disabled={saving || !customerId || !vehicleId || !selectedSlot || selectedServiceTypes.length === 0}>{saving ? 'Creating…' : 'Create booking'}</button>
        <button className="button button-secondary module-drawer-action" type="button" onClick={() => setCreating(false)}>Cancel</button>
      </form> : creating && section === 'Job Cards' ? <form onSubmit={submitJobCard}>
        <p className="module-drawer-copy">Create a standalone job card for an existing garage customer and vehicle.</p>
        <label className="module-field">Customer<select required value={customerId} onChange={event => setCustomerId(event.target.value)}><option value="">Select customer</option>{customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name} · {customer.phone || customer.email || 'No contact'}</option>)}</select></label>
        <label className="module-field">Vehicle<select required value={vehicleId} onChange={event => setVehicleId(event.target.value)} disabled={!customerId}><option value="">Select vehicle</option>{vehicles.map(vehicle => <option key={vehicle.id} value={vehicle.id}>{vehicle.registrationNumber} · {vehicle.make} {vehicle.model}</option>)}</select></label>
        {customerId && vehicles.length === 0 && <p className="module-drawer-copy">No active vehicles found for this customer.</p>}
        <label className="module-field">Odometer reading (km)<input type="number" min="0" step="1" value={odometerReading} onChange={event => setOdometerReading(event.target.value)} placeholder="Optional"/></label>
        <label className="module-field">Reported issue<textarea rows={4} maxLength={2000} value={reportedIssue} onChange={event => setReportedIssue(event.target.value)} placeholder="Describe the customer's concern"/></label>
        {mutationError && <div className="api-banner api-banner-error">{mutationError}</div>}
        <button className="button button-primary module-drawer-action" type="submit" disabled={saving || !customerId || !vehicleId}>{saving ? 'Creating…' : 'Create job card'}</button>
        <button className="button button-secondary module-drawer-action" type="button" onClick={() => setCreating(false)}>Cancel</button>
      </form> : creating ? <><p className="module-drawer-copy">Create is not enabled for this module yet because its complete form and workflow have not been implemented.</p></> : <>
        <h3>{selected?.title}</h3><p className="module-drawer-copy">{selected?.subtitle}</p>
        {section === 'Job Cards' && detailLoading ? <p>Loading job card details…</p> : <>
          <div className="module-detail-block"><small>Details</small><b>{detailJob?.reportedIssue || detailJob?.diagnosis || selected?.detail}</b></div>
          <div className="module-detail-block"><small>Status</small><b>{detailJob?.status || selected?.status}</b></div>
          {detailJob && <><div className="module-detail-block"><small>Odometer</small><b>{detailJob.odometerReading ?? 'Not recorded'}</b></div><form onSubmit={saveJobCardDetails}>
            <label className="module-field">Diagnosis<textarea rows={2} maxLength={4000} value={jobDiagnosis} onChange={event => setJobDiagnosis(event.target.value)}/></label>
            <label className="module-field">Work performed<textarea rows={2} maxLength={4000} value={jobWorkPerformed} onChange={event => setJobWorkPerformed(event.target.value)}/></label>
            <label className="module-field">Technician notes<textarea rows={2} maxLength={4000} value={jobTechnicianNotes} onChange={event => setJobTechnicianNotes(event.target.value)}/></label>
            <button className="button button-primary module-drawer-action" type="submit" disabled={saving}>Save job card details</button>
          </form></>}
          {section === 'Vehicles' && detailLoading && <p>Loading vehicle service history…</p>}
          {section === 'Vehicles' && <><form onSubmit={saveSelectedVehicle}>
            <label className="module-field">Registration number<input required value={vehicleRegistration} onChange={e=>setVehicleRegistration(e.target.value)}/></label>
            <label className="module-field">Make<input required value={vehicleMake} onChange={e=>setVehicleMake(e.target.value)}/></label>
            <label className="module-field">Model<input required value={vehicleModel} onChange={e=>setVehicleModel(e.target.value)}/></label>
            <label className="module-field">Odometer<input type="number" min="0" value={vehicleOdometer} onChange={e=>setVehicleOdometer(e.target.value)}/></label>
            <button className="button button-primary module-drawer-action" type="submit" disabled={saving}>Save vehicle</button>
          </form><button className="button button-secondary module-drawer-action" disabled={saving} onClick={()=>void toggleSelectedVehicle()}>{vehicleActive?'Deactivate vehicle':'Activate vehicle'}</button></>}
          {section === 'Vehicles' && vehicleHistory && <div className="module-detail-block"><small>Service history</small><b>{vehicleHistory.length} records returned by backend</b>{vehicleHistory.map((entry, index) => <pre key={index} style={{whiteSpace:'pre-wrap',fontSize:12}}>{JSON.stringify(entry, null, 2)}</pre>)}</div>}
          {section === 'Customers' && <form onSubmit={saveSelectedCustomer}>
            <label className="module-field">Customer name<input required value={customerName} onChange={e=>setCustomerName(e.target.value)}/></label>
            <label className="module-field">Phone<input required value={customerPhone} onChange={e=>setCustomerPhone(e.target.value)}/></label>
            <label className="module-field">Email<input type="email" value={customerEmail} onChange={e=>setCustomerEmail(e.target.value)}/></label>
            <button className="button button-primary module-drawer-action" type="submit" disabled={saving}>Save customer</button>
          </form>}
          {section === 'Inventory' && <form onSubmit={adjustSelectedStock}>
            <div className="module-detail-block"><small>Current stock</small><b>{selected?.amount ?? '—'}</b></div>
            <label className="module-field">Movement type<select value={stockAdjustmentType} onChange={event => setStockAdjustmentType(event.target.value as typeof stockAdjustmentType)}><option value="PURCHASE">Purchase</option><option value="ADJUSTMENT_IN">Adjustment in</option><option value="ADJUSTMENT_OUT">Adjustment out</option><option value="RETURN">Return</option></select></label>
            <label className="module-field">Quantity<input type="number" min="1" step="1" required value={stockAdjustmentQuantity} onChange={event => setStockAdjustmentQuantity(event.target.value)}/></label>
            <label className="module-field">Note<input maxLength={500} value={stockAdjustmentNote} onChange={event => setStockAdjustmentNote(event.target.value)} /></label>
            <button className="button button-primary module-drawer-action" type="submit" disabled={saving || Number(stockAdjustmentQuantity) < 1}>Record stock movement</button>
          </form>}
          {section === 'Inventory' && <><form onSubmit={consumeSelectedStock}>
            <label className="module-field">Consume quantity<input type="number" min="1" value={consumeQuantity} onChange={e=>setConsumeQuantity(e.target.value)}/></label>
            <label className="module-field">Job card ID<input required value={consumeJobCardId} onChange={e=>setConsumeJobCardId(e.target.value)}/></label>
            <button className="button button-primary module-drawer-action" type="submit" disabled={saving || Number(consumeQuantity)<1 || !consumeJobCardId}>Consume against job card</button>
          </form><button className="button button-secondary module-drawer-action" disabled={saving} onClick={()=>void loadSelectedMovements()}>Load movement history</button>
          {stockMovements && <div className="module-detail-block"><small>Stock movement history</small>{stockMovements.map((movement,index)=><pre key={index} style={{whiteSpace:'pre-wrap',fontSize:12}}>{JSON.stringify(movement,null,2)}</pre>)}</div>}</>}
          {section === 'Staff' && selected?.status === 'ACTIVE' && <button className="button button-secondary module-drawer-action" disabled={saving} onClick={() => void deactivateSelectedStaff()}>Deactivate staff access</button>}
          {section === 'Customers' && <button className="button button-secondary module-drawer-action" disabled={saving} onClick={() => void removeSelectedCustomer()}>Remove customer from garage</button>}
          {section === 'Job Cards' && detailJob && <><div className="module-detail-block"><small>Linked workflows</small>{jobCardResources.length === 0 ? <span>No inspection, estimate, work order or invoice created in this session.</span> : jobCardResources.map(resource => <div key={resource.kind}><b>{resource.kind}</b><small>{resource.id}{resource.status ? ' · ' + resource.status : ''}</small></div>)}</div><div className="module-status-actions">
            {(['Inspection','Estimate','Work order','Invoice'] as const).map(kind => <button key={kind} className="button button-secondary" disabled={saving || jobCardResources.some(resource => resource.kind === kind)} onClick={() => void createJobCardResource(kind)}>Create {kind.toLowerCase()}</button>)}
          </div><div className="module-status-actions">
            {detailJob.status === 'OPEN' && <><button className="button button-primary" disabled={saving} onClick={() => void changeJobCardStatus('IN_PROGRESS')}>Start work</button><button className="button button-secondary" disabled={saving} onClick={() => void changeJobCardStatus('CANCELLED')}>Cancel job card</button></>}
            {detailJob.status === 'IN_PROGRESS' && <><button className="button button-primary" disabled={saving} onClick={() => void changeJobCardStatus('READY_FOR_DELIVERY')}>Mark ready</button><button className="button button-secondary" disabled={saving} onClick={() => void changeJobCardStatus('CANCELLED')}>Cancel job card</button></>}
            {detailJob.status === 'READY_FOR_DELIVERY' && <><button className="button button-primary" disabled={saving} onClick={() => void changeJobCardStatus('CLOSED')}>Close job card</button><button className="button button-secondary" disabled={saving} onClick={() => void changeJobCardStatus('IN_PROGRESS')}>Reopen work</button></>}
          </div></>}
        </>}
      </>}
      {mutationMessage && <div className="module-demo-note">{mutationMessage}</div>}
      {!creating && mutationError && <div className="api-banner api-banner-error">{mutationError}</div>}
      {!creating && <button className="button button-secondary module-drawer-action" onClick={() => {setSelected(null);setDetailJob(null);setMutationError('');setMutationMessage('')}}>Close</button>}
    </aside></div>}
    {section === 'Job Cards' && garageId && <div style={{marginTop:20}}><JobCardLifecycle garageId={garageId} /></div>}
  </section>
}
