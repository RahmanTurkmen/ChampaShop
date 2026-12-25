import { getHttpStatus } from './http'

/**
 * Une erreur « passagère » ne dit rien sur la validité de la session : panne réseau (pas de code
 * HTTP), délai dépassé (408), trop de requêtes (429) ou erreur serveur (5xx). Les autres codes
 * (400, 401, 403, 404…) sont une réponse définitive : on ne réessaie pas.
 */
export function isTransientError(error: unknown): boolean {
  const status = getHttpStatus(error)
  if (status === null) return true
  return status === 408 || status === 429 || status >= 500
}

export interface RetryOptions {
  /** Nombre de nouvelles tentatives après la première (0 = aucune) */
  retries: number
  delayMs: number
  /** Remplaçable dans les tests pour ne pas attendre */
  sleep?: (ms: number) => Promise<void>
}

const defaultSleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Exécute `task` ; si elle échoue avec une erreur passagère, la relance (au plus `retries` fois).
 * Une erreur définitive, ou la dernière erreur passagère, est relancée telle quelle.
 */
export async function retryOnTransient<T>(
  task: () => Promise<T>,
  { retries, delayMs, sleep = defaultSleep }: RetryOptions,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await task()
    } catch (error) {
      if (attempt >= retries || !isTransientError(error)) throw error
      await sleep(delayMs)
    }
  }
}
