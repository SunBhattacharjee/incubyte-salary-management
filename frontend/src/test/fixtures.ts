import type { Employee, Insights, Lookups } from '../types'

export const lookups: Lookups = {
  countries: [
    { name: 'India', currency: 'INR' },
    { name: 'Japan', currency: 'JPY' },
    { name: 'United States', currency: 'USD' },
  ],
  job_titles: ['Data Analyst', 'Software Engineer'],
  departments: ['Data', 'Engineering'],
  employment_types: ['full_time', 'part_time', 'contractor'],
}

export function buildEmployee(overrides: Partial<Employee> = {}): Employee {
  return {
    id: 1,
    full_name: 'Priya Sharma',
    email: 'priya.sharma@example.com',
    job_title: 'Data Analyst',
    department: 'Data',
    country: 'India',
    salary: 1_800_000,
    currency: 'INR',
    employment_type: 'full_time',
    hired_on: '2023-06-01',
    created_at: '2023-06-01T00:00:00Z',
    updated_at: '2023-06-01T00:00:00Z',
    ...overrides,
  }
}

export const insights: Insights = {
  summary: { headcount: 3, countries: 2, job_titles: 2 },
  countries: [
    { country: 'India', currency: 'INR', headcount: 2, min_salary: 1_000_000, max_salary: 2_000_000, average_salary: 1_500_000, median_salary: 1_500_000 },
    { country: 'Japan', currency: 'JPY', headcount: 1, min_salary: 7_000_000, max_salary: 7_000_000, average_salary: 7_000_000, median_salary: 7_000_000 },
  ],
  job_titles_by_country: [
    { country: 'India', currency: 'INR', job_title: 'Software Engineer', headcount: 1, min_salary: 2_000_000, max_salary: 2_000_000, average_salary: 2_000_000, median_salary: 2_000_000 },
    { country: 'India', currency: 'INR', job_title: 'Data Analyst', headcount: 1, min_salary: 1_000_000, max_salary: 1_000_000, average_salary: 1_000_000, median_salary: 1_000_000 },
    { country: 'Japan', currency: 'JPY', job_title: 'Data Analyst', headcount: 1, min_salary: 7_000_000, max_salary: 7_000_000, average_salary: 7_000_000, median_salary: 7_000_000 },
  ],
  top_paying_titles: [
    { job_title: 'Software Engineer', headcount: 1, countries: 1, pay_index: 1.33 },
    { job_title: 'Data Analyst', headcount: 2, countries: 2, pay_index: 0.83 },
  ],
}

/** Stubs global fetch with a router: (method, url) -> [status, body]. */
export function mockApi(route: (method: string, url: URL, body: unknown) => [number, unknown]) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost')
    const method = init?.method ?? 'GET'
    const body = init?.body ? JSON.parse(String(init.body)) : undefined
    const [status, payload] = route(method, url, body)
    return new Response(status === 204 ? null : JSON.stringify(payload), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}
