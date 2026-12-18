export type EmploymentType = 'full_time' | 'part_time' | 'contractor'

export interface Employee {
  id: number
  full_name: string
  email: string
  job_title: string
  department: string | null
  country: string
  salary: number
  currency: string
  employment_type: EmploymentType
  hired_on: string
  created_at: string
  updated_at: string
}

/** What the form sends. Currency is never sent: the API derives it from the country. */
export interface EmployeeInput {
  full_name: string
  email: string
  job_title: string
  department: string
  country: string
  salary: string
  employment_type: EmploymentType
  hired_on: string
}

export type SortColumn = 'full_name' | 'job_title' | 'country' | 'salary' | 'hired_on'
export type SortDirection = 'asc' | 'desc'

export interface EmployeeListParams {
  q: string
  country: string
  job_title: string
  department: string
  employment_type: string
  sort: SortColumn
  direction: SortDirection
  page: number
  per_page: number
}

export interface PageMeta {
  page: number
  per_page: number
  total_count: number
  total_pages: number
}

export interface Lookups {
  countries: { name: string; currency: string }[]
  job_titles: string[]
  departments: string[]
  employment_types: EmploymentType[]
}

export interface SalaryStats {
  headcount: number
  min_salary: number
  max_salary: number
  average_salary: number
  median_salary: number
}

export interface CountryInsight extends SalaryStats {
  country: string
  currency: string
}

export interface JobTitleInsight extends CountryInsight {
  job_title: string
}

export interface TitlePayIndex {
  job_title: string
  headcount: number
  countries: number
  pay_index: number
}

export interface Insights {
  summary: { headcount: number; countries: number; job_titles: number }
  countries: CountryInsight[]
  job_titles_by_country: JobTitleInsight[]
  top_paying_titles: TitlePayIndex[]
}

export type FieldErrors = Record<string, string[]>
