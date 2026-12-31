'use client'

import { useCallback, useEffect, useState } from 'react'
import { DeleteButton, box, longDate } from '@/components/spiritual/ui'
import { deletePhoto, listPhotos, savePhoto } from '@/lib/services/photos'
import { useAppStore } from '@/stores/app.store'
import { localDate } from '@/lib/utils/localDate'

interface Shown { id: string; date: string; url: string }

export function ProgressPhotos() {
  const userId = useAppStore(s => s.user?.id)
  const [photos, setPhotos] = useState<Shown[]>([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!userId) return
    try { setPhotos((await listPhotos(userId)).map(p => ({ id: p.id, date: p.date, url: URL.createObjectURL(p.blob) }))) }
    catch { setError('Este navegador no permite guardar fotos.') }
  }, [userId])
  // eslint-disable-next-line react-hooks/set-state-in-effect -- reads from IndexedDB, which is asynchronous
  useEffect(() => { void load() }, [load])
  useEffect(() => () => photos.forEach(p => URL.revokeObjectURL(p.url)), [photos])

  const add = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !userId) return
    setError('')
    try { await savePhoto(userId, localDate(), file); await load() } catch { setError('No se pudo guardar esa foto. Prueba con un JPG o PNG.') }
  }
  const shown = photos.length > 2 ? [photos[0], ...photos.slice(1).reverse()] : photos

  return (
    <section className={box}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-bold text-ink">Fotos (opcional)</h2>
        <label className="h-9 px-3 flex items-center rounded-lg text-sm font-semibold text-brand hover:bg-fill cursor-pointer focus-within:outline-2 focus-within:outline-brand">
          Agregar<input type="file" accept="image/*" className="sr-only" onChange={add} />
        </label>
      </div>
      <p className="text-sm text-muted mt-1">Se guardan solo en este navegador. No se suben a internet, y se pierden si borras sus datos.</p>
      {error && <p role="alert" className="text-sm text-danger mt-2">{error}</p>}
      {shown.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 mt-3">
          {shown.map((p, i) => (
            <li key={p.id}>
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob, nothing to optimize */}
              <img src={p.url} alt={`Progreso del ${longDate(p.date)}`} className="w-full aspect-[3/4] object-cover rounded-xl bg-fill" />
              <div className="flex items-center justify-between text-sm text-muted flex-wrap"><span>{i === 0 && shown.length > 1 ? 'Inicio: ' : ''}{longDate(p.date)}</span><DeleteButton label={`foto del ${longDate(p.date)}`} onDelete={async () => { await deletePhoto(p.id); await load() }} /></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
