'use client'

import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { stagger, fadeUp } from '@/lib/utils/motion'
import { Plus, Trash2, Check, Flame, Edit2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useSpiritualStore } from '@/stores/spiritual.store'
import type { FastType } from '@/stores/spiritual.store'
import { cn } from '@/lib/utils/cn'
import { localDate, parseDay } from '@/lib/utils/localDate'
import { PrayerRequests } from '@/components/spiritual/PrayerRequests'
import { Verses } from '@/components/spiritual/Verses'
import { Journal } from '@/components/spiritual/Journal'
import { format, eachDayOfInterval, subDays, addDays, differenceInDays } from 'date-fns'
import { es } from 'date-fns/locale'

const FAST_TYPES: { id: FastType; icon: string; label: string; desc: string }[] = [
  { id: 'daniel',    icon: '🥦', label: 'Ayuno de Daniel', desc: 'Solo vegetales y agua' },
  { id: 'una-comida', icon: '🍽️', label: 'Una sola comida', desc: 'Una comida al día' },
  { id: 'redes',     icon: '📵', label: 'Redes sociales',  desc: 'Sin apps ni redes' },
]

const FAST_DURATIONS = [1, 3, 7, 21, 40]

type Tab = 'devocional' | 'oracion' | 'diario' | 'versiculos' | 'ayuno'

const TABS: [Tab, string][] = [
  ['devocional', '📖 Devocional'], ['oracion', '🤲 Oración'], ['diario', '✍️ Diario'], ['versiculos', '⭐ Versículos'], ['ayuno', '✨ Ayuno'],
]

const DAY_LABELS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

export default function SpiritualPage() {
  return <Suspense><SpiritualTabs /></Suspense>
}

