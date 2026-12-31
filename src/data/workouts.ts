import type { Exercise, WorkoutType } from '@/types'

export interface Ex { name: string; sets: string }
export interface ExGroup { label: string; items: Ex[] }

export interface DayRoutine {
  day: number
  name: string
  emoji: string
  color: string
  type: WorkoutType
  muscles: string[]
  exerciseGroups: ExGroup[]
  cardio: string | null
  notes: string | null
  isRest: boolean
}

// ── Weekly routine ────────────────────────────────────────────────
/** Six days a week. Meant for someone who already trains without missing sessions. */
const FULL: DayRoutine[] = [
  {
    day: 0, name: 'Descanso', emoji: '😴', color: 'var(--muted)', type: 'custom',
    muscles: [], exerciseGroups: [], cardio: null,
    notes: 'Recuperación · el cuerpo crece en reposo', isRest: true,
  },
  {
    day: 1, name: 'Piernas A', emoji: '🦵', color: 'var(--brand)', type: 'legs',
    muscles: ['Femoral', 'Glúteos', 'Pantorrilla', 'Abdominales'],
    exerciseGroups: [
      {
        label: 'Femoral / Glúteos',
        items: [
          { name: 'Peso muerto rumano',             sets: '3×8-10' },
          { name: 'Curl femoral acostado o sentado', sets: '3×8-10' },
          { name: 'Hip thrust',                      sets: '3×8-10' },
          { name: 'Ejercicio glúteo/femoral extra',  sets: '3×8-10' },
        ],
      },
      {
        label: 'Pantorrilla',
        items: [
          { name: 'Elevación de pantorrillas', sets: '4×10-15' },
        ],
      },
      {
        label: 'Abdominales',
        items: [
          { name: '3 ejercicios a elección', sets: '3 series c/u' },
        ],
      },
    ],
    cardio: null, notes: null, isRest: false,
  },
  {
    day: 2, name: 'Pecho + Bíceps', emoji: '💪', color: 'var(--brand)', type: 'push',
    muscles: ['Pecho inclinado', 'Pecho plano', 'Bíceps'],
    exerciseGroups: [
      {
        label: 'Pecho',
        items: [
          { name: 'Press inclinado',    sets: '3×8-10'  },
          { name: 'Press plano',        sets: '3×8-10'  },
          { name: 'Aperturas o máquina', sets: '3×10-12' },
        ],
      },
      {
        label: 'Bíceps',
        items: [
          { name: 'Curl con barra',  sets: '3×8-10' },
          { name: 'Curl inclinado',  sets: '3×8-10' },
          { name: 'Curl martillo',   sets: '3×8-10' },
        ],
      },
    ],
    cardio: 'Cardio al finalizar',
    notes: 'Combinar press inclinado y plano · pecho se trabaja de nuevo el sábado', isRest: false,
  },
  {
    day: 3, name: 'Espalda + Tríceps', emoji: '🔙', color: 'var(--info)', type: 'pull',
    muscles: ['Espalda completa', 'Tríceps'],
    exerciseGroups: [
      {
        label: 'Espalda',
        items: [
          { name: 'Dominadas o jalón al pecho',      sets: '3×8-10'  },
          { name: 'Remo pesado',                     sets: '3×8-10'  },
          { name: 'Remo unilateral',                 sets: '3×8-10'  },
          { name: 'Jalón para dorsales',             sets: '3×8-10'  },
          { name: 'Face pull / espalda alta',        sets: '3×10-12' },
        ],
      },
      {
        label: 'Tríceps',
        items: [
          { name: 'Fondos o press cerrado',              sets: '3×8-10' },
          { name: 'Extensión de tríceps',               sets: '3×8-10' },
          { name: 'Extensión por encima de la cabeza',  sets: '3×8-10' },
        ],
      },
    ],
    cardio: 'Caminadora inclinada · velocidad 3.0',
    notes: null, isRest: false,
  },
  {
    day: 4, name: 'Piernas B + Cardio', emoji: '🦿', color: 'var(--warn)', type: 'lower',
    muscles: ['Cuádriceps', 'Abductores', 'Pantorrillas'],
    exerciseGroups: [
      {
        label: 'Cuádriceps',
        items: [
          { name: 'Sentadilla o hack squat',   sets: '3×8-10'  },
          { name: 'Prensa',                    sets: '3×8-10'  },
          { name: 'Extensión de cuádriceps',   sets: '3×10-12' },
          { name: 'Zancadas / Búlgaras',       sets: '3×8-10'  },
        ],
      },
      {
        label: 'Abductores',
        items: [
          { name: 'Abductores en máquina', sets: '3×10-15' },
        ],
      },
      {
        label: 'Pantorrilla',
        items: [
          { name: 'Elevación de pantorrillas', sets: '3×10-15' },
        ],
      },
    ],
    cardio: 'Escalera 15 min · Bicicleta ó Escalera 15 min',
    notes: 'Si el objetivo es ganar músculo, no alargar demasiado el cardio', isRest: false,
  },
  {
    day: 5, name: 'Hombros + Trapecio', emoji: '🏋️', color: 'var(--brand)', type: 'upper',
    muscles: ['Hombro delantero', 'Hombro lateral', 'Hombro posterior', 'Trapecio'],
    exerciseGroups: [
      {
        label: 'Hombro delantero',
        items: [
          { name: 'Press militar',    sets: '3×8-10'  },
          { name: 'Elevación frontal', sets: '3×10-12' },
        ],
      },
      {
        label: 'Hombro lateral',
        items: [
          { name: 'Elevaciones laterales',         sets: '3×10-12' },
          { name: 'Lateral en máquina o cable',    sets: '3×10-12' },
        ],
      },
      {
        label: 'Hombro posterior',
        items: [
          { name: 'Reverse fly',  sets: '3×10-12' },
          { name: 'Face pull',    sets: '3×10-12' },
        ],
      },
      {
        label: 'Trapecio',
        items: [
          { name: 'Encogimientos',  sets: '3×10-12' },
          { name: 'Remo vertical',  sets: '3×8-10'  },
        ],
      },
    ],
    cardio: null,
    notes: '6 ejercicios de hombro + 2 de trapecio · Sets de 8–10 reps', isRest: false,
  },
  {
    day: 6, name: 'Pecho + Antebrazo', emoji: '⚡', color: 'var(--warn)', type: 'push',
    muscles: ['Pecho inclinado', 'Antebrazo'],
    exerciseGroups: [
      {
        label: 'Pecho inclinado',
        items: [
          { name: 'Press inclinado con mancuernas', sets: '3×8-10'  },
          { name: 'Press inclinado en máquina',     sets: '3×8-10'  },
          { name: 'Aperturas inclinadas',           sets: '3×10-12' },
          { name: 'Ejercicio de bombeo al final',   sets: '3×10-12' },
        ],
      },
      {
        label: 'Antebrazo',
        items: [
          { name: 'Curl inverso',   sets: '3×10-12' },
          { name: 'Wrist curl',     sets: '3×12-15' },
          { name: "Farmer's carry", sets: '3 series' },
        ],
      },
    ],
    cardio: 'Escalera 10 min · Bicicleta 10 min · Elíptica 10 min',
    notes: null, isRest: false,
  },
]


