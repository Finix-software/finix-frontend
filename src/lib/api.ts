import { guardarSesion, limpiarSesion, tokenAcceso, tokenRenovacion, type DatosSesion } from './sesion'

// URL base del backend (finix-backend). Se configura con VITE_API_URL en .env
export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

export class ApiError extends Error {
  readonly estado: number
  readonly campos: Record<string, string>

  constructor(estado: number, mensaje: string, campos: Record<string, string> = {}) {
    super(mensaje)
    this.name = 'ApiError'
    this.estado = estado
    this.campos = campos
  }
}

export interface Opciones {
  metodo?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  cuerpo?: unknown
  /** Token temporal del 2FA (se envia tal cual, sin renovar). */
  token?: string
  /** Usa el token de acceso de la sesion y lo renueva si hace falta. */
  autenticada?: boolean
}

const SIN_CONEXION = 'No pudimos conectar con el servidor. Revisa tu conexion e intenta de nuevo.'
const SESION_EXPIRADA = 'Tu sesion expiro. Inicia sesion de nuevo.'

let alExpirar: (() => void) | null = null
let renovando: Promise<ResultadoRenovacion> | null = null

export type ResultadoRenovacion = 'ok' | 'invalida' | 'sin-conexion'

/** Se llama cuando la sesion ya no se puede renovar (para volver al inicio de sesion). */
export function alExpirarSesion(funcion: (() => void) | null): void {
  alExpirar = funcion
}

/** Pide un token de acceso nuevo. Si varias peticiones lo necesitan a la vez, se hace una sola. */
export function renovarSesion(): Promise<ResultadoRenovacion> {
  if (!renovando) {
    renovando = (async (): Promise<ResultadoRenovacion> => {
      const refreshToken = tokenRenovacion()
      if (!refreshToken) {
        return 'invalida'
      }
      let respuesta: Response
      try {
        respuesta = await fetch(`${API_URL}/api/auth/refrescar`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        })
      } catch {
        // Sin conexion: se conserva la sesion para reintentar despues
        return 'sin-conexion'
      }
      if (!respuesta.ok) {
        limpiarSesion()
        return 'invalida'
      }
      guardarSesion((await respuesta.json()) as DatosSesion)
      return 'ok'
    })().finally(() => {
      renovando = null
    })
  }
  return renovando
}

/** Renueva y devuelve el token nuevo; lanza el error adecuado si no se puede. */
async function tokenRenovado(): Promise<string> {
  const resultado = await renovarSesion()
  const token = resultado === 'ok' ? tokenAcceso() : null
  if (token) {
    return token
  }
  if (resultado === 'sin-conexion') {
    throw new ApiError(0, SIN_CONEXION)
  }
  alExpirar?.()
  throw new ApiError(401, SESION_EXPIRADA)
}

export async function solicitar<T>(ruta: string, opciones: Opciones = {}): Promise<T> {
  let token = opciones.token ?? null
  if (opciones.autenticada) {
    token = tokenAcceso() ?? (await tokenRenovado())
  }

  let respuesta = await enviar(ruta, opciones, token)
  if (respuesta.status === 401 && opciones.autenticada) {
    respuesta = await enviar(ruta, opciones, await tokenRenovado())
  }

  if (!respuesta.ok) {
    if (respuesta.status === 401 && opciones.autenticada) {
      alExpirar?.()
      throw new ApiError(401, SESION_EXPIRADA)
    }
    throw await convertirError(respuesta)
  }
  if (respuesta.status === 204) {
    return undefined as T
  }
  return (await respuesta.json()) as T
}

async function enviar(ruta: string, opciones: Opciones, token: string | null): Promise<Response> {
  const cabeceras: Record<string, string> = {}
  if (opciones.cuerpo !== undefined) {
    cabeceras['Content-Type'] = 'application/json'
  }
  if (token) {
    cabeceras.Authorization = `Bearer ${token}`
  }
  try {
    return await fetch(`${API_URL}${ruta}`, {
      method: opciones.metodo ?? 'GET',
      headers: cabeceras,
      body: opciones.cuerpo !== undefined ? JSON.stringify(opciones.cuerpo) : undefined,
    })
  } catch {
    throw new ApiError(0, SIN_CONEXION)
  }
}

async function convertirError(respuesta: Response): Promise<ApiError> {
  try {
    const cuerpo = (await respuesta.json()) as { mensaje?: string; campos?: Record<string, string> }
    if (cuerpo.mensaje) {
      return new ApiError(respuesta.status, cuerpo.mensaje, cuerpo.campos ?? {})
    }
  } catch {
    // respuesta sin JSON
  }
  const mensajes: Record<number, string> = {
    401: 'No autorizado',
    403: 'No tienes permiso para hacer esto',
    404: 'No encontrado',
    423: 'Cuenta bloqueada temporalmente',
  }
  return new ApiError(respuesta.status, mensajes[respuesta.status] ?? 'Ocurrio un error. Intenta de nuevo.')
}
