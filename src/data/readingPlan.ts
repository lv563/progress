export interface PlannedBook { month: number; title: string; author: string; emoji: string; why: string; note?: string }

/** One book a month for 2027. Months 2 to 4 go along with the self-control program. */
export const READING_PLAN: PlannedBook[] = [
  { month: 1, title: 'Mentiras que los hombres creen', author: 'Robert Wolgemuth', emoji: '📖', why: 'Ya lo estás leyendo. Termínalo este mes y anota las 3 mentiras que más te tocan.' },
  { month: 2, title: 'Generación dopamina', author: 'Anna Lembke', emoji: '🧠', why: 'Una psiquiatra de adicciones de Stanford explica por qué tanto placer fácil te deja con menos ganas de todo. Cambia cómo ves el celular.', note: 'Cuenta casos reales de adicción sexual. Si un pasaje te despierta ganas, sáltalo.' },
  { month: 3, title: 'La muerte de la pornografía', author: 'Ray Ortlund', emoji: '✉️', why: 'Cartas cortas a hombres jóvenes. Habla de tu dignidad y la de los demás, no solo de reglas.' },
  { month: 4, title: 'La trampa de la felicidad', author: 'Russ Harris', emoji: '🌊', why: 'Enseña la terapia de aceptación y compromiso (ACT), la misma que se probó para dejar la pornografía. Aprendes a sentir algo sin obedecerlo.' },
  { month: 5, title: 'Minimalismo digital', author: 'Cal Newport', emoji: '📵', why: 'Trae un método de 30 días para decidir qué tecnología merece tu tiempo. Llega cuando ya tienes las barreras puestas.' },
  { month: 6, title: 'Dioses que fallan', author: 'Timothy Keller', emoji: '⛪', why: 'El dinero, el éxito y el amor pueden ocupar el lugar de Dios. Te ayuda a ver qué buscas en realidad cuando recaes.' },
  { month: 7, title: 'La psicología del dinero', author: 'Morgan Housel', emoji: '💵', why: 'Manejar bien el dinero depende más de tu conducta que de lo que sabes. Va con tu plan para salir de deudas.' },
  { month: 8, title: 'Cuatro mil semanas', author: 'Oliver Burkeman', emoji: '⏳', why: 'Una vida dura unas 4,000 semanas. En lugar de enseñarte a hacer más, te hace elegir qué vale la pena.' },
  { month: 9, title: 'El programador pragmático', author: 'David Thomas y Andrew Hunt', emoji: '💻', why: 'Más que código, enseña a pensar como profesional: responsabilidad, criterio y mejora constante.' },
  { month: 10, title: 'Cartas del diablo a su sobrino', author: 'C. S. Lewis', emoji: '🖋️', why: 'Muestra la tentación desde el otro lado. Es corto, con humor, y te hace reconocer tus propias excusas.' },
  { month: 11, title: 'El hombre en busca de sentido', author: 'Viktor Frankl', emoji: '🕯️', why: 'Un psiquiatra que sobrevivió a los campos de concentración explica cómo tener un propósito sostiene a una persona en lo peor.' },
  { month: 12, title: 'Antifrágil', author: 'Nassim Nicholas Taleb', emoji: '🔥', why: 'Hay cosas que mejoran con los golpes. Cierra el año cambiando cómo ves el riesgo y los errores. Es el más denso de la lista.' },
]
export const READING_NOTE = 'Son libros, no estudios: algunas ideas son opinión del autor. El respaldo científico del programa está en Autocontrol, pestaña Ciencia.'