const rest = (day: number): DayRoutine => ({
  day, name: 'Descanso', emoji: '😴', color: 'var(--muted)', type: 'custom', muscles: [], exerciseGroups: [],
  cardio: null, notes: 'Camina 20 o 30 minutos si te sientes bien', isRest: true,
})
const session = (day: number, name: string, type: WorkoutType, muscles: string[], items: [string, string][], notes: string | null = null): DayRoutine => ({
  day, name, emoji: '💪', color: 'var(--brand)', type, muscles, cardio: null, notes, isRest: false,
  exerciseGroups: [{ label: 'Ejercicios', items: items.map(([n, sets]) => ({ name: n, sets })) }],
})

const START_NOTE = 'Termina cada serie sintiendo que podías hacer 2 o 3 repeticiones más'
const START: DayRoutine[] = [
  rest(0),
  session(1, 'Cuerpo completo A', 'full-body', ['Piernas', 'Pecho', 'Espalda'], [['Prensa', '2×10-12'], ['Press plano', '2×10-12'], ['Jalón al pecho', '2×10-12'], ['Plancha (segundos)', '2×20-40']], START_NOTE),
  rest(2),
  session(3, 'Cuerpo completo B', 'full-body', ['Piernas', 'Hombros', 'Espalda'], [['Peso muerto rumano', '2×10-12'], ['Press militar', '2×10-12'], ['Remo sentado', '2×10-12'], ['Elevación de pantorrillas', '2×12-15']], START_NOTE),
  rest(4),
  session(5, 'Cuerpo completo C', 'full-body', ['Piernas', 'Pecho', 'Brazos'], [['Sentadilla con mancuerna', '2×10-12'], ['Press inclinado', '2×10-12'], ['Remo unilateral', '2×10-12'], ['Curl con mancuernas', '2×10-12'], ['Extensión de tríceps', '2×10-12']], START_NOTE),
  rest(6),
]
const BUILD: DayRoutine[] = [
  rest(0),
  session(1, 'Torso A', 'upper', ['Pecho', 'Espalda', 'Hombros'], [['Press plano', '3×8-10'], ['Remo sentado', '3×8-10'], ['Press militar', '3×8-10'], ['Jalón al pecho', '3×8-12'], ['Curl con mancuernas', '2×10-12']]),
  session(2, 'Pierna A', 'lower', ['Cuádriceps', 'Femoral', 'Pantorrilla'], [['Sentadilla con mancuerna', '3×8-10'], ['Peso muerto rumano', '3×8-10'], ['Extensión de cuádriceps', '2×10-12'], ['Elevación de pantorrillas', '3×10-15'], ['Plancha (segundos)', '2×30-60']]),
  rest(3),
  session(4, 'Torso B', 'upper', ['Espalda', 'Pecho', 'Brazos'], [['Press inclinado', '3×8-10'], ['Remo unilateral', '3×8-10'], ['Elevaciones laterales', '3×10-15'], ['Face pull', '2×12-15'], ['Extensión de tríceps', '2×10-12']]),
  session(5, 'Pierna B', 'lower', ['Glúteos', 'Femoral', 'Cuádriceps'], [['Prensa', '3×8-12'], ['Hip thrust', '3×8-10'], ['Curl femoral acostado o sentado', '3×10-12'], ['Elevación de pantorrillas', '3×10-15']]),
  rest(6),
]

