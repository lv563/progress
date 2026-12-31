/** Why each routine step is there. Steps without a study say so: they are hygiene, order or faith. */
export interface StepReason { why: string; source?: { label: string; url: string }; core?: boolean }
const doi = (label: string, id: string) => ({ label, url: `https://doi.org/${id}` })

export const ROUTINE_REASONS: Record<string, StepReason> = {
  // Morning
  am1: { core: true, why: 'Levantarte siempre a la misma hora ordena tu reloj interno. En 60,977 adultos, dormir a horas regulares se asoció con menor mortalidad, incluso más que la cantidad de horas.', source: doi('Windred, 2024', '10.1093/sleep/zsad253') },
  'y27-am-luz': { core: true, why: 'La luz natural de la mañana es la señal más fuerte para tu reloj interno. Te despierta y te ayuda a tener sueño más temprano en la noche.', source: doi('Blume, 2019', '10.1007/s11818-019-00215-x') },
  am2: { why: 'Repone el líquido que perdiste durmiendo. Es un buen hábito, no una solución mágica.' },
  'y27-am-mover': { why: 'Una sesión de ejercicio mejora un poco el rendimiento mental, según 79 estudios.', source: doi('Chang, 2012', '10.1016/j.brainres.2012.02.068') },
  'y27-am-cama': { why: 'Es por orden. No hay un estudio sólido detrás, pero es una victoria rápida que deja el cuarto listo.' },
  'y27-am-dientes': { why: 'Higiene: dos veces al día con pasta con flúor previene las caries.' },
  'y27-am-bano': { why: 'Higiene. También marca el paso de descansar a empezar el día.' },
  'y27-am-cara': { why: 'Higiene: quita grasa y sudor antes del protector solar.' },
  'y27-am-piel': { why: 'Usar protector solar a diario redujo 24% el envejecimiento de la piel en un estudio de 4 años y medio.', source: doi('Hughes, 2013', '10.7326/0003-4819-158-11-201306040-00002') },
  am3: { why: 'Es parte de tu fe y no necesita un estudio. Hazlo antes de abrir el celular.' },
  'y27-am-biblia': { why: 'Es parte de tu fe. En papel evitas que una notificación te saque de la lectura.' },
  am4: { core: true, why: 'Decidir cuándo y dónde harás algo aumenta la probabilidad de cumplirlo. Escríbelo así: “Si son las 7, entonces programo en mi escritorio”.', source: doi('Gollwitzer, 2006', '10.1016/S0065-2601(06)38002-1') },
  'y27-am-espacio': { why: 'Es por orden: menos cosas a la vista, menos distracciones.' },
  'y27-am-listo': { why: 'Es por orden: empezar a tiempo te quita prisa.' },
  // Night
  pm1: { why: 'Es por orden: una decisión menos cuando estás recién despierto.' },
  'y27-pm-cuarto': { why: 'Es por orden: despiertas en un lugar listo.' },
  'y27-pm-gastos': { why: 'Registrar tu avance ayuda a cumplir metas, según 138 estudios.', source: doi('Harkin, 2016', '10.1037/bul0000025') },
  'y27-pm-agua': { why: 'Es por orden: facilita el primer vaso de la mañana.' },
  'y27-pm-ducha': { why: 'Un baño tibio de 10 minutos, 1 o 2 horas antes de acostarte, ayuda a dormirte más rápido.', source: doi('Haghayegh, 2019', '10.1016/j.smrv.2019.04.008') },
  'y27-pm-luz': { why: 'La luz fuerte de noche atrasa tu reloj interno. Usa una lámpara cálida y baja.', source: doi('Blume, 2019', '10.1007/s11818-019-00215-x') },
  pm2: { core: true, why: 'Escribir lo pendiente durante 5 minutos ayudó a dormirse más rápido en un estudio de laboratorio.', source: doi('Scullin, 2018', '10.1037/xge0000374') },
  'y27-pm-dientes': { core: true, why: 'Higiene: el cepillado de la noche es clave, porque al dormir produces menos saliva.' },
  'y27-pm-cara': { why: 'Higiene: quita el protector solar y la suciedad del día.' },
  pm4: { core: true, why: 'Dejarlo 30 minutos antes durante 4 semanas ayudó a dormir más y mejor. Fuera del cuarto también te protege en tu hora de más riesgo.', source: doi('He, 2020', '10.1371/journal.pone.0228756') },
  'y27-pm-orar': { why: 'Es parte de tu fe. Cierra el día con calma.' },
  'y27-pm-biblia': { why: 'Es parte de tu fe. Léela en papel.' },
  pm3: { why: 'Leer un libro en la cama mejoró el sueño del 42% de las personas, contra 28% de quienes no leyeron.', source: doi('Finucane, 2021', '10.1186/s13063-021-05831-3') },
  'y27-pm-dormir': { core: true, why: 'Los adultos necesitan al menos 7 horas. Usa la hora que te da tu plan de sueño.', source: doi('Watson, 2015', '10.5665/sleep.4716') },
}
