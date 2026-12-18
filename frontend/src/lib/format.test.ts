import { formatDate, formatEmploymentType, formatMoney, formatNumber } from './format'

describe('formatMoney', () => {
  it('formats in the given currency without converting', () => {
    expect(formatMoney(1_800_000, 'INR')).toBe('₹1,800,000')
    expect(formatMoney(95_000, 'USD')).toBe('$95,000')
    expect(formatMoney(7_000_000, 'JPY')).toBe('¥7,000,000')
  })

  it('drops fractional units', () => {
    expect(formatMoney(100.67, 'EUR')).toBe('€101')
  })
})

describe('formatDate', () => {
  it('formats an ISO date without shifting the day across time zones', () => {
    expect(formatDate('2023-06-01')).toBe('1 Jun 2023')
  })
})

describe('formatNumber / formatEmploymentType', () => {
  it('formats counts and employment types for display', () => {
    expect(formatNumber(10_000)).toBe('10,000')
    expect(formatEmploymentType('part_time')).toBe('Part-time')
  })
})
