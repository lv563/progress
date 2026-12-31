'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { stagger, fadeUp } from '@/lib/utils/motion'
import { Settings, User, Palette, LogOut, Crown, Flame, Star, Sun, Moon } from 'lucide-react'
import { GlassCard } from '@/components/ui/GlassCard'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { useAppStore } from '@/stores/app.store'
import { getLevelTitle, levelProgress } from '@/lib/utils/format'
import { resetAllStores } from '@/lib/utils/rehydrateStores'
import { setCurrentUserId } from '@/lib/utils/userStorage'
import { useStreak } from '@/lib/hooks/useStreak'
import { cn } from '@/lib/utils/cn'

const BADGE_DATA: Record<string, { name: string; icon: string; desc: string }> = {
  'fire-7':       { name: 'Semana de Fuego',    icon: '🔥', desc: '7 días consecutivos' },
  'iron-30':      { name: 'Voluntad de Hierro', icon: '⚙️', desc: '30 días consecutivos' },
  'early-bird':   { name: 'Madrugador',         icon: '🌅', desc: 'Completar antes de las 7am' },
  'deep-worker':  { name: 'Deep Worker',        icon: '🧠', desc: '100 pomodoros completados' },
}


export default function SettingsPage() {
  const { user, setUser, logout, theme, setTheme } = useAppStore()
  const streak = useStreak()
  const [name, setName] = useState(user?.name ?? '')
  const [saved, setSaved] = useState(false)
  const xpPct = user ? levelProgress(user.xp, user.level) : 0

  const handleSave = () => {
    if (user) setUser({ ...user, name })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleLogout = () => {
    setCurrentUserId(null)
    resetAllStores()
    logout()
    window.location.href = '/login'
  }

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-5 max-w-2xl mx-auto">
      <motion.div variants={fadeUp}>
        <h1 className="text-2xl font-bold text-ink flex items-center gap-2">
          <Settings size={24} className="text-muted" /> Configuración
        </h1>
      </motion.div>

      {/* Profile card */}
      <motion.div variants={fadeUp}>
        <GlassCard className="p-6" variant="elevated" animate={false}>
          <div className="flex items-center gap-5">
            <ProgressRing value={xpPct} size={72} strokeWidth={6} color="var(--brand)" animate={false}>
              <div className="w-12 h-12 rounded-full gradient-hero flex items-center justify-center text-xl font-bold text-white">
                {user?.name?.[0] ?? 'U'}
              </div>
            </ProgressRing>
            <div className="flex-1">
              <h2 className="text-xl font-bold text-ink">{user?.name}</h2>
              <p className="text-sm text-muted">{user?.email}</p>
              <div className="flex items-center gap-3 mt-2">
                <div className="flex items-center gap-1">
                  <Crown size={12} className="text-brand" />
                  <span className="text-xs text-brand">Lv.{user?.level} — {getLevelTitle(user?.level ?? 1)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Flame size={12} className="text-brand" />
                  <span className="text-xs text-brand">{streak}d racha</span>
                </div>
              </div>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Badges */}
      {!!user?.badges.length && (<motion.div variants={fadeUp}>
        <GlassCard className="p-5" animate={false}>
          <h3 className="font-semibold text-ink mb-4 flex items-center gap-2">
            <Star size={16} className="text-brand" /> Mis Badges ({user?.badges.length ?? 0})
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(user?.badges ?? []).map(b => {
              const bd = BADGE_DATA[b]
              if (!bd) return null
              return (
                <div key={b} className="flex flex-col items-center gap-2 p-3 bg-fill border border-line rounded-xl">
                  <span className="text-2xl">{bd.icon}</span>
                  <p className="text-xs font-semibold text-ink text-center">{bd.name}</p>
                  <p className="text-xs text-muted text-center">{bd.desc}</p>
                </div>
              )
            })}
          </div>
        </GlassCard>
      </motion.div>)}

      {/* Profile settings */}
      <motion.div variants={fadeUp}>
        <GlassCard className="p-5" animate={false}>
          <h3 className="font-semibold text-ink mb-4 flex items-center gap-2">
            <User size={16} className="text-muted" /> Perfil
          </h3>
          <div className="space-y-4">
            <Input label="Nombre completo" value={name} onChange={e => setName(e.target.value)} />
            <Input label="Email" value={user?.email ?? ''} disabled className="opacity-50" />
            <Button variant="glow" onClick={handleSave}>
              {saved ? '✓ Guardado' : 'Guardar cambios'}
            </Button>
          </div>
        </GlassCard>
      </motion.div>

      <motion.div variants={fadeUp}>
        <GlassCard className="p-5" animate={false}>
          <h3 className="font-semibold text-ink mb-4 flex items-center gap-2">
            <Palette size={16} className="text-muted" /> Apariencia
          </h3>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tema">
            {([['light', 'Claro', Sun], ['dark', 'Oscuro', Moon]] as const).map(([id, label, Icon]) => (
              <button key={id} role="radio" aria-checked={theme === id} onClick={() => setTheme(id)}
                className={cn('h-12 rounded-xl border flex items-center justify-center gap-2 text-sm font-semibold transition-colors',
                  theme === id ? 'border-brand bg-brand/10 text-brand' : 'border-line text-muted hover:bg-fill')}>
                <Icon size={16} /> {label}
              </button>
            ))}
          </div>
        </GlassCard>
      </motion.div>

      {/* Danger zone */}
      <motion.div variants={fadeUp}>
        <Button variant="danger" className="w-full" onClick={handleLogout}>
          <LogOut size={16} /> Cerrar sesión
        </Button>
      </motion.div>
    </motion.div>
  )
}
