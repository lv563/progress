export type RoomPicture = 'closet' | 'shoes' | 'desk' | 'layout' | 'sort' | 'drawer' | 'cables' | 'reset' | 'light'

export interface RoomIdea {
  id: string
  title: string
  why: string
  cost: 'Gratis' | 'Muy económico' | 'Económico'
  time: string
  picture: RoomPicture
  /** What to use, always starting with what is already at home */
  supplies?: string
  steps: string[]
  /** Task of the bigger “Mi habitación” project that this idea finishes */
  finishes?: string
}

export const ROOM_IDEAS: RoomIdea[] = [
  { id: 'sort', finishes: 'Clasificar la ropa: usar, donar, botar', title: 'Separa lo que ya no usas', why: 'Empieza por aquí: guardar menos cosas es más fácil que comprar organizadores.', cost: 'Gratis', time: '1 hora', picture: 'sort',
    supplies: 'Tres bolsas o cajas que ya tengas.',
    steps: ['Marca tres bolsas: usar, donar y botar', 'Saca la ropa de una sola zona', 'Decide prenda por prenda: ¿la usé en el último año?', 'Saca la basura hoy mismo', 'Pon fecha para entregar la bolsa de donar'] },
  { id: 'closet', finishes: 'Organizar mi clóset', title: 'Ordena el clóset por categorías', why: 'Encuentras la ropa sin desordenar el resto.', cost: 'Gratis', time: '1 hora 30 min', picture: 'closet',
    supplies: 'Perchas iguales si ya tienes. Cajas de zapatos como divisiones.',
    steps: ['Vacía y limpia el clóset', 'Agrupa: camisas, pantalones, abrigos y ropa de iglesia', 'Cuelga de lo más largo a lo más corto', 'Pon lo diario a la altura de tus ojos', 'Sube a lo más alto lo que casi no usas', 'Usa el espacio libre bajo la ropa corta para cajas'] },
  { id: 'drawer', title: 'Dobla la ropa en vertical', why: 'Ves todo al abrir el cajón y cabe más.', cost: 'Gratis', time: '45 min', picture: 'drawer',
    supplies: 'Cajas de zapatos sin tapa para dividir el cajón.',
    steps: ['Vacía un cajón', 'Dobla cada camiseta en un rectángulo que se pare solo', 'Guárdalas paradas, una detrás de otra', 'Separa medias y ropa interior con cajas', 'Repite con el siguiente cajón'] },
  { id: 'shoes', finishes: 'Organizar mis zapatos', title: 'Dale un lugar a los zapatos', why: 'Dejan de ocupar el piso y duran más.', cost: 'Muy económico', time: '45 min', picture: 'shoes',
    supplies: 'Una tabla sobre dos bloques, cajas transparentes o un organizador de tela para la puerta.',
    steps: ['Junta todos los zapatos en un lugar', 'Separa los rotos y los que ya no usas', 'Limpia los que se quedan', 'Pon los 3 o 4 pares diarios cerca de la puerta', 'Guarda los demás en cajas con etiqueta'] },
  { id: 'desk', finishes: 'Organizar mi escritorio', title: 'Despeja el escritorio', why: 'Menos cosas a la vista, menos distracciones para programar.', cost: 'Gratis', time: '40 min', picture: 'desk',
    supplies: 'Una taza para lapiceros y una caja para papeles.',
    steps: ['Quita todo y limpia la superficie', 'Devuelve solo computadora, lámpara, agua y libreta', 'Sube la pantalla con libros hasta la altura de tus ojos', 'Pon los papeles en una sola caja', 'Déjalo vacío al terminar cada día'] },
  { id: 'cables', title: 'Esconde los cables', why: 'El cambio más visible por el menor esfuerzo.', cost: 'Muy económico', time: '30 min', picture: 'cables',
    supplies: 'Clips de papel, cinta de velcro o amarres y una regleta.',
    steps: ['Desconecta y limpia los cables', 'Etiqueta cada uno con cinta', 'Fija la regleta detrás o debajo de la mesa', 'Agrupa los cables con velcro', 'Sujeta el cargador al borde con un clip'] },
  { id: 'layout', title: 'Mueve los muebles', why: 'Separar dónde duermes de dónde trabajas ayuda a hacer mejor las dos cosas.', cost: 'Gratis', time: '1 hora 30 min', picture: 'layout',
    supplies: 'Una cinta métrica y una hoja de papel.',
    steps: ['Mide el cuarto y dibújalo en papel', 'Deja libre el camino de la puerta a la cama', 'Pon el escritorio cerca de la ventana, con la luz de lado', 'Coloca la cama donde no veas el escritorio al acostarte', 'Muévelo todo y pruébalo una semana'] },
  { id: 'light', title: 'Mejora la luz y la pared', why: 'Hace que el cuarto se sienta tuyo sin comprar muebles.', cost: 'Económico', time: '1 hora', picture: 'light',
    supplies: 'Una lámpara de luz cálida, una planta resistente y fotos impresas.',
    steps: ['Limpia la ventana y abre la cortina', 'Pon una luz cálida para la noche', 'Elige una sola pared para decorar', 'Imprime 3 fotos o versículos del mismo tamaño', 'Agrega una planta fácil de cuidar'] },
]

export const RESET_HABIT = 'Ordenar 10 minutos'
export const DAILY_RESET = ['Tender la cama', 'Ropa sucia al cesto', 'Zapatos a su lugar', 'Escritorio vacío', 'Basura afuera']
