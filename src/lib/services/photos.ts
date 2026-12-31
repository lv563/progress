/** Progress photos stay in this browser (IndexedDB). They are never uploaded nor synced. */
export interface Photo { id: string; userId: string; date: string; blob: Blob }

const STORE = 'photos'
const open = () => new Promise<IDBDatabase>((resolve, reject) => {
  const r = indexedDB.open('kingdom-photos', 1)
  r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' })
  r.onsuccess = () => resolve(r.result)
  r.onerror = () => reject(r.error)
})
async function run<T>(mode: IDBTransactionMode, action: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode), r = action(tx.objectStore(STORE))
      tx.oncomplete = () => resolve(r.result)
      tx.onerror = tx.onabort = () => reject(tx.error)
    })
  } finally { db.close() }
}

export const listPhotos = async (userId: string) =>
  (await run<Photo[]>('readonly', s => s.getAll())).filter(p => p.userId === userId).sort((a, b) => a.date.localeCompare(b.date))
export const deletePhoto = (id: string) => run('readwrite', s => s.delete(id))

/** Shrinks the picture first. Redrawing it also drops the location a phone stores inside. */
export async function savePhoto(userId: string, date: string, file: File): Promise<void> {
  const image = await createImageBitmap(file)
  const k = Math.min(1, 1200 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * k); canvas.height = Math.round(image.height * k)
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/jpeg', 0.85))
  if (!blob) throw new Error('No se pudo leer la imagen')
  await run('readwrite', s => s.put({ id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`, userId, date, blob } satisfies Photo))
}
