import { describe, expect, it, vi } from 'vitest'
import type { Job } from '../api/jobs'
import { getJobsByIds, JOB_IDS_LIMIT } from './use-jobs'

function job(id: string): Job {
  return { id } as Job
}

describe('getJobsByIds', () => {
  it('asks for the first ten ids only and says how many were left out', async () => {
    const ids = Array.from({ length: 14 }, (_, index) => `job-${index}`)
    const fetchJob = vi.fn(async (id: string) => job(id))

    const page = await getJobsByIds(ids, fetchJob)

    expect(fetchJob).toHaveBeenCalledTimes(JOB_IDS_LIMIT)
    expect(fetchJob).not.toHaveBeenCalledWith('job-10')
    expect(page.items).toHaveLength(JOB_IDS_LIMIT)
    expect(page.total - page.items.length).toBe(4)
  })

  it('keeps the jobs that loaded when one of them is gone', async () => {
    const fetchJob = vi.fn(async (id: string) => {
      if (id === 'gone') throw new Error('404')
      return job(id)
    })

    const page = await getJobsByIds(['a', 'gone', 'b'], fetchJob)

    expect(page.items.map((item) => item.id)).toEqual(['a', 'b'])
  })

  it('fails when no job can be read, so the card can say why', async () => {
    const failure = new Error('403')
    const fetchJob = vi.fn(async () => {
      throw failure
    })

    await expect(getJobsByIds(['a', 'b'], fetchJob)).rejects.toBe(failure)
  })
})
