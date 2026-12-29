import { ApiError } from './api'

export function mensajeDeError(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message
  }
  return 'Ocurrió un error inesperado. Intenta de nuevo.'
}

export function camposDeError(error: unknown): Record<string, string> {
  return error instanceof ApiError ? error.campos : {}
}
