import { solicitar } from './api'

export interface Categoria {
  id: number
  nombre: string
  color: string
  grupoId: number
}

export interface Grupo {
  id: number
  nombre: string
  /** El grupo de ahorro no lleva categorias: se llena con los aportes a tus bolsillos. */
  esAhorro: boolean
  categorias: Categoria[]
}

export interface TipoIngreso {
  id: number
  nombre: string
}

export interface PorcentajeGrupo {
  grupoId: number
  nombre: string
  esAhorro: boolean
  /** Grupo eliminado: solo aparece en meses donde tenia porcentaje. */
  archivado: boolean
  porcentaje: number
}

/** PROPIO: se configuro ese mes. HEREDADO: viene de un mes anterior. INICIAL: valores iniciales. */
export type OrigenPresupuesto = 'PROPIO' | 'HEREDADO' | 'INICIAL'

export interface Presupuesto {
  anio: number
  mes: number
  origen: OrigenPresupuesto
  heredadoAnio: number | null
  heredadoMes: number | null
  total: number
  grupos: PorcentajeGrupo[]
}

export interface DatosCategoria {
  nombre: string
  grupoId: number
  color: string
}

const auth = { autenticada: true }

export const configuracionApi = {
  grupos: () => solicitar<Grupo[]>('/api/grupos', auth),
  crearGrupo: (nombre: string) =>
    solicitar<Grupo>('/api/grupos', { ...auth, metodo: 'POST', cuerpo: { nombre: nombre.trim() } }),
  renombrarGrupo: (id: number, nombre: string) =>
    solicitar<Grupo>(`/api/grupos/${id}`, { ...auth, metodo: 'PUT', cuerpo: { nombre: nombre.trim() } }),
  eliminarGrupo: (id: number) => solicitar<void>(`/api/grupos/${id}`, { ...auth, metodo: 'DELETE' }),

  crearCategoria: (datos: DatosCategoria) =>
    solicitar<Categoria>('/api/categorias', {
      ...auth,
      metodo: 'POST',
      cuerpo: { ...datos, nombre: datos.nombre.trim() },
    }),
  editarCategoria: (id: number, datos: DatosCategoria) =>
    solicitar<Categoria>(`/api/categorias/${id}`, {
      ...auth,
      metodo: 'PUT',
      cuerpo: { ...datos, nombre: datos.nombre.trim() },
    }),
  eliminarCategoria: (id: number) => solicitar<void>(`/api/categorias/${id}`, { ...auth, metodo: 'DELETE' }),

  presupuesto: (anio: number, mes: number) => solicitar<Presupuesto>(`/api/presupuesto/${anio}/${mes}`, auth),
  guardarPresupuesto: (anio: number, mes: number, porcentajes: { grupoId: number; porcentaje: number }[]) =>
    solicitar<Presupuesto>(`/api/presupuesto/${anio}/${mes}`, { ...auth, metodo: 'PUT', cuerpo: { porcentajes } }),

  tiposIngreso: () => solicitar<TipoIngreso[]>('/api/tipos-ingreso', auth),
  crearTipo: (nombre: string) =>
    solicitar<TipoIngreso>('/api/tipos-ingreso', { ...auth, metodo: 'POST', cuerpo: { nombre: nombre.trim() } }),
  renombrarTipo: (id: number, nombre: string) =>
    solicitar<TipoIngreso>(`/api/tipos-ingreso/${id}`, { ...auth, metodo: 'PUT', cuerpo: { nombre: nombre.trim() } }),
  eliminarTipo: (id: number) => solicitar<void>(`/api/tipos-ingreso/${id}`, { ...auth, metodo: 'DELETE' }),
}
