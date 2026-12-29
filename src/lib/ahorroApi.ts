import { solicitar } from './api'
import { nombreMes } from './presupuesto'

export type TipoMovimientoBolsillo = 'APORTE' | 'RETIRO' | 'RENDIMIENTO'

/**
 * saldo = saldoInicial + aportes + rendimientos - retiros; avance = % de la meta (null sin meta);
 * aportadoMes = aportes - retiros del mes en curso.
 */
export interface Bolsillo {
  id: number
  nombre: string
  color: string
  meta: number | null
  saldoInicial: number
  saldo: number
  avance: number | null
  archivado: boolean
  aportadoMes: number
  movimientos: number
}

export interface DatosBolsillo {
  nombre: string
  color: string
  meta: number | null
  saldoInicial: number | null
}

export interface MovimientoBolsillo {
  id: number
  bolsilloId: number
  bolsilloNombre: string | null
  bolsilloColor: string | null
  tipo: TipoMovimientoBolsillo
  monto: number
  /** AAAA-MM-DD */
  fecha: string
  concepto: string | null
}

export interface DatosMovimientoBolsillo {
  tipo: TipoMovimientoBolsillo
  monto: number
  fecha: string
  concepto: string | null
}

export interface Ahorro {
  totalAhorrado: number
  bolsillos: Bolsillo[]
}

export interface BolsilloDetalle {
  bolsillo: Bolsillo
  movimientos: MovimientoBolsillo[]
}

/** Lo del mes en el resumen: ahorrado = aportes - retiros; totalEnBolsillos = saldos al cierre del mes. */
export interface AhorroResumen {
  aportes: number
  retiros: number
  ahorrado: number
  totalEnBolsillos: number
}

const auth = { autenticada: true }

export const ahorroApi = {
  listar: () => solicitar<Ahorro>('/api/bolsillos', auth),
  detalle: (id: number) => solicitar<BolsilloDetalle>(`/api/bolsillos/${id}`, auth),
  crear: (datos: DatosBolsillo) =>
    solicitar<BolsilloDetalle>('/api/bolsillos', { ...auth, metodo: 'POST', cuerpo: limpiarBolsillo(datos) }),
  editar: (id: number, datos: DatosBolsillo) =>
    solicitar<BolsilloDetalle>(`/api/bolsillos/${id}`, { ...auth, metodo: 'PUT', cuerpo: limpiarBolsillo(datos) }),
  archivar: (id: number, archivado: boolean) =>
    solicitar<BolsilloDetalle>(`/api/bolsillos/${id}/archivar`, { ...auth, metodo: 'PUT', cuerpo: { archivado } }),
  eliminar: (id: number) => solicitar<void>(`/api/bolsillos/${id}`, { ...auth, metodo: 'DELETE' }),

  mover: (bolsilloId: number, datos: DatosMovimientoBolsillo) =>
    solicitar<BolsilloDetalle>(`/api/bolsillos/${bolsilloId}/movimientos`, {
      ...auth,
      metodo: 'POST',
      cuerpo: limpiarMovimiento(datos),
    }),
  editarMovimiento: (id: number, datos: DatosMovimientoBolsillo) =>
    solicitar<BolsilloDetalle>(`/api/movimientos-bolsillo/${id}`, {
      ...auth,
      metodo: 'PUT',
      cuerpo: limpiarMovimiento(datos),
    }),
  eliminarMovimiento: (id: number) =>
    solicitar<BolsilloDetalle>(`/api/movimientos-bolsillo/${id}`, { ...auth, metodo: 'DELETE' }),
  /** Aportes y retiros de un mes, para la lista de Movimientos. */
  delMes: (anio: number, mes: number) =>
    solicitar<MovimientoBolsillo[]>(`/api/movimientos-bolsillo/${anio}/${mes}`, auth),
}

function limpiarBolsillo(d: DatosBolsillo): DatosBolsillo {
  return { ...d, nombre: d.nombre.trim() }
}

function limpiarMovimiento(d: DatosMovimientoBolsillo): DatosMovimientoBolsillo {
  const concepto = d.concepto?.trim()
  return { ...d, concepto: concepto ? concepto : null }
}

export const TIPOS_BOLSILLO: { valor: TipoMovimientoBolsillo; texto: string; verbo: string }[] = [
  { valor: 'APORTE', texto: 'Aporte', verbo: 'Aportar' },
  { valor: 'RETIRO', texto: 'Retiro', verbo: 'Retirar' },
  { valor: 'RENDIMIENTO', texto: 'Rendimiento', verbo: 'Rendimiento' },
]

export function textoTipo(tipo: TipoMovimientoBolsillo): string {
  return TIPOS_BOLSILLO.find((t) => t.valor === tipo)?.texto ?? tipo
}

/** "+" si sube el saldo del bolsillo (aporte o rendimiento), "−" si lo baja (retiro). */
export function signoEnBolsillo(tipo: TipoMovimientoBolsillo): '+' | '−' {
  return tipo === 'RETIRO' ? '−' : '+'
}

/** Cuanto falta para la meta (0 si ya se cumplio); null si el bolsillo no tiene meta. */
export function faltaParaMeta(b: Pick<Bolsillo, 'meta' | 'saldo'>): number | null {
  if (b.meta === null) return null
  return Math.max(0, b.meta - b.saldo)
}

/** Movimientos (ya ordenados del mas reciente al mas antiguo) agrupados por mes: "Diciembre 2026". */
export function agruparPorMes<T extends { fecha: string }>(lista: T[]): { clave: string; titulo: string; items: T[] }[] {
  const grupos: { clave: string; titulo: string; items: T[] }[] = []
  for (const item of lista) {
    const clave = item.fecha.slice(0, 7)
    const ultimo = grupos[grupos.length - 1]
    if (ultimo?.clave === clave) {
      ultimo.items.push(item)
    } else {
      const titulo = nombreMes({ anio: Number(clave.slice(0, 4)), mes: Number(clave.slice(5, 7)) })
      grupos.push({ clave, titulo, items: [item] })
    }
  }
  return grupos
}
