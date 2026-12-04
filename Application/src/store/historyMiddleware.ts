const HISTORY_LIMIT = 50

export interface History<T> {
  past: T[]
  future: T[]
  transactionStart?: T
}

export function appendSnapshot<T>(snapshots: T[], snapshot: T): T[] {
  return [...snapshots.slice(-(HISTORY_LIMIT - 1)), snapshot]
}
