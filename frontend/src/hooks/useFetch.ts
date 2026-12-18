import { useCallback, useEffect, useState } from 'react'

interface FetchState<T> {
  data: T | undefined
  error: Error | undefined
  loading: boolean
  reload: () => void
}

interface Settled<T> {
  requestId: string
  data?: T
  error?: Error
}

/**
 * Runs `fetcher` whenever `key` changes (or `reload` is called) and aborts the
 * previous request, so a slow response for an old search can never overwrite
 * a newer one. The last successful data is kept while the next request loads.
 */
export function useFetch<T>(fetcher: (signal: AbortSignal) => Promise<T>, key: string): FetchState<T> {
  const [version, setVersion] = useState(0)
  const [settled, setSettled] = useState<Settled<T>>({ requestId: '' })
  const [lastData, setLastData] = useState<T>()
  const requestId = `${key}#${version}`

  useEffect(() => {
    const controller = new AbortController()

    fetcher(controller.signal).then(
      (data) => {
        setLastData(data)
        setSettled({ requestId, data })
      },
      (error: Error) => {
        if (error.name !== 'AbortError') setSettled({ requestId, error })
      },
    )

    return () => controller.abort()
    // `fetcher` is recreated every render; `key` captures everything it depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestId])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  const current = settled.requestId === requestId

  return {
    data: current && settled.data !== undefined ? settled.data : lastData,
    error: current ? settled.error : undefined,
    loading: !current,
    reload,
  }
}
