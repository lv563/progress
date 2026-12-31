import type { AreaId } from '@/lib/utils/yearProgress'
import type { DailyCheckItem } from '@/stores/planner.store'

export const PLAN_YEAR = 2027

export interface MonthObjective {
  id: string
  month: number      // 1-12
  text: string
  area: AreaId
  done: boolean
  doneAt?: string
}

export const DEFAULT_THEMES: Record<number, string> = {
  1: 'Recuperar el control', 2: 'Construir disciplina', 3: 'Desarrollo personal',
  4: 'Consolidar hábitos', 5: 'Consolidar proyectos', 6: 'Medir el medio año',
  7: 'Expandir el negocio', 8: 'Subir de nivel profesional', 9: 'Aumentar el ahorro',
  10: 'Revisar resultados', 11: 'Cerrar pendientes', 12: 'Celebrar y preparar 2028',
}

const O = (month: number, items: [AreaId, string][]): MonthObjective[] =>
  items.map(([area, text], i) => ({ id: `m${month}-${i + 1}`, month, area, text, done: false }))

export const DEFAULT_OBJECTIVES: MonthObjective[] = [
  ...O(1, [
    ['routine', 'Cumplir la rutina de mañana al menos 15 días'],
    ['tasks', 'Dejar habitación, clóset y zapatos organizados'],
    ['spiritual', 'Orar y leer la Biblia al menos 15 días'],
    ['physical', 'Volver al gimnasio: 2 sesiones por semana'],
    ['finance', 'Anotar todas mis deudas y fijar un pago mensual'],
    ['tasks', 'Preparar documentos e iniciar la admisión universitaria'],
  ]),
  ...O(2, [
    ['routine', 'Cumplir ambas rutinas al menos 18 días'],
    ['habits', 'Dormir sin celular al menos 15 noches'],
    ['physical', 'Subir a 3 sesiones de gimnasio por semana'],
    ['finance', 'Pagar completo el plan de deudas del mes'],
    ['business', 'Terminar la página de Entre Panas'],
  ]),
  ...O(3, [
    ['physical', 'Registrar peso y medidas y compararlos con enero'],
    ['professional', 'Terminar un proyecto pequeño en React'],
    ['professional', 'Practicar inglés técnico 3 días por semana'],
    ['business', 'Publicar 4 contenidos de mi marca personal'],
    ['spiritual', 'Memorizar 4 versículos'],
  ]),
  ...O(4, [
    ['habits', 'Cumplir el 70% de mis hábitos'],
    ['business', 'Entregar el proyecto de la barbería'],
    ['finance', 'Pagar el plan de deudas y separar un primer ahorro'],
    ['spiritual', 'Estudiar un personaje bíblico completo'],
  ]),
  ...O(5, [
    ['business', 'Publicar la página del negocio de mis padres'],
    ['professional', 'Construir una API con base de datos'],
    ['physical', 'Subir el peso en mis ejercicios principales'],
    ['finance', 'Recortar una categoría de gasto'],
  ]),
  ...O(6, [
    ['physical', 'Comparar medidas y fuerza con marzo'],
    ['finance', 'Revisar cuánta deuda bajé en seis meses'],
    ['spiritual', 'Escribir una reflexión del primer semestre'],
    ['routine', 'Ajustar las rutinas según lo que sí funcionó'],
  ]),
  ...O(7, [
    ['business', 'Conseguir un cliente nuevo'],
    ['professional', 'Actualizar mi portafolio con proyectos reales'],
    ['physical', 'Subir a 4 sesiones de gimnasio por semana'],
    ['finance', 'Pagar completo el plan de deudas del mes'],
  ]),
  ...O(8, [
    ['professional', 'Completar un curso de arquitectura o .NET'],
    ['professional', 'Construir un proyecto desde cero'],
    ['spiritual', 'Preparar y compartir un tema en Casa de Paz'],
    ['habits', 'Cumplir el 80% de mis hábitos'],
  ]),
  ...O(9, [
    ['finance', 'Aumentar mi aporte mensual a deudas o ahorro'],
    ['business', 'Definir una oferta clara de mis servicios'],
    ['physical', 'Completar el mes sin saltar una semana de gym'],
    ['spiritual', 'Memorizar 4 versículos nuevos'],
  ]),
  ...O(10, [
    ['habits', 'Comparar mis hábitos con enero'],
    ['physical', 'Comparar peso, medidas y fuerza con enero'],
    ['finance', 'Revisar deudas y ahorro contra la meta'],
    ['business', 'Decidir qué proyectos siguen y cuáles cierro'],
  ]),
  ...O(11, [
    ['tasks', 'Cerrar o descartar todos los pendientes viejos'],
    ['business', 'Terminar lo que falte de cada proyecto activo'],
    ['professional', 'Escribir qué aprendí este año'],
    ['finance', 'Presupuestar diciembre sin deuda nueva'],
  ]),
  ...O(12, [
    ['routine', 'Terminar el año manteniendo ambas rutinas'],
    ['spiritual', 'Escribir mis agradecimientos del año'],
    ['finance', 'Calcular deuda y ahorro finales'],
    ['tasks', 'Definir mis objetivos para 2028'],
  ]),
]

type RoutineSeed = Omit<DailyCheckItem, 'type' | 'order'>