export type RoutineLevel = 'inicio' | 'base' | 'completa'
export interface Level { id: RoutineLevel; label: string; days: number; who: string; routine: DayRoutine[] }

export const LEVELS: Level[] = [
  { id: 'inicio', label: 'Inicio', days: 3, who: 'Para empezar o volver después de un descanso. Unos 40 minutos.', routine: START },
  { id: 'base', label: 'Base', days: 4, who: 'Cuando ya cumples 3 días por semana durante un mes.', routine: BUILD },
  { id: 'completa', label: 'Completa', days: 6, who: 'Tu rutina de siempre. Exige dormir y comer bien.', routine: FULL },
]
export const levelOf = (id: RoutineLevel | undefined) => LEVELS.find(l => l.id === id) ?? LEVELS[2]

const LOWER = /prensa|sentadilla|peso muerto|hip thrust|femoral|cu[aá]driceps|gl[uú]teo|pantorrilla|zancada|abductor/i
export const isLower = (name: string) => LOWER.test(name)

/** "3×8-10" → 3 sets of 8 to 10. Free-form text falls back to 3 sets of 8 to 12. */
export function parseSets(text: string): { sets: number; min: number; max: number } {
  const m = /(\d+)×(\d+)(?:-(\d+))?/.exec(text)
  return m ? { sets: Number(m[1]), min: Number(m[2]), max: Number(m[3] ?? m[2]) } : { sets: 3, min: 8, max: 12 }
}

export const exerciseId = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const asExercise = (name: string): Exercise => ({ id: exerciseId(name), name, muscleGroups: [], category: 'compound', equipment: '' })
