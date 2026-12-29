import { solicitar } from './api'
import type { DatosSesion } from './sesion'

export type EstadoPaso = 'CONFIGURAR_2FA' | 'VERIFICAR_2FA'

export interface PasoSiguiente {
  estado: EstadoPaso
  tokenTemporal: string
  expiraEnSegundos: number
}

export interface Usuario {
  id: number
  nombre: string
  correo: string
  esAdmin: boolean
}

export interface SesionAbierta extends DatosSesion {
  usuario: Usuario
}

export interface Configuracion2fa {
  secreto: string
  otpauthUri: string
}

export interface Activacion2fa {
  codigosRecuperacion: string[]
  sesion: SesionAbierta
}

export interface Verificacion2fa {
  sesion: SesionAbierta
  codigosRecuperacionRestantes: number
}

interface DatosCuenta {
  nombre: string
  correo: string
  contrasena: string
}

/** Registro con enlace de invitacion: token del enlace + codigo de un solo uso. */
export interface DatosRegistro extends DatosCuenta {
  invitacion: string
  codigo: string
}

/** Primera cuenta (administradora) con el codigo inicial. */
export interface DatosRegistroInicial extends DatosCuenta {
  codigoInicial: string
}

export interface InvitacionPublica {
  vigente: boolean
  expiraEn: string | null
}

export const authApi = {
  registrar: (datos: DatosRegistro) =>
    solicitar<PasoSiguiente>('/api/auth/registro', { metodo: 'POST', cuerpo: datos }),

  registrarInicial: (datos: DatosRegistroInicial) =>
    solicitar<PasoSiguiente>('/api/auth/registro/inicial', { metodo: 'POST', cuerpo: datos }),

  consultarInvitacion: (token: string) =>
    solicitar<InvitacionPublica>(`/api/auth/invitacion/${encodeURIComponent(token)}`),

  ingresar: (correo: string, contrasena: string) =>
    solicitar<PasoSiguiente>('/api/auth/login', { metodo: 'POST', cuerpo: { correo, contrasena } }),

  configurar2fa: (token: string) =>
    solicitar<Configuracion2fa>('/api/auth/2fa/configurar', { metodo: 'POST', token }),

  activar2fa: (token: string, codigo: string) =>
    solicitar<Activacion2fa>('/api/auth/2fa/activar', { metodo: 'POST', token, cuerpo: { codigo } }),

  verificar2fa: (token: string, codigo: string) =>
    solicitar<Verificacion2fa>('/api/auth/2fa/verificar', { metodo: 'POST', token, cuerpo: { codigo } }),

  recuperar: (correo: string, codigo: string, nuevaContrasena: string) =>
    solicitar<void>('/api/auth/recuperar', { metodo: 'POST', cuerpo: { correo, codigo, nuevaContrasena } }),

  salir: (refreshToken: string) =>
    solicitar<void>('/api/auth/salir', { metodo: 'POST', cuerpo: { refreshToken } }),

  perfil: () => solicitar<Usuario>('/api/perfil', { autenticada: true }),

  actualizarPerfil: (nombre: string) =>
    solicitar<Usuario>('/api/perfil', { metodo: 'PUT', cuerpo: { nombre }, autenticada: true }),

  cambiarContrasena: (actual: string, nueva: string, codigo: string) =>
    solicitar<void>('/api/perfil/contrasena', {
      metodo: 'PUT',
      cuerpo: { actual, nueva, codigo },
      autenticada: true,
    }),
}