/** ids am1–pm4 are the planner's own defaults: they are reused so past checks are kept. */
// In the order they help most: light and movement before the screen, dim light and paper before bed.
// The reason behind each step is in routineEvidence.ts.
export const MORNING_ROUTINE: RoutineSeed[] = [
  { id: 'am1', emoji: '⏰', label: 'Levantarme a mi hora, sin tocar el celular' },
  { id: 'am2', emoji: '💧', label: 'Beber un vaso de agua' },
  { id: 'y27-am-luz', emoji: '☀️', label: '10 minutos de luz natural' },
  { id: 'y27-am-mover', emoji: '🤸', label: 'Moverme 10 minutos' },
  { id: 'y27-am-cama', emoji: '🛏️', label: 'Tender mi cama' },
  { id: 'y27-am-dientes', emoji: '🪥', label: 'Cepillarme los dientes' },
  { id: 'y27-am-bano', emoji: '🚿', label: 'Bañarme' },
  { id: 'y27-am-cara', emoji: '🧼', label: 'Lavarme la cara' },
  { id: 'y27-am-piel', emoji: '🧴', label: 'Hidratante y protector solar' },
  { id: 'am3', emoji: '🙏', label: 'Orar', link: 'prayer' },
  { id: 'y27-am-biblia', emoji: '📖', label: 'Leer un fragmento de la Biblia', link: 'bible' },
  { id: 'am4', emoji: '📋', label: 'Elegir 3 prioridades y a qué hora las haré' },
  { id: 'y27-am-espacio', emoji: '🖥️', label: 'Organizar mi espacio de trabajo' },
  { id: 'y27-am-listo', emoji: '💼', label: 'Prepararme para comenzar a trabajar' },
]

export const NIGHT_ROUTINE: RoutineSeed[] = [
  { id: 'pm1', emoji: '👕', label: 'Preparar la ropa de mañana' },
  { id: 'y27-pm-cuarto', emoji: '🧹', label: 'Organizar mi habitación' },
  { id: 'y27-pm-gastos', emoji: '💵', label: 'Registrar los gastos del día' },
  { id: 'y27-pm-agua', emoji: '💧', label: 'Dejar lista mi botella de agua' },
  { id: 'y27-pm-ducha', emoji: '🚿', label: 'Ducha tibia, 1 o 2 horas antes de acostarme' },
  { id: 'y27-pm-luz', emoji: '💡', label: 'Bajar las luces' },
  { id: 'pm2', emoji: '📝', label: 'Escribir lo pendiente de mañana (5 min)' },
  { id: 'pm4', emoji: '📵', label: 'Celular cargando fuera de mi cuarto' },
  { id: 'y27-pm-dientes', emoji: '🪥', label: 'Cepillarme los dientes' },
  { id: 'y27-pm-cara', emoji: '🧼', label: 'Lavarme la cara' },
  { id: 'y27-pm-orar', emoji: '🙏', label: 'Orar', link: 'prayer' },
  { id: 'y27-pm-biblia', emoji: '📖', label: 'Leer la Biblia', link: 'bible' },
  { id: 'pm3', emoji: '📚', label: 'Leer mi libro en papel (20 min)' },
  { id: 'y27-pm-dormir', emoji: '🌙', label: 'Acostarme a la hora de mi plan' },
]

export interface ProjectSeed {
  id: string; name: string; description: string; icon: string; color: string
  kind: 'business' | 'personal'; tasks: string[]
}

export const PROJECT_SEEDS: ProjectSeed[] = [
  { id: 'y27-panas', name: 'Entre Panas', description: 'Página web y lanzamiento', icon: '🍻', color: '#F59E0B', kind: 'business',
    tasks: ['Terminar la página web', 'Revisar funcionalidades', 'Mejorar el diseño', 'Preparar el lanzamiento'] },
  { id: 'y27-barberia', name: 'Barbería', description: 'Desarrollo y entrega del proyecto', icon: '💈', color: '#06B6D4', kind: 'business',
    tasks: ['Continuar el desarrollo', 'Revisar funcionalidades', 'Mejorar la experiencia del usuario', 'Preparar la entrega'] },
  { id: 'y27-padres', name: 'Negocio de mis padres', description: 'Negocio de comida: web y presencia digital', icon: '🍲', color: '#10B981', kind: 'business',
    tasks: ['Organizar la información del negocio', 'Desarrollar la página web', 'Preparar contenido', 'Mejorar la presencia digital'] },
  { id: 'y27-marca', name: 'Mi marca personal', description: 'Contenido y presencia profesional', icon: '🎙️', color: '#EC4899', kind: 'business',
    tasks: ['Anotar 10 ideas de contenido', 'Publicar mi primer contenido', 'Mostrar mis proyectos en mi perfil'] },
  { id: 'y27-casapaz', name: 'Casa de Paz', description: 'Responsabilidades en la iglesia', icon: '⛪', color: '#7C3AED', kind: 'personal',
    tasks: ['Listar mis responsabilidades', 'Preparar el próximo tema', 'Dar seguimiento a mis compromisos'] },
  { id: 'y27-espacio', name: 'Mi habitación', description: 'Orden y espacio de trabajo', icon: '🛏️', color: '#F97316', kind: 'personal',
    tasks: ['Limpiar mi habitación', 'Clasificar la ropa: usar, donar, botar', 'Organizar mi clóset', 'Organizar mis zapatos', 'Organizar mi escritorio', 'Comprar organizadores económicos'] },
  { id: 'y27-uni', name: 'Universidad', description: 'Proceso de admisión', icon: '🎓', color: '#6366F1', kind: 'personal',
    tasks: ['Investigar el proceso de admisión', 'Preparar documentos universitarios'] },
]
