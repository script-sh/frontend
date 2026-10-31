import { useCallback, useEffect, useState } from 'react'

function read(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

function useStoredFlag(key: string): [boolean, (next: boolean) => void] {
  const [flag, setFlag] = useState(false)

  useEffect(() => {
    setFlag(read(key))
  }, [key])

  const update = useCallback(
    (next: boolean) => {
      setFlag(next)
      try {
        if (next) localStorage.setItem(key, '1')
        else localStorage.removeItem(key)
      } catch {
        return
      }
    },
    [key],
  )

  return [flag, update]
}

export function useReportRuns(): [boolean, (next: boolean) => void] {
  return useStoredFlag('sh:report-runs')
}

export function useVerifySignature(): [boolean, (next: boolean) => void] {
  return useStoredFlag('sh:verify-signature')
}
