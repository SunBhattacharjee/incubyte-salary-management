import { useState } from 'react'
import { getInsights } from '../api/endpoints'
import { useFetch } from '../hooks/useFetch'
import { formatMoney, formatNumber } from '../lib/format'
import type { Insights } from '../types'

export function InsightsPage() {
  const { data, error, loading, reload } = useFetch((signal) => getInsights(signal).then((r) => r.data), 'insights')

  return (
    <section aria-labelledby="insights-heading">
      <div className="page-header">
        <div>
          <h1 id="insights-heading">Salary insights</h1>
          <p className="page-header__sub">
            Every figure is in the country's local currency. Salaries are never converted between currencies.
          </p>
        </div>
      </div>

      {error ? (
        <div className="alert alert--error" role="alert">
          Could not load insights: {error.message}{' '}
          <button type="button" className="button button--small" onClick={reload}>
            Retry
          </button>
        </div>
      ) : !data ? (
        <p className="empty" aria-busy={loading}>
          Loading insights…
        </p>
      ) : data.summary.headcount === 0 ? (
        <p className="empty">No employees yet. Add employees or run the seed to see insights.</p>
      ) : (
        <InsightsContent insights={data} />
      )}
    </section>
  )
}

function InsightsContent({ insights }: { insights: Insights }) {
  const { summary, countries, job_titles_by_country, top_paying_titles } = insights
  const [selectedCountry, setSelectedCountry] = useState(countries[0]?.country ?? '')
  const titles = job_titles_by_country.filter((row) => row.country === selectedCountry)
  const highestTitleAverage = Math.max(...titles.map((row) => row.average_salary), 1)
  const highestPayIndex = Math.max(...top_paying_titles.map((row) => row.pay_index), 1)

  return (
    <div className="insights">
      <div className="stat-cards">
        <StatCard label="Employees" value={formatNumber(summary.headcount)} />
        <StatCard label="Countries" value={formatNumber(summary.countries)} />
        <StatCard label="Job titles" value={formatNumber(summary.job_titles)} />
      </div>

      <article className="panel panel--padded">
        <h2>Pay by country</h2>
        <p className="panel__sub">Headcount and salary range per country, largest workforce first.</p>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Country</th>
                <th className="num">Headcount</th>
                <th className="num">Minimum</th>
                <th className="num">Median</th>
                <th className="num">Average</th>
                <th className="num">Maximum</th>
              </tr>
            </thead>
            <tbody>
              {countries.map((row) => (
                <tr key={row.country}>
                  <td>
                    <div className="cell-primary">{row.country}</div>
                    <div className="cell-secondary">{row.currency}</div>
                  </td>
                  <td className="num">{formatNumber(row.headcount)}</td>
                  <td className="num">{formatMoney(row.min_salary, row.currency)}</td>
                  <td className="num">{formatMoney(row.median_salary, row.currency)}</td>
                  <td className="num">{formatMoney(row.average_salary, row.currency)}</td>
                  <td className="num">{formatMoney(row.max_salary, row.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>

      <div className="insights__columns">
        <article className="panel panel--padded">
          <div className="panel__heading-row">
            <h2>Pay by job title</h2>
            <select
              aria-label="Country for job title breakdown"
              value={selectedCountry}
              onChange={(e) => setSelectedCountry(e.target.value)}
            >
              {countries.map((row) => (
                <option key={row.country} value={row.country}>
                  {row.country}
                </option>
              ))}
            </select>
          </div>
          <p className="panel__sub">Average salary per title in {selectedCountry}, highest first.</p>
          <table className="table table--compact">
            <thead>
              <tr>
                <th>Job title</th>
                <th className="num">People</th>
                <th className="num">Average</th>
                <th className="num">Median</th>
                <th aria-hidden="true" />
              </tr>
            </thead>
            <tbody>
              {titles.map((row) => (
                <tr key={row.job_title}>
                  <td>{row.job_title}</td>
                  <td className="num">{formatNumber(row.headcount)}</td>
                  <td className="num">{formatMoney(row.average_salary, row.currency)}</td>
                  <td className="num">{formatMoney(row.median_salary, row.currency)}</td>
                  <td className="bar-cell">
                    <div className="bar" style={{ width: `${(row.average_salary / highestTitleAverage) * 100}%` }} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </article>

        <article className="panel panel--padded">
          <h2>Top-paying titles</h2>
          <p className="panel__sub">
            Pay index = salary ÷ the median salary of the employee's country, averaged per title. 1.0× is a typical salary,
            so titles compare across countries without currency conversion.
          </p>
          <ol className="ranking">
            {top_paying_titles.map((row) => (
              <li key={row.job_title}>
                <div className="ranking__label">
                  <span>{row.job_title}</span>
                  <span className="ranking__value">{row.pay_index.toFixed(2)}×</span>
                </div>
                <div className="bar bar--accent" style={{ width: `${(row.pay_index / highestPayIndex) * 100}%` }} />
                <div className="cell-secondary">
                  {formatNumber(row.headcount)} people across {row.countries} {row.countries === 1 ? 'country' : 'countries'}
                </div>
              </li>
            ))}
          </ol>
        </article>
      </div>
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat-card">
      <div className="stat-card__value">{value}</div>
      <div className="stat-card__label">{label}</div>
    </div>
  )
}
