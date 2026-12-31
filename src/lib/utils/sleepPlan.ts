/** One night, filed under the day of waking up. */
export interface SleepLog {
  date: string        // yyyy-MM-dd
  bed: string         // HH:mm
  wake: string        // HH:mm
  energy: 1 | 2 | 3 | 4 | 5
  phone: boolean      // used the phone in bed
}

export interface SleepPlan {
  startWake: string   // when they get up now
  goalWake: string
  hours: number       // sleep they aim for
  startDate: string   // yyyy-MM-dd
}

const STEP = 15          // minutes earlier each time
const HITS_TO_ADVANCE = 3
const MISSES_TO_EASE = 3
const GRACE = 10         // minutes late that still count
const FALL_ASLEEP = 15

export const toMinutes = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
export const toTime = (min: number) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}
export const clock = (t: string) => {
  const m = toMinutes(t), h = Math.floor(m / 60)
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`
}

export const hoursSlept = (l: Pick<SleepLog, 'bed' | 'wake'>) => ((toMinutes(l.wake) - toMinutes(l.bed) + 1440) % 1440) / 60

/**
 * Tomorrow's wake time. Three mornings on time move it 15 minutes earlier; three misses
 * in a row move it 15 minutes back, never later than where they started.
 */
export function wakeTarget(plan: SleepPlan, logs: SleepLog[]) {
  const start = toMinutes(plan.startWake)
  const goal = Math.min(start, toMinutes(plan.goalWake))
  let target = start, hits = 0, misses = 0
  for (const l of [...logs].sort((a, b) => a.date.localeCompare(b.date))) {
    if (l.date <= plan.startDate) continue   // the first target is for the morning after making the plan
    if (toMinutes(l.wake) <= target + GRACE) { hits++; misses = 0 } else { misses++; hits = 0 }
    if (hits === HITS_TO_ADVANCE) { target = Math.max(goal, target - STEP); hits = 0 }
    if (misses === MISSES_TO_EASE) { target = Math.min(start, target + STEP); misses = 0 }
  }
  return {
    wake: toTime(target),
    bed: toTime(target - plan.hours * 60 - FALL_ASLEEP),
    hits, needed: HITS_TO_ADVANCE,
    reached: target <= goal,
    pct: start === goal ? 100 : Math.round((start - target) / (start - goal) * 100),
  }
}

export function sleepSummary(logs: SleepLog[], from: string) {
  const recent = logs.filter(l => l.date >= from)
  if (!recent.length) return null
  const avg = (f: (l: SleepLog) => number) => recent.reduce((a, l) => a + f(l), 0) / recent.length
  const phone = recent.filter(l => l.phone), noPhone = recent.filter(l => !l.phone)
  const energy = (ls: SleepLog[]) => ls.length >= 3 ? ls.reduce((a, l) => a + l.energy, 0) / ls.length : null
  return { nights: recent.length, hours: avg(hoursSlept), energy: avg(l => l.energy), phoneNights: phone.length, energyPhone: energy(phone), energyNoPhone: energy(noPhone) }
}
