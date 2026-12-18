import type { EmploymentType } from '../types'

const moneyFormatters = new Map<string, Intl.NumberFormat>()

/** Formats an amount in its own currency with no FX conversion, e.g. (1500000, "INR") -> "₹1,500,000". */
export function formatMoney(amount: number, currency: string): string {
  let formatter = moneyFormatters.get(currency)
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 })
    moneyFormatters.set(currency, formatter)
  }
  return formatter.format(amount)
}

const numberFormatter = new Intl.NumberFormat('en-US')
export function formatNumber(value: number): string {
  return numberFormatter.format(value)
}

export function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  full_time: 'Full-time',
  part_time: 'Part-time',
  contractor: 'Contractor',
}
export function formatEmploymentType(type: EmploymentType): string {
  return EMPLOYMENT_TYPE_LABELS[type] ?? type
}