function SpiritualTabs() {
  const wanted = useSearchParams().get('tab')
  const {
    devotionals, prayerLogs, fasts,
    markDevotional, unmarkDevotional,
    addPrayer, setPrayerCount,
    addFast, completeFast, deleteFast, updateFastPurpose,
    getTodayDevotion, getTodayPrayers, getDevotionalStreak, getPrayerStreak, getThisWeekFast,
  } = useSpiritualStore()

  const [tab, setTab] = useState<Tab>(TABS.find(([id]) => id === wanted)?.[0] ?? 'devocional')
  const [devNotes, setDevNotes] = useState('')
  const [fastModal, setFastModal] = useState(false)
  const [fastType, setFastType]   = useState<FastType>('una-comida')
  const [fastDays, setFastDays]   = useState(1)
  const [fastPurpose, setFastPurpose] = useState('')
  const [editFast, setEditFast] = useState<string | null>(null)
  const [editPurpose, setEditPurpose] = useState('')

  const today = format(new Date(), 'yyyy-MM-dd')
  const todayDevotion = getTodayDevotion()
  const todayPrayers = getTodayPrayers()
  const devStreak = getDevotionalStreak()
  const prayStreak = getPrayerStreak()
  const thisWeekFast = getThisWeekFast()

  const last14 = eachDayOfInterval({ start: subDays(new Date(), 13), end: new Date() })

  const handleMarkDevotional = () => {
    markDevotional(today, devNotes || undefined)
    setDevNotes('')
  }

  const handleAddFast = () => {
    if (!fastPurpose.trim()) return
    const today = new Date()
    // With a time it is read as a local day; a bare date is read as UTC and shows the day before
    const startDate = `${localDate(today)}T00:00:00`
    addFast(startDate, today.getDay(), fastPurpose.trim(), fastType, fastDays)
    setFastModal(false)
    setFastPurpose('')
    setFastType('una-comida')
    setFastDays(1)
  }

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-5 max-w-2xl mx-auto">

      {/* Header */}
      <motion.div variants={fadeUp} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink flex items-center gap-2">
            <span className="text-2xl">🙏</span> Espiritual
          </h1>
          <p className="text-muted text-sm mt-0.5 flex items-center gap-3">
            {devStreak > 0 && <span className="flex items-center gap-1 text-brand"><Flame size={12} />{devStreak}d devoción</span>}
            {prayStreak > 0 && <span className="flex items-center gap-1 text-warn"><Flame size={12} />{prayStreak}d oración</span>}
          </p>
        </div>
      </motion.div>

      {/* Tabs */}
      <motion.div variants={fadeUp} className="flex gap-1 p-1 rounded-xl bg-fill border border-line w-fit max-w-full overflow-x-auto [scrollbar-width:none]">
        {TABS.map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={cn(
              'shrink-0 px-3 py-2 rounded-lg text-sm font-medium transition-all',
              tab === id ? 'bg-card text-brand shadow-sm' : 'text-muted hover:text-ink-2'
            )}>
            {label}
          </button>
        ))}
      </motion.div>

      <AnimatePresence mode="wait">

        {/* ══ DEVOCIONAL ══ */}
        {tab === 'devocional' && (
          <motion.div key="dev" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-4">

            {/* Today's devotional */}
            <div className={cn(
              'p-5 rounded-2xl border transition-all',
              todayDevotion?.completed
                ? 'border-brand/30 bg-brand/10'
                : 'border-line bg-fill'
            )}>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm font-bold text-ink">Devocional de hoy</p>
                  <p className="text-xs text-muted first-letter:uppercase mt-0.5">{format(new Date(), "EEEE d 'de' MMMM", { locale: es })}</p>
                </div>
                {devStreak > 0 && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand/10 border border-brand/30">
                    <Flame size={13} className="text-brand" />
                    <span className="text-xs font-bold text-brand">{devStreak} días</span>
                  </div>
                )}
              </div>

              {todayDevotion?.completed ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-brand/15">
                    <div className="w-8 h-8 rounded-full bg-brand/20 flex items-center justify-center">
                      <Check size={16} className="text-brand" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-brand">¡Completado hoy!</p>
                      {todayDevotion.notes && <p className="text-xs text-muted mt-0.5">{todayDevotion.notes}</p>}
                    </div>
                  </div>
                  <button onClick={() => unmarkDevotional(today)} className="text-xs text-muted hover:text-muted transition-colors">
                    Desmarcar
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <textarea
                    value={devNotes}
                    onChange={e => setDevNotes(e.target.value)}
                    placeholder="Reflexión del día (opcional)..."
                    rows={3}
                    className="w-full rounded-xl bg-card border border-line text-sm text-ink placeholder-muted px-3 py-2.5 focus:outline-none focus:border-brand/30 resize-none transition-colors"
                  />
                  <Button variant="glow" className="w-full" onClick={handleMarkDevotional}>
                    <Check size={14} /> Marcar devocional completado
                  </Button>
                </div>
              )}
            </div>

            {/* 14-day history */}
            <div className="p-4 rounded-2xl border border-line bg-card">
              <p className="text-xs text-muted font-medium mb-3">Últimos 14 días</p>
              <div className="grid grid-cols-7 gap-1.5">
                {last14.map(day => {
                  const key = format(day, 'yyyy-MM-dd')
                  const log = devotionals.find(d => d.date === key)
                  const isToday = key === today
                  return (
                    <div key={key} className={cn(
                      'flex flex-col items-center gap-1 p-1.5 rounded-xl border',
                      isToday ? 'border-brand/30' : 'border-line'
                    )}>
                      <span className="text-xs text-muted">{format(day, 'EEE', { locale: es }).slice(0, 2)}</span>
                      <span className="text-xs font-bold text-muted">{format(day, 'd')}</span>
                      <div className={cn(
                        'w-5 h-5 rounded-md flex items-center justify-center',
                        log?.completed ? 'bg-brand/15' : 'bg-fill'
                      )}>
                        {log?.completed
                          ? <Check size={10} className="text-brand" />
                          : <span className="text-ink-2 text-xs">—</span>}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <button onClick={() => setTab('diario')} className="w-full py-2 text-sm font-medium text-muted underline">
              Ver mis reflexiones en el diario
            </button>
          </motion.div>
        )}

        {/* ══ ORACIÓN ══ */}
        {tab === 'oracion' && (
          <motion.div key="pray" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-4">

            {/* Today counter */}
            <div className="p-6 rounded-2xl border border-warn/30 bg-warn/10 flex flex-col items-center gap-4">
              <p className="text-xs text-muted ">Oraciones de hoy</p>
              <motion.p
                key={todayPrayers}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-7xl font-bold text-ink tabular-nums"
              >
                {todayPrayers}
              </motion.p>
              <div className="flex gap-3">
                <motion.button
                  onClick={() => addPrayer(today)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.93 }}
                  className="flex items-center gap-2 px-8 py-3 rounded-2xl font-bold text-sm text-ink"
                >
                  🤲 +1 Oración
                </motion.button>
                {todayPrayers > 0 && (
                  <button aria-label="Restar una oración"
                    onClick={() => setPrayerCount(today, Math.max(0, todayPrayers - 1))}
                    className="px-4 py-3 rounded-2xl text-muted hover:text-ink-2 bg-card border border-line text-sm transition-all"
                  >
                    −
                  </button>
                )}
              </div>
              {prayStreak > 0 && (
                <div className="flex items-center gap-1.5 text-warn">
                  <Flame size={14} /> <span className="text-sm font-bold">{prayStreak} días seguidos</span>
                </div>
              )}
            </div>

            <PrayerRequests />

            {/* 14-day prayer history */}
            <div className="p-4 rounded-2xl border border-line bg-card">
              <p className="text-xs text-muted font-medium mb-3">Últimos 14 días</p>
              <div className="grid grid-cols-7 gap-1.5">
                {last14.map(day => {
                  const key = format(day, 'yyyy-MM-dd')
                  const log = prayerLogs.find(p => p.date === key)
                  const isToday = key === today
                  const count = log?.count ?? 0
                  return (
                    <div key={key} className={cn(
                      'flex flex-col items-center gap-1 p-1.5 rounded-xl border',
                      isToday ? 'border-warn/30' : 'border-line'
                    )}>
                      <span className="text-xs text-muted">{format(day, 'EEE', { locale: es }).slice(0, 2)}</span>
                      <span className="text-xs font-bold text-muted">{format(day, 'd')}</span>
                      <div className={cn(
                        'w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold',
                        count > 0 ? 'bg-warn/15 text-warn' : 'bg-fill text-ink-2'
                      )}>
                        {count > 0 ? count : '—'}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </motion.div>
        )}

        {tab === 'diario' && (
          <motion.div key="journal" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-4">
            <Journal />
          </motion.div>
        )}

        {tab === 'versiculos' && (
          <motion.div key="verses" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-4">
            <Verses />
          </motion.div>
        )}

        {/* ══ AYUNO ══ */}
        {tab === 'ayuno' && (
          <motion.div key="fast" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-4">

            {/* This week's fast */}
            <div className={cn(
              'p-5 rounded-2xl border transition-all',
              thisWeekFast
                ? thisWeekFast.completed ? 'border-brand/30 bg-brand/10' : 'border-info/30 bg-info/10'
                : 'border-dashed border-line'
            )}>
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-bold text-ink">Ayuno de esta semana</p>
                {!thisWeekFast && (
                  <Button size="sm" variant="glow" onClick={() => setFastModal(true)}>
                    <Plus size={14} /> Programar
                  </Button>
                )}
              </div>

              {thisWeekFast ? (() => {
                const tinfo = FAST_TYPES.find(t => t.id === thisWeekFast.type) ?? FAST_TYPES[1]
                const days  = thisWeekFast.days ?? 1
                const start = parseDay(thisWeekFast.weekDate)
                const end   = addDays(start, days - 1)
                const today2 = new Date(); today2.setHours(0,0,0,0)
                const daysLeft = Math.max(0, differenceInDays(end, today2) + 1)
                const isActive = today2 >= start && today2 <= end
                return (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      'w-11 h-11 rounded-xl flex items-center justify-center text-2xl shrink-0',
                      thisWeekFast.completed ? 'bg-brand/15' : 'bg-info/15'
                    )}>
                      {tinfo.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className={cn('text-sm font-semibold', thisWeekFast.completed ? 'text-brand' : 'text-ink')}>
                          {tinfo.label}
                        </p>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-info/15 text-info font-medium">
                          {days === 1 ? '1 día' : `${days} días`}
                        </span>
                        {thisWeekFast.completed && <span className="text-xs text-brand font-medium">✓ Completado</span>}
                        {isActive && !thisWeekFast.completed && daysLeft > 0 && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-warn/15 text-warn font-medium">
                            {daysLeft === 1 ? 'Último día' : `${daysLeft} días restantes`}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted mt-0.5">
                        {format(start, "d MMM", { locale: es })}
                        {days > 1 && ` → ${format(end, "d MMM", { locale: es })}`}
                      </p>
                    </div>
                    {!thisWeekFast.completed && (
                      <Button size="sm" variant="glow" onClick={() => completeFast(thisWeekFast.id)}>
                        <Check size={13} /> Completar
                      </Button>
                    )}
                  </div>

                  {/* Purpose */}
                  {editFast === thisWeekFast.id ? (
                    <div className="flex gap-2">
                      <input
                        autoFocus
                        value={editPurpose}
                        onChange={e => setEditPurpose(e.target.value)}
                        className="flex-1 h-8 rounded-lg bg-card border border-info/30 text-sm text-ink px-3 focus:outline-none"
                        onKeyDown={e => {
                          if (e.key === 'Enter') { updateFastPurpose(thisWeekFast.id, editPurpose); setEditFast(null) }
                          if (e.key === 'Escape') setEditFast(null)
                        }}
                      />
                      <Button aria-label="Editar" size="sm" variant="glow" onClick={() => { updateFastPurpose(thisWeekFast.id, editPurpose); setEditFast(null) }}>
                        <Check size={13} />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2 p-3 rounded-xl bg-card border border-line">
                      <p className="text-xs text-muted flex-1 leading-relaxed">
                        <span className="text-muted text-xs block mb-1">Propósito</span>
                        {thisWeekFast.purpose}
                      </p>
                      <button aria-label="Editar" onClick={() => { setEditFast(thisWeekFast.id); setEditPurpose(thisWeekFast.purpose) }}
                        className="text-muted hover:text-muted transition-colors shrink-0">
                        <Edit2 size={12} />
                      </button>
                    </div>
                  )}

                  <button onClick={() => deleteFast(thisWeekFast.id)} className="text-xs text-muted hover:text-danger transition-colors flex items-center gap-1">
                    <Trash2 size={11} /> Eliminar
                  </button>
                </div>
                )})() : (
                <div className="text-center py-4">
                  <p className="text-4xl mb-2">✨</p>
                  <p className="text-sm text-muted">No hay ayuno programado esta semana</p>
                  <p className="text-xs text-muted mt-1">Programa uno con un propósito específico</p>
                </div>
              )}
            </div>

            {/* Past fasts */}
            {fasts.filter(f => f.completed).length > 0 && (
              <div>
                <p className="text-xs text-muted font-medium mb-2">Ayunos completados</p>
                <div className="space-y-2">
                  {fasts.filter(f => f.completed).slice(-5).reverse().map(f => {
                    const ti = FAST_TYPES.find(t => t.id === f.type) ?? FAST_TYPES[1]
                    return (
                      <div key={f.id} className="flex items-center gap-3 p-3 rounded-xl border border-line bg-fill">
                        <span className="text-base shrink-0">{ti.icon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-xs text-muted truncate">{f.purpose}</p>
                            {(f.days ?? 1) > 1 && <span className="text-xs text-info shrink-0">{f.days}d</span>}
                          </div>
                          <p className="text-xs text-muted">{ti.label} · {format(parseDay(f.weekDate), "d 'de' MMM", { locale: es })}</p>
                        </div>
                        <Check size={13} className="text-brand shrink-0" />
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add fast modal */}
      <Modal open={fastModal} onClose={() => setFastModal(false)} title="Programar Ayuno">
        <div className="space-y-5">

          {/* Type */}
          <div>
            <label className="text-xs text-muted font-medium block mb-2.5">Tipo de ayuno</label>
            <div className="grid grid-cols-3 gap-2">
              {FAST_TYPES.map(t => (
                <button key={t.id} onClick={() => setFastType(t.id)}
                  className={cn(
                    'p-3 rounded-2xl border text-center transition-all flex flex-col items-center gap-1.5',
                    fastType === t.id
                      ? 'border-info/30 bg-info/10'
                      : 'border-line bg-fill hover:bg-fill'
                  )}>
                  <span className="text-2xl">{t.icon}</span>
                  <p className={cn('text-xs font-semibold leading-tight', fastType === t.id ? 'text-info' : 'text-ink-2')}>{t.label}</p>
                  <p className="text-xs text-muted leading-tight">{t.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Duration */}
          <div>
            <label className="text-xs text-muted font-medium block mb-2.5">Duración</label>
            <div className="flex gap-2 flex-wrap">
              {FAST_DURATIONS.map(d => (
                <button key={d} onClick={() => setFastDays(d)}
                  className={cn(
                    'px-4 py-2 rounded-xl text-sm font-medium border transition-all',
                    fastDays === d
                      ? 'bg-info/15 border-info/30 text-info'
                      : 'border-line bg-fill text-muted hover:text-ink-2'
                  )}>
                  {d === 1 ? '1 día' : `${d} días`}
                </button>
              ))}
            </div>
            {fastDays > 1 && (
              <p className="text-xs text-muted mt-2">
                Termina el {format(addDays(new Date(), fastDays - 1), "EEEE d 'de' MMMM", { locale: es })}
              </p>
            )}
          </div>

          {/* Purpose */}
          <div>
            <label className="text-xs text-muted font-medium block mb-2.5">Propósito</label>
            <textarea
              autoFocus
              value={fastPurpose}
              onChange={e => setFastPurpose(e.target.value)}
              placeholder="Por sanidad, por dirección, intercesión por..."
              rows={3}
              className="w-full rounded-xl bg-fill border border-line text-sm text-ink placeholder-muted px-3 py-2.5 focus:outline-none focus:border-info/30 resize-none transition-colors"
            />
          </div>

          <div className="flex gap-3 justify-end pt-1">
            <Button variant="ghost" onClick={() => setFastModal(false)}>Cancelar</Button>
            <Button variant="glow" disabled={!fastPurpose.trim()} onClick={handleAddFast}>
              <Check size={14} /> Programar
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  )
}
