import { ApiError, request, toQuery } from './client'
import { mockApi } from '../test/fixtures'

describe('toQuery', () => {
  it('skips empty values and encodes the rest', () => {
    expect(toQuery({ q: 'ana maria', country: '', page: 2, sort: undefined })).toBe('?q=ana+maria&page=2')
  })

  it('returns an empty string when nothing is set', () => {
    expect(toQuery({ q: '' })).toBe('')
  })
})

describe('request', () => {
  it('raises an ApiError carrying field errors on 422', async () => {
    mockApi(() => [422, { errors: { email: ['has already been taken'] } }])

    const error = (await request('/api/v1/employees', { method: 'POST' }).catch((e: unknown) => e)) as ApiError

    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(422)
    expect(error.fieldErrors).toEqual({ email: ['has already been taken'] })
  })

  it('uses the server message for other failures', async () => {
    mockApi(() => [404, { error: 'Not found' }])

    await expect(request('/api/v1/employees/0')).rejects.toThrow('Not found')
  })

  it('resolves to undefined for 204 No Content', async () => {
    mockApi(() => [204, null])

    await expect(request('/api/v1/employees/1', { method: 'DELETE' })).resolves.toBeUndefined()
  })
})
