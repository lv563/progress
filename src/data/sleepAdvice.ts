export interface Advice { title: string; text: string; source?: { label: string; url: string } }
const doi = (label: string, id: string) => ({ label, url: `https://doi.org/${id}` })

export const SLEEP_ADVICE: Advice[] = [
  { title: 'Duerme al menos 7 horas', text: 'Es el mínimo recomendado para adultos. Si quieres levantarte antes, acuéstate antes; no recortes sueño.', source: doi('Watson, 2015', '10.5665/sleep.4716') },
  { title: 'Fija la hora de levantarte', text: 'Mantén la misma hora también el fin de semana, con una diferencia máxima de una hora. Es más fácil de controlar que la hora de dormirte.' },
  { title: 'Busca luz al despertar', text: 'Abre la cortina o sal unos 10 minutos. La luz de la mañana ayuda a tu reloj interno a adelantarse.' },
  { title: 'Café solo hasta 6 horas antes de dormir', text: 'En un estudio, tomar cafeína 6 horas antes de acostarse quitó cerca de una hora de sueño.', source: doi('Drake, 2013', '10.5664/jcsm.3170') },
  { title: 'Anota lo de mañana', text: 'Cinco minutos escribiendo tus pendientes ayudaron a dormirse más rápido en un estudio de laboratorio.', source: doi('Scullin, 2018', '10.1037/xge0000374') },
  { title: 'Cuarto fresco, oscuro y en silencio', text: 'Usa un abanico, tapa las luces pequeñas y guarda la cama para dormir.' },
]

export const PHONE_ADVICE: Advice[] = [
  { title: 'Suelta el celular 30 minutos antes', text: 'Quienes lo hicieron durante 4 semanas se durmieron más rápido y durmieron más. Fue un estudio pequeño, pero probarlo no cuesta nada.', source: doi('He, 2020', '10.1371/journal.pone.0228756') },
  { title: 'Cárgalo lejos de la cama', text: 'Si es tu alarma, déjalo al otro lado del cuarto: apagarla te obliga a levantarte.' },
  { title: 'Cambia pantalla por papel', text: 'Leer en un dispositivo con luz antes de dormir retrasó el sueño y dejó menos alerta por la mañana. Usa tu Biblia o un libro impreso.', source: doi('Chang, 2014', '10.1073/pnas.1418490112') },
  { title: 'Pon una barrera durante el día', text: 'Saca las redes de la pantalla de inicio, apaga sus notificaciones y pon un límite diario en los ajustes del teléfono.' },
]

export const ENERGY_ADVICE: Advice[] = [
  { title: 'Agua y luz antes del celular', text: 'Haz primero esos dos pasos de tu rutina de mañana. Toman menos de 10 minutos.' },
  { title: 'Muévete cada hora', text: 'Levántate 2 o 3 minutos entre bloques de trabajo.' },
  { title: 'Siesta corta y temprano', text: 'Si la necesitas, 20 minutos antes de las 3 p. m. Más larga o más tarde te puede quitar sueño en la noche.' },
]

export const SLEEP_WARNING = 'Si duermes suficiente y sigues agotado, o te dicen que roncas fuerte o dejas de respirar dormido, consulta a un médico.'
