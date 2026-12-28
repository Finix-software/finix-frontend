// URL base del backend (finix-backend). Se configura con VITE_API_URL en .env
export const API_URL: string =
  import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`)
  if (!response.ok) {
    throw new Error(`Error ${response.status} al llamar ${path}`)
  }
  return response.json() as Promise<T>
}

export interface HealthResponse {
  status: string
  service: string
  timestamp: string
}
