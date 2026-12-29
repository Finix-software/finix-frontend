import { solicitar } from './api'

export type EstadoInvitacion = 'PENDIENTE' | 'USADA' | 'VENCIDA' | 'CANCELADA' | 'ANULADA'

/** Se recibe una sola vez al crearla: el token del enlace y el codigo no se pueden volver a ver. */
export interface InvitacionCreada {
  id: number
  token: string
  codigo: string
  expiraEn: string
}

export interface InvitacionResumen {
  id: number
  nota: string | null
  estado: EstadoInvitacion
  creadaEn: string
  expiraEn: string
  usadaEn: string | null
  usadaPor: string | null
}

export const invitacionesApi = {
  crear: (nota: string) =>
    solicitar<InvitacionCreada>('/api/invitaciones', {
      metodo: 'POST',
      cuerpo: { nota: nota.trim() || null },
      autenticada: true,
    }),

  listar: () => solicitar<InvitacionResumen[]>('/api/invitaciones', { autenticada: true }),

  cancelar: (id: number) => solicitar<void>(`/api/invitaciones/${id}`, { metodo: 'DELETE', autenticada: true }),
}

/** Enlace que se comparte: abre el registro con la invitacion. */
export function enlaceInvitacion(origen: string, token: string): string {
  return `${origen.replace(/\/+$/, '')}/registro?inv=${encodeURIComponent(token)}`
}

/** Texto para compartir por WhatsApp, correo, etc. */
export function mensajeInvitacion(enlace: string, codigo: string): string {
  return `Te invito a Finix, para llevar tus finanzas personales.\n\n1. Abre este enlace: ${enlace}\n2. Tu código de invitación es: ${codigo}\n\nFunciona una sola vez.`
}
