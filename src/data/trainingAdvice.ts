import type { Advice } from './sleepAdvice'
const doi = (label: string, id: string) => ({ label, url: `https://doi.org/${id}` })

export const TRAINING_ADVICE: Advice[] = [
  { title: 'Sube el peso poco a poco', text: 'Primero haz más repeticiones con el mismo peso. Cuando completes el máximo en todas las series, sube 2.5 kg, o 5 kg en piernas. La app te lo sugiere en cada ejercicio.' },
  { title: 'Cada músculo, dos veces por semana', text: 'Para ganar músculo rindió más que una sola vez. Por eso las etapas Inicio y Base repiten los grupos.', source: doi('Schoenfeld, 2016', '10.1007/s40279-016-0543-8') },
  { title: 'Descansa entre series', text: 'En ejercicios grandes, 3 minutos dieron más fuerza y músculo que 1 minuto, en hombres que ya entrenaban. En los pequeños basta con 1 o 2.', source: doi('Schoenfeld, 2016', '10.1519/JSC.0000000000001272') },
  { title: 'No llegues al fallo al empezar', text: 'Deja 2 o 3 repeticiones en reserva. Aprendes mejor la técnica y te recuperas antes.' },
]
export const RECOVERY_ADVICE: Advice[] = [
  { title: 'Deja 48 horas para el mismo músculo', text: 'La molestia de uno o dos días es normal. Si sigue fuerte, haz menos series o camina ese día.' },
  { title: 'Semana ligera cada 6 u 8', text: 'Usa los mismos pesos con la mitad de las series si vienes cansado o tus marcas se estancan.' },
  { title: 'Constancia antes que intensidad', text: 'Si no tienes tiempo, haz los dos primeros ejercicios. Una sesión corta mantiene el hábito.' },
]
export const TRAINING_WARNING = 'Detente si sientes dolor punzante, mareo o presión en el pecho. Si tienes una lesión o condición médica, consulta antes de empezar.'
export const PROTEIN_SOURCE = doi('Morton, 2017', '10.1136/bjsports-2017-097608')
