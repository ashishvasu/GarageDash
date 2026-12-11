type Props = {
  title: string
  subtitle: string
  status: string
  total: string
  selected: boolean
  onClick: () => void
}

export default function OperationalRegisterRow({ title, subtitle, status, total, selected, onClick }: Props) {
  return <button type="button" className={'ops-record ' + (selected ? 'selected' : '')} onClick={onClick}>
    <span className="ops-record-main"><b>{title}</b><small>{subtitle}</small></span>
    <span className={'ops-status ' + status.toLowerCase().replaceAll('_', '-')}>{status.replaceAll('_', ' ')}</span>
    <b className="ops-record-total">{total}</b>
  </button>
}
