'use client'

import { useEffect } from 'react'
import { useAppStore } from '@/stores/app.store'
import { useSyncStore } from '@/stores/sync.store'
import { pullFromCloud, pushToCloud, setPushListener } from '@/lib/utils/cloudSync'
import { adoptPulledProfile } from '@/lib/utils/profile'
import { rehydrateAllStores } from '@/lib/utils/rehydrateStores'

export function SyncProvider({ children }: { children: React.ReactNode }) {
  const user        = useAppStore(s => s.user)
  const { setStatus, setLastSync } = useSyncStore()

  useEffect(() => {
    const id = user?.id
    if (!id) return
    let retry: ReturnType<typeof setTimeout> | undefined

    // Read the cloud first, then upload what changed here. Tries again by itself if it fails.
    const sync = async () => {
      clearTimeout(retry)
      setStatus('syncing')
      try {
        if (await pullFromCloud(id)) { rehydrateAllStores(); adoptPulledProfile() }
        if (await pushToCloud(id)) return setLastSync(new Date().toISOString())
      } catch {}
      setStatus('error')
      retry = setTimeout(sync, 60_000)
    }

    sync()
    setPushListener(ok => ok ? setLastSync(new Date().toISOString()) : setStatus('error'))

    const onVisibility = () => {
      if (document.visibilityState === 'visible') sync()   // may have been used on another device
      else pushToCloud(id)   // phones close hidden tabs without warning
    }

    // Push immediately before tab closes
    const onBeforeUnload = () => {
      pushToCloud(id)
    }

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('beforeunload', onBeforeUnload)
    window.addEventListener('online', sync)
    return () => {
      clearTimeout(retry)
      window.removeEventListener('online', sync)
      setPushListener(null)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('beforeunload', onBeforeUnload)
    }
  }, [user?.id]) // eslint-disable-line

  return <>{children}</>
}
