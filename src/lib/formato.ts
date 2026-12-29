const PESOS = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

/** Formatea un valor en pesos colombianos, sin decimales: $ 1.234.567 */
export function formatearPesos(valor: number): string {
  return PESOS.format(Math.round(valor)).replace(/\u00a0/g, ' ')
}

const FECHA = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'America/Bogota',
})

/** Fecha corta en hora de Colombia: "5 ene 2027" */
export function formatearFecha(iso: string): string {
  return FECHA.format(new Date(iso)).replace(/\./g, '').replace(/ de /g, ' ')
}

/** Primer nombre para saludar: "Angie Paola" -> "Angie" */
export function primerNombre(nombre: string): string {
  return nombre.trim().split(/\s+/)[0] ?? ''
}
