'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Bar, Field } from '@/components/ui/Field'
import { DeleteButton, box, field } from '@/components/spiritual/ui'
import { FOOD_DB, usePhysicalStore, type ActivityLevel, type MealType, type PhysicalGoal, type Sex } from '@/stores/physical.store'
import { localDate } from '@/lib/utils/localDate'

const MEALS: [MealType, string][] = [['breakfast', 'Desayuno'], ['lunch', 'Almuerzo'], ['dinner', 'Cena'], ['snack', 'Merienda']]
const GOALS: [PhysicalGoal, string][] = [['muscle', 'Ganar músculo'], ['fat_loss', 'Perder grasa'], ['maintenance', 'Mantenerme']]
const ACTIVITY: [ActivityLevel, string][] = [['sedentary', 'Sentado casi todo el día'], ['light', 'Entreno 1 a 3 días'], ['moderate', 'Entreno 3 a 5 días'], ['active', 'Entreno 6 o más días'], ['very_active', 'Trabajo físico y entreno']]
const r1 = (n: number) => Math.round(n * 10) / 10

function ProfileForm({ onDone }: { onDone: () => void }) {
  const { userProfile: p, updateUserProfile, addMeasurement, measurements } = usePhysicalStore()
  const known = measurements.find(m => m.weight)?.weight ?? p.weight
  const [f, setF] = useState({ weight: known ? String(known) : '', height: p.height ? String(p.height) : '', age: p.age ? String(p.age) : '', sex: p.sex, activityLevel: p.activityLevel, goal: p.goal })
  const set = (u: Partial<typeof f>) => setF(s => ({ ...s, ...u }))
  const save = (e: React.FormEvent) => {
    e.preventDefault()
    const weight = Number(f.weight)
    updateUserProfile({ weight, height: Number(f.height), age: Number(f.age), sex: f.sex, activityLevel: f.activityLevel, goal: f.goal })
    if (weight !== known) addMeasurement({ date: localDate(), weight })
    onDone()
  }
  return (
    <form onSubmit={save} className={`${box} space-y-3`}>
      <h2 className="font-bold text-ink">Tus datos</h2>
      <p className="text-sm text-muted">Sirven para calcular cuánto comer. Es un punto de partida: ajústalo según tu peso cada dos semanas.</p>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Peso (kg)"><input required type="number" inputMode="decimal" min={30} max={300} step={0.1} className={field} value={f.weight} onChange={e => set({ weight: e.target.value })} /></Field>
        <Field label="Altura (cm)"><input required type="number" inputMode="numeric" min={120} max={230} className={field} value={f.height} onChange={e => set({ height: e.target.value })} /></Field>
        <Field label="Edad"><input required type="number" inputMode="numeric" min={18} max={100} className={field} value={f.age} onChange={e => set({ age: e.target.value })} /></Field>
      </div>
      <Field label="Meta"><select className={field} value={f.goal} onChange={e => set({ goal: e.target.value as PhysicalGoal })}>{GOALS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
      <Field label="Actividad"><select className={field} value={f.activityLevel} onChange={e => set({ activityLevel: e.target.value as ActivityLevel })}>{ACTIVITY.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
      <Field label="Sexo (cambia el cálculo de calorías)"><select className={field} value={f.sex} onChange={e => set({ sex: e.target.value as Sex })}><option value="male">Hombre</option><option value="female">Mujer</option></select></Field>
      <Button type="submit" className="w-full">Calcular</Button>
    </form>
  )
}

export function FoodTab() {
  const store = usePhysicalStore()
  const { userProfile, addMealItem, removeMealItem } = store
  const [editing, setEditing] = useState(false)
  const [meal, setMeal] = useState<MealType>('lunch')
  const [foodId, setFoodId] = useState('')
  const [query, setQuery] = useState('')
  const [amount, setAmount] = useState('')
  const ready = !!(userProfile.height && userProfile.age)
  if (!ready || editing) return <ProfileForm onDone={() => setEditing(false)} />

  const target = store.getDailyTargets(), eaten = store.getTodayMacros(), logs = store.getTodayMealLogs()
  const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const matches = query && !foodId ? FOOD_DB.filter(f => plain(f.name).includes(plain(query))).slice(0, 6) : []
  const food = FOOD_DB.find(f => f.id === foodId)

  const add = (e: React.FormEvent) => {
    e.preventDefault()
    const q = Number(amount)
    if (!food || !(q > 0)) return
    const k = q / food.per
    addMealItem(meal, { name: food.name, quantity: q, unit: food.unit, calories: Math.round(food.cal * k), protein: r1(food.pro * k), carbs: r1(food.car * k), fats: r1(food.fat * k), fiber: r1(food.fib * k) })
    setFoodId(''); setQuery(''); setAmount('')
  }

  return (
    <div className="space-y-4">
      <section className={box}>
        <div className="flex items-center justify-between"><h2 className="font-bold text-ink">Hoy</h2><Button size="sm" variant="ghost" onClick={() => setEditing(true)}>Mis datos</Button></div>
        <div className="space-y-3 mt-2">
          {([['Proteína', eaten.protein, target.protein, 'g'], ['Calorías', eaten.calories, target.calories, ''], ['Fibra', eaten.fiber, target.fiber, 'g']] as const).map(([label, v, t, u]) => (
            <div key={label}>
              <p className="flex justify-between text-sm mb-1"><span className="text-ink-2">{label}</span><span className="text-muted tabular-nums">{Math.round(v)} de {t} {u}</span></p>
              <Bar pct={Math.min(100, Math.round(v / t * 100))} label={label} />
            </div>
          ))}
        </div>
      </section>

      <form onSubmit={add} className={`${box} space-y-3`}>
        <h2 className="font-bold text-ink">Agregar comida</h2>
        <Field label="Comida"><select className={field} value={meal} onChange={e => setMeal(e.target.value as MealType)}>{MEALS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        <div>
          <Field label="Alimento"><input className={field} autoComplete="off" placeholder="Arroz, pollo, mangú…" value={query} onChange={e => { setQuery(e.target.value); setFoodId('') }} /></Field>
          {matches.length > 0 && <ul className="mt-1 rounded-xl border border-line overflow-hidden">{matches.map(m => (
            <li key={m.id}><button type="button" onClick={() => { setFoodId(m.id); setQuery(m.name); setAmount(String(m.per)) }} className="w-full px-3 py-2.5 text-left text-sm text-ink hover:bg-fill">{m.name} <span className="text-muted">{m.pro} g de proteína por {m.per} {m.unit}</span></button></li>
          ))}</ul>}
          {query && !foodId && !matches.length && <p className="text-sm text-muted mt-1">No está en la lista. Prueba con uno parecido.</p>}
        </div>
        {food && <Field label={`Cantidad (${food.unit})`}><input className={field} required type="number" inputMode="decimal" min={0} max={5000} step="any" value={amount} onChange={e => setAmount(e.target.value)} /></Field>}
        <Button type="submit" disabled={!food}>Agregar</Button>
      </form>

      {MEALS.map(([k, label]) => {
        const log = logs.find(l => l.mealType === k)
        return log && (
          <section key={k} className={box}>
            <h2 className="font-bold text-ink">{label}</h2>
            <ul className="mt-1">{log.items.map(i => (
              <li key={i.id} className="flex items-center gap-2 border-t border-line first:border-0 py-1">
                <span className="flex-1 min-w-0 text-sm text-ink">{i.name} <span className="text-muted">{i.quantity} {i.unit}, {i.protein} g de proteína</span></span>
                <DeleteButton label={i.name} onDelete={() => removeMealItem(log.id, i.id)} />
              </li>
            ))}</ul>
          </section>
        )
      })}
    </div>
  )
}
