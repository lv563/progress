/** Programming practice in order of difficulty. A step opens when the one before it is done. */
export interface CodingStep { id: string; title: string; done: string; minutes: number }
export interface CodingTrack { id: string; label: string; steps: CodingStep[] }

const T = (id: string, label: string, steps: [string, string, number][]): CodingTrack => ({
  id, label, steps: steps.map(([title, done, minutes], i) => ({ id: `${id}-${i + 1}`, title, done, minutes })),
})

export const CODING_TRACKS: CodingTrack[] = [
  T('js', 'JavaScript', [
    ['Cuenta cuántas veces aparece cada palabra en un texto', 'Ignora mayúsculas y signos, y lo probaste con 3 textos', 30],
    ['Agrupa una lista de ventas por mes usando reduce', 'Devuelve un total por mes y no modifica la lista original', 40],
    ['Escribe tu propio debounce', 'Puedes explicar qué es un closure con tu propio código', 45],
    ['Pide datos a tres APIs a la vez y maneja los fallos', 'Si una falla, las otras dos se muestran igual', 60],
    ['Crea un caché con tiempo de expiración y pruébalo', 'Tiene al menos 5 pruebas automáticas que pasan', 90],
  ]),
  T('react', 'React', [
    ['Construye un contador con límite mínimo y máximo', 'Los botones se desactivan al llegar al límite', 30],
    ['Haz un formulario con validación y mensajes claros', 'No se envía con errores y se puede usar solo con el teclado', 60],
    ['Crea una lista con buscador, filtros y estado vacío', 'Los filtros quedan en la URL y sobreviven a una recarga', 75],
    ['Escribe un hook propio que guarde datos en el navegador', 'Lo usas en dos componentes distintos', 60],
    ['Construye una pantalla con carga, error y reintento', 'Probaste los tres estados desconectando la red', 90],
  ]),
  T('sql', 'SQL', [
    ['Crea dos tablas relacionadas y une sus datos con JOIN', 'Sabes qué cambia entre INNER JOIN y LEFT JOIN', 30],
    ['Saca totales por mes y categoría con GROUP BY', 'Usaste HAVING para filtrar grupos', 40],
    ['Encuentra los clientes sin compras en 30 días', 'Lo resolviste de dos formas distintas', 45],
    ['Calcula un acumulado con funciones de ventana', 'Usaste OVER con PARTITION BY', 60],
    ['Mejora una consulta lenta con un índice', 'Comparaste el plan de ejecución antes y después', 75],
  ]),
  T('api', 'APIs', [
    ['Crea un endpoint que devuelva una lista', 'Responde JSON y los códigos 200 y 404', 40],
    ['Agrega crear, editar y borrar con validación', 'Los datos inválidos responden 400 con un mensaje útil', 75],
    ['Conecta la API a una base de datos', 'Los datos siguen ahí al reiniciar el servidor', 90],
    ['Protege la API con inicio de sesión', 'Un usuario no puede ver los datos de otro', 120],
    ['Escribe pruebas y documenta la API', 'Otra persona puede usarla solo con tu documentación', 120],
  ]),
  T('dotnet', '.NET', [
    ['Haz un programa de consola en C# que administre tareas', 'Usa clases, listas y métodos separados', 60],
    ['Filtra y ordena datos con LINQ', 'Resolviste 5 consultas sin usar for', 45],
    ['Crea una API mínima en ASP.NET Core', 'Tiene 3 endpoints y los probaste', 75],
    ['Guarda datos con Entity Framework Core', 'Creaste y aplicaste una migración', 90],
    ['Separa tu API en capas con inyección de dependencias', 'Puedes cambiar la base de datos sin tocar los endpoints', 120],
  ]),
  T('arch', 'Arquitectura', [
    ['Dibuja cómo viajan los datos en un proyecto tuyo', 'Se entiende sin que tú lo expliques', 40],
    ['Encuentra una función que haga tres cosas y sepárala', 'El programa funciona igual que antes', 45],
    ['Explica SOLID con un ejemplo tuyo de cada letra', 'Los ejemplos salen de tu propio código', 60],
    ['Compara un monolito con microservicios para Entre Panas', 'Elegiste uno y escribiste por qué', 60],
    ['Diseña un sistema de reservas para la barbería', 'Cubre dos personas reservando la misma hora', 120],
  ]),
  T('english', 'Inglés técnico', [
    ['Lee una página de documentación en inglés y anota 10 palabras', 'Escribiste una frase con cada una', 25],
    ['Escribe el README de un proyecto en inglés', 'Explica qué hace, cómo instalarlo y cómo usarlo', 45],
    ['Mira una charla técnica en inglés y resúmela', 'Tu resumen en inglés tiene al menos 5 frases', 45],
    ['Explica en voz alta y en inglés un proyecto tuyo', 'Grabaste 2 minutos y te escuchaste', 30],
    ['Haz una entrevista técnica de práctica en inglés', 'Respondiste 5 preguntas sin leer', 60],
  ]),
]

export const TRACK_LABEL = new Map([...CODING_TRACKS.map(t => [t.id, t.label] as const), ['project', 'Proyecto propio'], ['other', 'Otro tema']])
export const codingStep = new Map(CODING_TRACKS.flatMap(t => t.steps.map(s => [s.id, { ...s, track: t }] as const)))
