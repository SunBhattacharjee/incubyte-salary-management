import { useState } from 'react'
import { getLookups } from './api/endpoints'
import { EmployeesPage } from './components/EmployeesPage'
import { InsightsPage } from './components/InsightsPage'
import { useFetch } from './hooks/useFetch'

type Tab = 'employees' | 'insights'

export default function App() {
  const [tab, setTab] = useState<Tab>('employees')
  const lookups = useFetch((signal) => getLookups(signal).then((r) => r.data), 'lookups')

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header__inner">
          <span className="brand">Salary Management</span>
          <nav className="tabs" aria-label="Sections">
            <button
              type="button"
              className="tab"
              aria-current={tab === 'employees' ? 'page' : undefined}
              onClick={() => setTab('employees')}
            >
              Employees
            </button>
            <button
              type="button"
              className="tab"
              aria-current={tab === 'insights' ? 'page' : undefined}
              onClick={() => setTab('insights')}
            >
              Insights
            </button>
          </nav>
        </div>
      </header>

      <main className="app-main">
        {lookups.error ? (
          <div className="alert alert--error" role="alert">
            Could not reach the API: {lookups.error.message}. Is the Rails server running on port 3000?{' '}
            <button type="button" className="button button--small" onClick={lookups.reload}>
              Retry
            </button>
          </div>
        ) : !lookups.data ? (
          <p className="empty">Loading…</p>
        ) : (
          <>
            {/* Kept mounted so search, filters and page survive a trip to Insights. */}
            <div hidden={tab !== 'employees'}>
              <EmployeesPage lookups={lookups.data} onDataChanged={lookups.reload} />
            </div>
            {/* Mounted on demand so insights are recomputed after any edit. */}
            {tab === 'insights' && <InsightsPage />}
          </>
        )}
      </main>
    </div>
  )
}
