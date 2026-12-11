import type { WorkOrderItem } from '../api'

type Props = {
  item: WorkOrderItem
  actualQuantity: string
  technicianNotes: string
  busy: boolean
  formatINR: (paise: number) => string
  onActualQuantityChange: (value: string) => void
  onTechnicianNotesChange: (value: string) => void
  onComplete: () => void
}

export default function WorkOrderItemRow({ item, actualQuantity, technicianNotes, busy, formatINR, onActualQuantityChange, onTechnicianNotesChange, onComplete }: Props) {
  return <div className="ops-line">
    <div><b>{item.description}</b><small>{item.type} · Planned {item.plannedQuantity} · Actual {item.actualQuantity}{item.completedAt ? ' · Completed' : ''}</small></div>
    <strong>{formatINR(item.unitPrice * item.plannedQuantity - item.discount + item.tax)}</strong>
    {!item.completedAt && <div className="ops-complete-item">
      <label className="module-field">Actual quantity<input type="number" min="0.01" max={item.plannedQuantity} step="0.01" value={actualQuantity} onChange={event => onActualQuantityChange(event.target.value)} /></label>
      <label className="module-field">Technician notes<input value={technicianNotes} onChange={event => onTechnicianNotesChange(event.target.value)} /></label>
      <button type="button" disabled={busy || !Number.isFinite(Number(actualQuantity)) || Number(actualQuantity) <= 0 || Number(actualQuantity) > item.plannedQuantity} onClick={onComplete}>Complete item</button>
    </div>}
  </div>
}
