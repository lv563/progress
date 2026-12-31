import type { Advice } from './sleepAdvice'

const doi = (label: string, id: string) => ({ label, url: `https://doi.org/${id}` })

export interface ControlTask {
  id: string
  label: string
  /** Routine step that records the same thing */
  check?: string
  /** Other module that completes it on its own */
  auto?: 'focus' | 'workout'
}
export interface SetupStep { id: string; text: string; how?: string }
export interface Stage {
  name: string
  goal: string
  days: number        // met days needed, not in a row
  phone: number       // share of the starting screen time
  tasks: ControlTask[]
  setup: SetupStep[]
}

const LIGHT: ControlTask = { id: 'light', label: '10 minutos de luz natural antes del celular', check: 'y27-am-luz' }
const READ: ControlTask = { id: 'read', label: '20 minutos de tu libro, en papel', check: 'pm3' }
const FOCUS: ControlTask = { id: 'focus', label: '25 minutos de trabajo con el celular en otro cuarto', auto: 'focus' }
const MOVE: ControlTask = { id: 'move', label: '20 minutos de ejercicio o caminata', auto: 'workout' }
const URGE: ControlTask = { id: 'practice', label: '5 minutos en silencio, solo notando tu respiración' }
const PEOPLE: ControlTask = { id: 'people', label: 'Una conversación real con alguien, en persona o por llamada' }

export const STAGES: Stage[] = [
  {
    name: 'Poner barreras', goal: 'Haz que caer sea difícil. No dependas de tu fuerza de voluntad.', days: 10, phone: 0.9,
    tasks: [LIGHT, READ, FOCUS],
    setup: [
      { id: 's1-filter', text: 'Activa un filtro de contenido adulto', how: 'Es gratis. En Android: Ajustes, Red e internet, DNS privado, y escribe family.cloudflare-dns.com. En iPhone: Tiempo en pantalla, Restricciones, Contenido web, Limitar sitios para adultos.' },
      { id: 's1-key', text: 'Pídele a alguien de confianza que ponga la clave', how: 'Un amigo, un líder de tu iglesia o un familiar. Así no puedes quitar el filtro en un mal momento.' },
      { id: 's1-apps', text: 'Quita las redes de la pantalla de inicio y apaga sus notificaciones', how: 'Borra las que más te llevan a recaer. Puedes usarlas desde la computadora.' },
      { id: 's1-grey', text: 'Pon la pantalla en blanco y negro', how: 'Está en Accesibilidad, en la sección de color. Hace el celular menos atractivo.' },
      { id: 's1-place', text: 'Elige dónde dormirá tu celular, fuera de tu cuarto', how: 'Usa un reloj despertador barato en su lugar.' },
      { id: 's1-plans', text: 'Escribe al menos 3 planes “si… entonces…”', how: 'Los tienes más abajo, en Mis planes.' },
    ],
  },
  {
    name: 'Cambiar el hábito', goal: 'Llena el espacio con algo bueno. Un hábito se cambia, no solo se quita.', days: 14, phone: 0.75,
    tasks: [LIGHT, READ, FOCUS, MOVE],
    setup: [
      { id: 's2-list', text: 'Haz una lista de 5 cosas para cuando estés aburrido', how: 'Que tomen menos de 10 minutos y no usen pantalla. Pégala en tu escritorio.' },
      { id: 's2-zones', text: 'Define 3 lugares sin celular', how: 'La cama, el baño y la mesa son los que más ayudan.' },
      { id: 's2-tell', text: 'Cuéntale tu plan a una persona', how: 'Acuerden que te pregunte cómo vas una vez por semana.' },
    ],
  },
  {
    name: 'Atravesar las ganas', goal: 'Aprende a sentir las ganas sin obedecerlas.', days: 14, phone: 0.6,
    tasks: [LIGHT, READ, FOCUS, MOVE, URGE],
    setup: [
      { id: 's3-why', text: 'Escribe 3 cosas que te importan más que esto', how: 'Tu relación con Dios, tu futura familia, tu trabajo… Ponlas en “Por qué lo hago”.' },
      { id: 's3-try', text: 'Practica el botón “Tengo ganas ahora” estando tranquilo', how: 'Así lo conoces antes de necesitarlo.' },
      { id: 's3-offline', text: 'Pasa un sábado sin internet en el celular', how: 'Deja solo llamadas y mensajes de texto.' },
    ],
  },
  {
    name: 'Vivir lo que valoras', goal: 'Que esto ya no sea el centro. Construye una vida que no necesite escape.', days: 21, phone: 0.5,
    tasks: [LIGHT, READ, FOCUS, MOVE, PEOPLE],
    setup: [
      { id: 's4-review', text: 'Revisa tus momentos de riesgo y mejora tus planes', how: 'Mira tus patrones en Mi avance.' },
      { id: 's4-serve', text: 'Comprométete con una actividad fija por semana con otras personas', how: 'Servir en tu iglesia, un deporte o un curso.' },
      { id: 's4-after', text: 'Escribe tu plan para cuando termine el programa', how: 'Qué barreras se quedan para siempre y a quién llamarás si recaes.' },
    ],
  },
]

