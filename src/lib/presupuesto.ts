/** Utilidades del presupuesto mensual: meses en hora de Colombia y suma de porcentajes. */

export interface Mes {
  anio: number
  mes: number // 1 a 12
}

/** Colores para categorias (los mismos que usa el servidor para los valores iniciales). */
export const PALETA = ['#31572c', '#e09f3e', '#2a6f97', '#c8553d', '#7b6d8d', '#90a955', '#b5838d', '#6c757d']

/** Colores para la barra de grupos del presupuesto. */
const COLORES_GRUPO = ['#31572c', '#e09f3e', '#2a6f97', '#c8553d', '#7b6d8d', '#b5838d', '#6c757d']
const COLOR_AHORRO = '#90a955'

export function colorGrupo(indice: number, esAhorro: boolean): string {
  return esAhorro ? COLOR_AHORRO : COLORES_GRUPO[indice % COLORES_GRUPO.length]
}

const PARTES_BOGOTA = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Bogota',
  year: 'numeric',
  month: 'numeric',
})

/** Mes actual en hora de Colombia. */
export function mesActual(ahora: Date = new Date()): Mes {
  const partes = PARTES_BOGOTA.formatToParts(ahora)
  const valor = (tipo: string) => Number(partes.find((p) => p.type === tipo)?.value)
  return { anio: valor('year'), mes: valor('month') }
}

export function moverMes({ anio, mes }: Mes, delta: number): Mes {
  const indice = anio * 12 + (mes - 1) + delta
  return { anio: Math.floor(indice / 12), mes: (indice % 12) + 1 }
}

export function mismoMes(a: Mes, b: Mes): boolean {
  return a.anio === b.anio && a.mes === b.mes
}

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

/** "Diciembre 2026" (o "diciembre 2026" con mayuscula = false) */
export function nombreMes({ anio, mes }: Mes, mayuscula = true): string {
  const nombre = MESES[mes - 1]
  return `${mayuscula ? nombre[0].toUpperCase() + nombre.slice(1) : nombre} ${anio}`
}

/** Deja un porcentaje entre 0 y 100, entero. Un texto no numerico vale 0. */
export function limitarPorcentaje(valor: number): number {
  if (!Number.isFinite(valor)) return 0
  return Math.min(100, Math.max(0, Math.round(valor)))
}

export function sumar(valores: number[]): number {
  return valores.reduce((total, v) => total + v, 0)
}

/** Mensaje bajo la barra: cuanto falta o sobra para llegar a 100 %. */
export function estadoSuma(total: number): { completo: boolean; texto: string } {
  if (total === 100) return { completo: true, texto: 'Suma 100 %' }
  if (total < 100) return { completo: false, texto: `Faltan ${100 - total} % por repartir` }
  return { completo: false, texto: `Te pasaste por ${total - 100} %` }
}
