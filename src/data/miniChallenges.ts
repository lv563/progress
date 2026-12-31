import type { AreaId } from '@/lib/utils/yearProgress'

export type Cadence = 'daily' | 'weekly' | 'monthly'

export interface MiniChallenge {
  id: string
  cadence: Cadence
  area: AreaId
  level: 1 | 2 | 3
  text: string
  /** Completing it also records the activity in its module */
  action?: 'workout' | 'bible' | 'prayer'
}

type Row = [area: AreaId, level: 1 | 2 | 3, id: string, text: string, action?: MiniChallenge['action']]
const make = (cadence: Cadence, rows: Row[]): MiniChallenge[] =>
  rows.map(([area, level, id, text, action]) => ({ id, cadence, area, level, text, action }))

// Ids are saved in the user's history: never reuse or rename them.
export const MINI_CHALLENGES: MiniChallenge[] = [
  ...make('daily', [
    ['physical', 1, 'd-fis-1', 'Camina 15 minutos'],
    ['physical', 1, 'd-fis-2', 'Haz 3 series cómodas de flexiones o sentadillas'],
    ['physical', 2, 'd-fis-3', 'Completa tu entrenamiento de hoy', 'workout'],
    ['physical', 3, 'd-fis-4', 'Entrena y supera una repetición o un peso anterior', 'workout'],
    ['spiritual', 1, 'd-esp-1', 'Escribe tres cosas por las que estás agradecido'],
    ['spiritual', 1, 'd-esp-2', 'Lee un capítulo de Génesis', 'bible'],
    ['spiritual', 2, 'd-esp-3', 'Dedica 15 minutos a la oración', 'prayer'],
    ['spiritual', 3, 'd-esp-4', 'Lee un pasaje y escribe cómo lo aplicarás hoy', 'bible'],
    ['professional', 1, 'd-pro-1', 'Resuelve un ejercicio corto de JavaScript'],
    ['professional', 1, 'd-pro-2', 'Aprende 5 palabras de inglés técnico'],
    ['professional', 2, 'd-pro-3', 'Escribe 3 consultas SQL con JOIN'],
    ['professional', 2, 'd-pro-4', 'Construye un componente pequeño en React'],
    ['professional', 3, 'd-pro-5', 'Crea un endpoint con validación y manejo de errores'],
    ['routine', 1, 'd-rut-1', 'Ordena un solo cajón o una repisa'],
    ['routine', 1, 'd-rut-2', 'Deja tu escritorio vacío al terminar el día'],
    ['routine', 2, 'd-rut-3', 'Separa 5 prendas que ya no usas'],
    ['habits', 1, 'd-hab-1', 'Pasa la primera media hora del día sin redes'],
    ['habits', 1, 'd-hab-2', 'Lee 10 páginas de un libro'],
    ['habits', 2, 'd-hab-3', 'Deja el celular fuera de la cama esta noche'],
    ['tasks', 1, 'd-tar-1', 'Cierra un pendiente que tome menos de 15 minutos'],
    ['tasks', 2, 'd-tar-2', 'Avanza 30 minutos en tu pendiente más viejo'],
    ['finance', 1, 'd-fin-1', 'Anota todos los gastos de hoy'],
    ['finance', 2, 'd-fin-2', 'Pasa el día sin compras innecesarias'],
    ['business', 1, 'd-neg-1', 'Escribe una idea de negocio o de contenido'],
    ['business', 2, 'd-neg-2', 'Trabaja 30 minutos sin pausa en un proyecto'],
    ['business', 3, 'd-neg-3', 'Escribe a un posible cliente'],
  ]),
  ...make('weekly', [
    ['physical', 1, 's-fis-1', 'Entrena 2 días esta semana'],
    ['physical', 2, 's-fis-2', 'Entrena 3 días y registra tus pesos'],
    ['physical', 3, 's-fis-3', 'Completa todos los entrenos programados'],
    ['spiritual', 1, 's-esp-1', 'Memoriza un versículo'],
    ['spiritual', 2, 's-esp-2', 'Estudia un personaje bíblico'],
    ['spiritual', 3, 's-esp-3', 'Prepara una reflexión para Casa de Paz'],
    ['professional', 1, 's-pro-1', 'Estudia programación 3 días de 30 minutos'],
    ['professional', 2, 's-pro-2', 'Termina una función completa de un proyecto'],
    ['professional', 3, 's-pro-3', 'Construye una API pequeña de principio a fin'],
    ['routine', 1, 's-rut-1', 'Organiza una zona de tu habitación'],
    ['habits', 1, 's-hab-1', 'Acuéstate a la misma hora 4 noches'],
    ['tasks', 1, 's-tar-1', 'Cierra 3 pendientes'],
    ['finance', 1, 's-fin-1', 'Revisa en qué gastaste y elige un gasto para recortar'],
    ['finance', 2, 's-fin-2', 'Separa una cantidad fija para deuda o ahorro'],
    ['business', 1, 's-neg-1', 'Publica un contenido de tu marca'],
    ['business', 2, 's-neg-2', 'Muestra un avance a alguien y pide su opinión'],
  ]),
  ...make('monthly', [
    ['physical', 1, 'm-fis-1', 'Registra peso y medidas al inicio y al final del mes'],
    ['physical', 2, 'm-fis-2', 'Completa 12 entrenos en el mes'],
    ['spiritual', 1, 'm-esp-1', 'Termina un libro corto de la Biblia'],
    ['spiritual', 2, 'm-esp-2', 'Estudia un tema doctrinal y escribe un resumen'],
    ['professional', 1, 'm-pro-1', 'Termina un proyecto pequeño y súbelo a GitHub'],
    ['professional', 2, 'm-pro-2', 'Construye un proyecto con API y base de datos'],
    ['habits', 1, 'm-hab-1', 'Termina un libro'],
    ['routine', 1, 'm-rut-1', 'Deja tu habitación organizada por completo'],
    ['tasks', 1, 'm-tar-1', 'Cierra o descarta tus 5 pendientes más viejos'],
    ['finance', 1, 'm-fin-1', 'Cumple el pago mensual de tu plan de deudas'],
    ['business', 1, 'm-neg-1', 'Lleva un proyecto hasta su entrega'],
  ]),
]

/** Where to write or do a challenge, when the app has a place for it */
export const CHALLENGE_LINKS: Record<string, string> = {
  'd-esp-1': '/dashboard/spiritual?tab=diario',
  'd-esp-3': '/dashboard/spiritual?tab=oracion',
  'd-esp-4': '/dashboard/spiritual?tab=diario',
  's-esp-1': '/dashboard/spiritual?tab=versiculos',
  's-esp-2': '/dashboard/biblical',
  's-esp-3': '/dashboard/spiritual?tab=diario',
  'm-esp-2': '/dashboard/spiritual?tab=diario',
}

export const challengeById = new Map(MINI_CHALLENGES.map(c => [c.id, c]))
