import { solicitar } from './api'
import { formatearPesos } from './formato'
import { nombreMes, type Mes } from './presupuesto'

/** Un gasto fijo: cada mes desde el mes de inicio, o solo durante "cuotas" meses. */
export interface GastoFijo {
  id: number
  concepto: string
  monto: number
  categoriaId: number
  categoriaNombre: string | null
  categoriaColor: string | null
  categoriaArchivada: boolean
  diaPago: number | null
  anioInicio: number
  mesInicio: number
  cuotas: number | null
  /** Ultimo mes en que aparece (por cuotas o porque se termino); null si sigue cada mes. */
  finAnio: number | null
  finMes: number | null
  terminado: boolean
  /** Aparece este mes o en uno futuro. */
  vigente: boolean
  /** Meses ya pagados. */
  pagos: number
  /** Solo por cuotas (null si va cada mes): meses del plan (menos si se termino antes). */
  cuotasPlan: number | null
  /** Valor de la cuota x cuotasPlan. */
  total: number | null
  /** Lo que de verdad se ha pagado en sus cuotas. */
  pagado: number | null
  /** total - pagado (nunca negativo). */
  porPagar: number | null
}

export interface DatosGastoFijo {
  concepto: string
  monto: number
  categoriaId: number | null
  diaPago: number | null
  anioInicio: number
  mesInicio: number
  cuotas: number | null
}

/** La factura de un gasto fijo en un mes. */
export interface Factura {
  gastoFijoId: number
  concepto: string
  esperado: number
  categoriaId: number | null
  categoriaNombre: string | null
  categoriaColor: string | null
  categoriaArchivada: boolean
  diaPago: number | null
  /** AAAA-MM-DD (el ultimo dia del mes si el dia de pago no existe en ese mes) */
  vence: string | null
  cuota: number | null
  cuotas: number | null
  pagada: boolean
  movimientoId: number | null
  pagado: number | null
  fechaPago: string | null
}

/** porPagar = esperado de las que faltan; no se resta del disponible. */
export interface FacturasResumen {
  total: number
  pagadas: number
  esperado: number
  pagado: number
  porPagar: number
}

export interface FacturasMes {
  anio: number
  mes: number
  facturas: Factura[]
  resumen: FacturasResumen
}

const auth = { autenticada: true }

export const facturasApi = {
  gastosFijos: () => solicitar<GastoFijo[]>('/api/gastos-fijos', auth),
  crear: (datos: DatosGastoFijo) =>
    solicitar<GastoFijo>('/api/gastos-fijos', { ...auth, metodo: 'POST', cuerpo: limpiar(datos) }),
  editar: (id: number, datos: DatosGastoFijo) =>
    solicitar<GastoFijo>(`/api/gastos-fijos/${id}`, { ...auth, metodo: 'PUT', cuerpo: limpiar(datos) }),
  /** Deja de aparecer desde ese mes; null la reanuda. */
  terminar: (id: number, desde: Mes | null) =>
    solicitar<GastoFijo>(`/api/gastos-fijos/${id}/terminar`, {
      ...auth,
      metodo: 'PUT',
      cuerpo: { anio: desde?.anio ?? null, mes: desde?.mes ?? null },
    }),
  eliminar: (id: number) => solicitar<void>(`/api/gastos-fijos/${id}`, { ...auth, metodo: 'DELETE' }),

  delMes: (anio: number, mes: number) => solicitar<FacturasMes>(`/api/facturas/${anio}/${mes}`, auth),
  pagar: (anio: number, mes: number, gastoFijoId: number, monto: number, fecha: string) =>
    solicitar<FacturasMes>(`/api/facturas/${anio}/${mes}/${gastoFijoId}/pago`, {
      ...auth,
      metodo: 'POST',
      cuerpo: { monto, fecha },
    }),
  desmarcar: (anio: number, mes: number, gastoFijoId: number) =>
    solicitar<FacturasMes>(`/api/facturas/${anio}/${mes}/${gastoFijoId}/pago`, { ...auth, metodo: 'DELETE' }),
}

function limpiar(d: DatosGastoFijo): DatosGastoFijo {
  return { ...d, concepto: d.concepto.trim() }
}

export type EstadoFactura = 'pagada' | 'vencida' | 'pendiente'

/** Pagada; vencida si su dia de pago ya paso sin pagarla; si no, pendiente. */
export function estadoFactura(f: Pick<Factura, 'pagada' | 'vence'>, hoy: string): EstadoFactura {
  if (f.pagada) return 'pagada'
  return f.vence !== null && f.vence < hoy ? 'vencida' : 'pendiente'
}

/** "Vence el 15", "Venció el 2" o "Pagada el 3"; "Cuota 2 de 3" va aparte. */
export function textoVencimiento(f: Pick<Factura, 'pagada' | 'vence' | 'fechaPago'>, hoy: string): string | null {
  if (f.pagada && f.fechaPago) return `Pagada el ${Number(f.fechaPago.slice(8, 10))}`
  if (f.vence === null) return null
  const dia = Number(f.vence.slice(8, 10))
  return f.vence < hoy ? `Venció el ${dia}` : `Vence el ${dia}`
}

/** "Cada mes desde enero 2026", "3 cuotas: noviembre 2026 a enero 2027" o "Terminado en marzo 2026". */
export function textoFrecuencia(g: GastoFijo): string {
  const inicio = nombreMes({ anio: g.anioInicio, mes: g.mesInicio }, false)
  const fin = g.finAnio !== null && g.finMes !== null ? nombreMes({ anio: g.finAnio, mes: g.finMes }, false) : null
  if (g.terminado) return `Terminado: último mes ${fin}`
  if (g.cuotas !== null) {
    return g.cuotas === 1 ? `1 cuota en ${inicio}` : `${g.cuotas} cuotas: ${inicio} a ${fin}`
  }
  return `Cada mes desde ${inicio}`
}

/** Mes siguiente (para "terminar": el ultimo mes elegido + 1 es el primero en que ya no aparece). */
export function mesSiguiente({ anio, mes }: Mes): Mes {
  return mes === 12 ? { anio: anio + 1, mes: 1 } : { anio, mes: mes + 1 }
}

/** "2026-03" <-> { anio, mes } para los campos type="month". */
export function mesATexto({ anio, mes }: Mes): string {
  return `${anio}-${String(mes).padStart(2, '0')}`
}

export function textoAMes(texto: string): Mes | null {
  const partes = /^(\d{4})-(\d{2})$/.exec(texto)
  if (!partes) return null
  const mes = Number(partes[2])
  return mes >= 1 && mes <= 12 ? { anio: Number(partes[1]), mes } : null
}

/** Fecha sugerida al marcar pagada: hoy si es el mes actual; si no, el dia de vencimiento o la sugerida del mes. */
export function fechaPagoSugerida(f: Pick<Factura, 'vence'>, mes: Mes, hoy: string, sugerida: string): string {
  if (hoy.slice(0, 7) === mesATexto(mes)) return hoy
  return f.vence ?? sugerida
}

/** "Total: $ 334.683 (3 cuotas de $ 111.561)"; null si aun no hay monto o numero de cuotas valido. */
export function textoTotalCuotas(cuota: number | null, cuotas: number): string | null {
  if (!cuota || !Number.isInteger(cuotas) || cuotas < 1 || cuotas > 120) return null
  const detalle = cuotas === 1 ? `1 cuota de ${formatearPesos(cuota)}` : `${cuotas} cuotas de ${formatearPesos(cuota)}`
  return `Total: ${formatearPesos(cuota * cuotas)} (${detalle})`
}