export const DEFAULT_REWARDS = {
  day: ['30 minutos de redes', 'Un episodio de una serie', '45 minutos de videojuegos', 'Un pódcast o música sin hacer nada más'],
  week: ['Salir a comer algo que te guste', 'Ver una película con alguien', 'Una tarde de playa, río o parque', '2 horas para tu pasatiempo favorito'],
  stage: ['Una salida especial con alguien que quieres', 'Algo para tu cuarto o escritorio', 'Un libro nuevo'],
}

export const TRIGGERS: { id: string; label: string; change: string }[] = [
  { id: 'bored', label: 'Aburrimiento', change: 'Ten tu lista de 5 cosas a la vista y sal del cuarto en cuanto lo notes.' },
  { id: 'stress', label: 'Estrés', change: 'Camina 10 minutos o haz flexiones antes de tocar el celular.' },
  { id: 'lonely', label: 'Soledad', change: 'Escribe o llama a una persona antes de abrir una red social.' },
  { id: 'tired', label: 'Cansancio', change: 'Acuéstate antes. Cansado es más difícil decir que no.' },
  { id: 'bed', label: 'En la cama', change: 'El celular duerme fuera del cuarto desde esta noche.' },
  { id: 'social', label: 'Algo que vi en redes', change: 'Borra esa cuenta o esa aplicación hoy mismo.' },
  { id: 'sad', label: 'Tristeza o ansiedad', change: 'Escribe lo que sientes en 5 líneas o cuéntaselo a alguien.' },
  { id: 'alone', label: 'Solo en casa', change: 'Trabaja en un lugar común o sal mientras estés solo.' },
]

export const URGE_STEPS = [
  'Deja el celular donde estás y sal del cuarto.',
  'Busca dónde lo sientes: pecho, manos, estómago. No lo pelees, solo obsérvalo.',
  'Respira lento: 4 segundos al tomar aire y 6 al soltarlo.',
  'Las ganas suben, llegan arriba y bajan, como una ola. No tienes que obedecerlas.',
  'Haz ahora lo que dice tu plan: camina, toma agua fría, ora o llama a alguien.',
]

export const CONTROL_EVIDENCE: Advice[] = [
  { title: 'Barreras en el celular', text: 'Apagar notificaciones, usar blanco y negro y otros cambios pequeños redujeron el uso problemático y mejoraron el sueño.', source: doi('Olson, 2022', '10.1007/s11469-022-00826-w') },
  { title: 'Menos internet en el bolsillo', text: 'Dos semanas sin internet en el celular mejoraron la atención, la salud mental y el bienestar.', source: doi('Castelo, 2025', '10.1093/pnasnexus/pgaf017') },
  { title: 'Ganarte la recompensa', text: 'Premiar cada avance ayuda a dejar otras adicciones. El efecto baja con el tiempo, por eso el programa termina apoyado en hábitos y personas.', source: doi('Prendergast, 2006', '10.1111/j.1360-0443.2006.01581.x') },
  { title: 'Observar las ganas', text: 'Fumadores que practicaron observarlas sin pelear fumaron menos esa semana, aunque las ganas no desaparecieron.', source: doi('Bowen, 2009', '10.1037/a0017127') },
  { title: 'Aceptar y actuar según tus valores', text: 'En 28 hombres, casi todos creyentes, 12 sesiones de esta terapia (ACT) redujeron 93% el consumo de pornografía, contra 21% sin terapia. Tres meses después, 35% lo había dejado por completo.', source: doi('Crosby, 2016', '10.1016/j.beth.2016.02.001') },
  { title: 'Planes “si… entonces…”', text: 'Decidir antes qué harás en el momento difícil ayuda a cumplir lo que te propones.', source: doi('Gollwitzer, 2006', '10.1016/S0065-2601(06)38002-1') },
  { title: 'Ejercicio contra las ganas', text: 'En fumadores, 15 minutos de ejercicio bajaron las ganas por hasta 50 minutos.', source: doi('Taylor, 2007', '10.1111/j.1360-0443.2006.01739.x') },
  { title: 'Un tropiezo no borra tu avance', text: 'Tratarse con amabilidad después de fallar dio más motivación para mejorar que buscar sentirse bien consigo mismo.', source: doi('Breines, 2012', '10.1177/0146167212445599') },
]
export const EVIDENCE_LIMIT = 'Los estudios sobre pornografía todavía son pocos y pequeños. Varias de estas ideas vienen de otras adicciones, y ninguna funciona igual para todos.'
export const HELP_TEXT = 'Este programa no reemplaza a un profesional. Busca un psicólogo si llevas meses intentando parar sin lograrlo, si afecta tu trabajo o tus relaciones, o si te sientes deprimido. Pregunta por terapia de aceptación y compromiso (ACT) o cognitivo-conductual. Si piensas en hacerte daño, llama hoy al número de emergencias de tu país o ve a urgencias.'
