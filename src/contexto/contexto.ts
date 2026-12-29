import { createContext } from 'react'
import type { Configuracion2fa, DatosRegistro, DatosRegistroInicial, EstadoPaso, Usuario } from '../lib/authApi'

/** Paso intermedio del 2FA despues de correo y contrasena (solo en memoria). */
export interface Paso2fa {
  estado: EstadoPaso
  token: string
}

export interface ValorAuth {
  usuario: Usuario | null
  /** true mientras se revisa si hay una sesion guardada al abrir la app */
  iniciando: boolean
  /** Hay sesion guardada pero el servidor no respondio */
  sinConexion: boolean
  reintentar(): void
  paso: Paso2fa | null
  /** Codigos de recuperacion recien generados, para mostrarlos una sola vez */
  codigosNuevos: string[] | null
  registrar(datos: DatosRegistro): Promise<EstadoPaso>
  registrarInicial(datos: DatosRegistroInicial): Promise<EstadoPaso>
  ingresar(correo: string, contrasena: string): Promise<EstadoPaso>
  configurar2fa(): Promise<Configuracion2fa>
  activar2fa(codigo: string): Promise<void>
  verificar2fa(codigo: string): Promise<number>
  descartarCodigos(): void
  actualizarUsuario(usuario: Usuario): void
  salir(): Promise<void>
}

export const AuthContext = createContext<ValorAuth | null>(null)
