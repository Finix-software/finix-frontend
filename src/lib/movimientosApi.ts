import { solicitar } from './api'
import type { AhorroResumen } from './ahorroApi'
import type { FacturasResumen } from './facturasApi'

export type TipoMovimiento = 'INGRESO' | 'GASTO'

export interface Movimiento {
  id: number
  tipo: TipoMovimiento
  concepto: string
  monto: number
  /** AAAA-MM-DD */
  fecha: string
  categoriaId: number | null
  categoriaNombre: string | null
  categoriaColor: string | null
  categoriaArchivada: boolean
  tipoIngresoId: number | null
  tipoIngresoNombre: string | null
  /** Solo si es el pago de una factura: el gasto fijo y el mes (AAAAMM) que paga. */
  gastoFijoId: number | null
  periodoFactura: number | null
}

export interface DatosMovimiento {
  tipo: TipoMovimiento
  concepto: string
  monto: number
  fecha: string
  categoriaId: number | null
  tipoIngresoId: number | null
}

export interface GrupoResumen {
  grupoId: number
  nombre: string
  esAhorro: boolean
  archivado: boolean
  porcentaje: number
  presupuesto: number
  gastado: number
  disponible: number
}

export interface CategoriaResumen {
  categoriaId: number
  nombre: string
  color: string
  archivada: boolean
  gastado: number
}

/**
 * "Saldo mes anterior": positivo (o cero) entra como ingreso; negativo entra como gasto con la categoria
 * asignada (saldoCategoria*) o pendiente (saldoPendiente).
 * ingresos = ingresosDelMes + saldo positivo; gastado = gastos + saldo negativo;
 * disponible = ingresos - gastado - ahorrado.
 */
export interface ResumenMes {
  anio: number
  mes: number
  saldoAnterior: number
  saldoCategoriaId: number | null
  saldoCategoriaNombre: string | null
  saldoCategoriaColor: string | null
  saldoPendiente: number
  ingresosDelMes: number
  ingresos: number
  gastado: number
  ahorrado: number
  disponible: number
  grupos: GrupoResumen[]
  categorias: CategoriaResumen[]
  facturas: FacturasResumen
  ahorro: AhorroResumen
}

const auth = { autenticada: true }

export const movimientosApi = {
  listar: (anio: number, mes: number) => solicitar<Movimiento[]>(`/api/movimientos/${anio}/${mes}`, auth),
  crear: (datos: DatosMovimiento) =>
    solicitar<Movimiento>('/api/movimientos', { ...auth, metodo: 'POST', cuerpo: limpiar(datos) }),
  editar: (id: number, datos: DatosMovimiento) =>
    solicitar<Movimiento>(`/api/movimientos/${id}`, { ...auth, metodo: 'PUT', cuerpo: limpiar(datos) }),
  eliminar: (id: number) => solicitar<void>(`/api/movimientos/${id}`, { ...auth, metodo: 'DELETE' }),
  resumen: (anio: number, mes: number) => solicitar<ResumenMes>(`/api/resumen/${anio}/${mes}`, auth),
  /** Categoria del saldo negativo que llega al mes (null lo deja pendiente). */
  asignarCategoriaSaldo: (anio: number, mes: number, categoriaId: number | null) =>
    solicitar<ResumenMes>(`/api/resumen/${anio}/${mes}/saldo-anterior`, {
      ...auth,
      metodo: 'PUT',
      cuerpo: { categoriaId },
    }),
}

export const COLOR_PENDIENTE = '#adb5bd'

/** Mes anterior al del resumen, para nombrar el saldo ("noviembre 2026"). */
export function mesAnterior(r: { anio: number; mes: number }): { anio: number; mes: number } {
  return r.mes === 1 ? { anio: r.anio - 1, mes: 12 } : { anio: r.anio, mes: r.mes - 1 }
}

/** Un gasto lleva categoria y no tipo de ingreso; un ingreso, al reves. */
function limpiar(d: DatosMovimiento): DatosMovimiento {
  return {
    ...d,
    concepto: d.concepto.trim(),
    categoriaId: d.tipo === 'GASTO' ? d.categoriaId : null,
    tipoIngresoId: d.tipo === 'INGRESO' ? d.tipoIngresoId : null,
  }
}
