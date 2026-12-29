/** Montos en pesos y fechas de movimientos (AAAA-MM-DD, hora de Colombia). */
import type { Mes } from './presupuesto'

export const MONTO_MAXIMO = 1_000_000_000_000

/** Lee lo que la persona escribe ("1.234.567", "$ 45 000") como pesos enteros; vacio = null. */
export function leerMonto(texto: string): number | null {
  const digitos = texto.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
  if (!digitos) return null
  return Number(digitos.slice(0, 13))
}

/** Muestra el monto mientras se escribe: 1234567 -> "1.234.567". */
export function formatearMontoEntrada(valor: number | null): string {
  if (valor === null) return ''
  return String(valor).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

const PARTES_BOGOTA = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Bogota',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Fecha de hoy en Colombia: "2026-12-29". */
export function hoyBogota(ahora: Date = new Date()): string {
  return PARTES_BOGOTA.format(ahora)
}

function aIso({ anio, mes }: Mes, dia: number): string {
  return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}

/** Fecha sugerida al registrar en un mes: hoy si es este mes, si no el ultimo dia (pasado) o el primero (futuro). */
export function fechaSugerida(mes: Mes, hoy: string): string {
  const actual = hoy.slice(0, 7)
  const elegido = aIso(mes, 1).slice(0, 7)
  if (elegido === actual) return hoy
  if (elegido < actual) return aIso(mes, new Date(Date.UTC(mes.anio, mes.mes, 0)).getUTCDate())
  return aIso(mes, 1)
}

/** El mes al que pertenece una fecha AAAA-MM-DD. */
export function mesDeFecha(fecha: string): Mes {
  return { anio: Number(fecha.slice(0, 4)), mes: Number(fecha.slice(5, 7)) }
}

const DIA = new Intl.DateTimeFormat('es-CO', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

/** "Hoy", "Ayer" o "lun 15 dic". */
export function tituloDia(fecha: string, hoy: string): string {
  if (fecha === hoy) return 'Hoy'
  const ayer = new Date(`${hoy}T12:00:00Z`)
  ayer.setUTCDate(ayer.getUTCDate() - 1)
  if (fecha === ayer.toISOString().slice(0, 10)) return 'Ayer'
  return DIA.format(new Date(`${fecha}T12:00:00Z`))
    .replace(/\./g, '')
    .replace(/,/g, '')
    .replace(/ de /g, ' ')
}

/** Agrupa por fecha conservando el orden recibido (de la mas reciente a la mas antigua). */
export function agruparPorDia<T extends { fecha: string }>(lista: T[]): { fecha: string; items: T[] }[] {
  const grupos: { fecha: string; items: T[] }[] = []
  for (const item of lista) {
    const ultimo = grupos[grupos.length - 1]
    if (ultimo?.fecha === item.fecha) {
      ultimo.items.push(item)
    } else {
      grupos.push({ fecha: item.fecha, items: [item] })
    }
  }
  return grupos
}

/** Avance de una barra de presupuesto: porcentaje gastado (0 a 100) y si se paso. */
export function avance(gastado: number, presupuesto: number): { ancho: number; excedido: boolean } {
  if (presupuesto <= 0) return { ancho: gastado > 0 ? 100 : 0, excedido: gastado > 0 }
  return { ancho: Math.min(100, Math.round((gastado / presupuesto) * 100)), excedido: gastado > presupuesto }
}
