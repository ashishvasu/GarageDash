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
  filter?: ReactNode
}

export default function OperationalRegister({ title, description, count, loading, error, emptyMessage, children, pagination, filter }: Props) {
  return <section className="panel workflow-panel">
    <div className="ops-section-heading"><div><h2>{title}</h2><p>{description}</p></div><div className="ops-register-tools">{filter}<span className="ops-count">{loading ? 'Updating…' : count === 0 ? 'No records' : 'Showing ' + count}</span></div></div>
    {error && <div className="api-banner api-banner-error" role="alert">{error}</div>}
    {loading && count === 0 ? <div className="ops-empty" aria-live="polite">Loading records…</div> : count === 0 ? <div className="ops-empty">{emptyMessage}</div> : <div className="ops-record-list" aria-busy={loading}>{children}</div>}
    {!loading && pagination}
  </section>
}
