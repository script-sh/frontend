import { describe, expect, it } from 'vitest'
import { enrolledMachineId } from './playbook-machines'

describe('enrolledMachineId', () => {
  it('reads the machine id out of an enrolled machine identity only', () => {
    expect(enrolledMachineId('host:4d187d06-c3de-45e2-ab24-3099b3e41292')).toBe(
      '4d187d06-c3de-45e2-ab24-3099b3e41292',
    )
    expect(enrolledMachineId('token:12')).toBeNull()
    expect(enrolledMachineId('host:not-a-uuid')).toBeNull()
  })
})
