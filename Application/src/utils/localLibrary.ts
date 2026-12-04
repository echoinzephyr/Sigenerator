const databaseName = 'sign-generation'
type Collection = 'projects' | 'assets'

function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('projects', { keyPath: 'id' })
      request.result.createObjectStore('assets', { keyPath: 'id' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function withStore<T>(collection: Collection, mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await database()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(collection, mode)
      const request = operation(tx.objectStore(collection))
      tx.oncomplete = () => resolve(request.result)
      tx.onabort = () => reject(tx.error ?? request.error)
    })
  } finally { db.close() }
}

export const listLocal = <T>(collection: Collection) => withStore<T[]>(collection, 'readonly', (store) => store.getAll())
export const saveLocal = <T extends { id: string }>(collection: Collection, item: T) =>
  withStore(collection, 'readwrite', (store) => store.put(item))
export const deleteLocal = (collection: Collection, id: string) =>
  withStore(collection, 'readwrite', (store) => store.delete(id))
export const clearLocal = (collection: Collection) =>
  withStore(collection, 'readwrite', (store) => store.clear())
