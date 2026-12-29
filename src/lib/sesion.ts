// Guarda la sesion del usuario.
// - El token de acceso (15 min) vive solo en memoria.
// - El token de renovacion (30 dias) se guarda en el navegador para no pedir
//   contrasena y codigo cada vez que se abre la app.

export interface Almacen {
  getItem(clave: string): string | null
  setItem(clave: string, valor: string): void
  removeItem(clave: string): void
}

export interface DatosSesion {
  accessToken: string
  refreshToken: string
  accesoExpiraEnSegundos: number
}

const CLAVE_RENOVACION = 'finix.renovacion'
/** Se renueva un poco antes de que venza para no fallar a mitad de una peticion. */
const MARGEN_MS = 30_000

let almacenPersonalizado: Almacen | null = null
let acceso: { token: string; expiraEn: number } | null = null

function almacen(): Almacen {
  return almacenPersonalizado ?? globalThis.localStorage
}

/** Permite usar otro almacen (las pruebas usan uno en memoria). */
export function configurarAlmacen(nuevo: Almacen | null): void {
  almacenPersonalizado = nuevo
}

export function guardarSesion(datos: DatosSesion, ahora: number = Date.now()): void {
  acceso = { token: datos.accessToken, expiraEn: ahora + datos.accesoExpiraEnSegundos * 1000 }
  almacen().setItem(CLAVE_RENOVACION, datos.refreshToken)
}

/** Token de acceso vigente, o null si no hay o esta por vencer. */
export function tokenAcceso(ahora: number = Date.now()): string | null {
  if (!acceso || acceso.expiraEn - MARGEN_MS <= ahora) {
    return null
  }
  return acceso.token
}

export function tokenRenovacion(): string | null {
  return almacen().getItem(CLAVE_RENOVACION)
}

export function limpiarSesion(): void {
  acceso = null
  almacen().removeItem(CLAVE_RENOVACION)
}
