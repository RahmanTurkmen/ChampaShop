import { describe, expect, it, vi } from 'vitest'
import { isTransientError, retryOnTransient } from '../../app/utils/retry'

const noWait = (): Promise<void> => Promise.resolve()

describe('isTransientError', () => {
  it('considère passagers : réseau (sans code), 408, 429 et 5xx', () => {
    expect(isTransientError(new Error('fetch failed'))).toBe(true)
    expect(isTransientError({ statusCode: 408 })).toBe(true)
    expect(isTransientError({ statusCode: 429 })).toBe(true)
    expect(isTransientError({ statusCode: 500 })).toBe(true)
    expect(isTransientError({ status: 503 })).toBe(true)
  })

  it('considère définitives : 400, 401, 403 et 404', () => {
    for (const statusCode of [400, 401, 403, 404]) {
      expect(isTransientError({ statusCode })).toBe(false)
    }
  })
})

describe('retryOnTransient', () => {
  it('renvoie le résultat sans réessayer si le premier appel réussit', async () => {
    const task = vi.fn().mockResolvedValue('ok')
    await expect(retryOnTransient(task, { retries: 2, delayMs: 0, sleep: noWait })).resolves.toBe('ok')
    expect(task).toHaveBeenCalledTimes(1)
  })

  it('réessaie après une erreur passagère puis réussit', async () => {
    const task = vi
      .fn()
      .mockRejectedValueOnce({ statusCode: 503 })
      .mockRejectedValueOnce(new Error('réseau'))
      .mockResolvedValue('ok')
    await expect(retryOnTransient(task, { retries: 2, delayMs: 0, sleep: noWait })).resolves.toBe('ok')
    expect(task).toHaveBeenCalledTimes(3)
  })

  it('abandonne après le nombre de tentatives et relance la dernière erreur', async () => {
    const task = vi.fn().mockRejectedValue({ statusCode: 500 })
    await expect(retryOnTransient(task, { retries: 2, delayMs: 0, sleep: noWait })).rejects.toEqual({
      statusCode: 500,
    })
    expect(task).toHaveBeenCalledTimes(3)
  })

  it('ne réessaie pas une erreur définitive (401)', async () => {
    const task = vi.fn().mockRejectedValue({ statusCode: 401 })
    await expect(retryOnTransient(task, { retries: 2, delayMs: 0, sleep: noWait })).rejects.toEqual({
      statusCode: 401,
    })
    expect(task).toHaveBeenCalledTimes(1)
  })

  it('attend le délai entre deux tentatives', async () => {
    const sleep = vi.fn().mockResolvedValue(undefined)
    const task = vi.fn().mockRejectedValueOnce({ statusCode: 502 }).mockResolvedValue('ok')
    await retryOnTransient(task, { retries: 1, delayMs: 300, sleep })
    expect(sleep).toHaveBeenCalledWith(300)
  })
})
