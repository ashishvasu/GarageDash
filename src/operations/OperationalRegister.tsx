import type { ReactNode } from 'react'

type Props = {
  title: string
  description: string
  count: number
  loading: boolean
  error?: string
  emptyMessage: string
  children: ReactNode
  pagination?: ReactNode
}

export default function OperationalRegister({ title, description, count, loading, error, emptyMessage, children, pagination }: Props) {
  return <section className="panel workflow-panel">
    <div className="ops-section-heading"><div><h2>{title}</h2><p>{description}</p></div><span className="ops-count">{count} loaded</span></div>
    {error && <div className="api-banner api-banner-error">{error}</div>}
    {loading ? <div className="ops-empty">Loading records…</div> : count === 0 ? <div className="ops-empty">{emptyMessage}</div> : <div className="ops-record-list">{children}</div>}
    {!loading && pagination}
  </section>
}
