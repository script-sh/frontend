import { useCallback, useEffect, useState } from 'react'

const KEY = 'sh:report-runs'

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export function useReportRuns(): [boolean, (next: boolean) => void] {
  const [report, setReport] = useState(false)

  useEffect(() => {
    setReport(read())
  }, [])

  const update = useCallback((next: boolean) => {
    setReport(next)
    try {
      if (next) localStorage.setItem(KEY, '1')
      else localStorage.removeItem(KEY)
    } catch {
      return
    }
  }, [])

  return [report, update]
}
