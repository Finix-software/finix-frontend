import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { alExpirarSesion, ApiError, solicitar } from './api'
import { configurarAlmacen, guardarSesion, limpiarSesion, tokenAcceso, tokenRenovacion, type Almacen } from './sesion'

function almacenEnMemoria(): Almacen {
  const datos = new Map<string, string>()
  return {
    getItem: (k) => datos.get(k) ?? null,
    setItem: (k, v) => void datos.set(k, v),
    removeItem: (k) => void datos.delete(k),
  }
}

function respuesta(estado: number, cuerpo?: unknown): Response {
  return new Response(cuerpo === undefined ? null : JSON.stringify(cuerpo), {
    status: estado,
    headers: { 'Content-Type': 'application/json' },
  })
}

const sesionNueva = (n: number) => ({
  accessToken: `acceso-${n}`,
  refreshToken: `renovacion-${n}`,
  accesoExpiraEnSegundos: 900,
})

describe('sesion', () => {
  beforeEach(() => configurarAlmacen(almacenEnMemoria()))

  it('el token de acceso vence 30 s antes de su hora real', () => {
    guardarSesion(sesionNueva(1), 0)
    expect(tokenAcceso(0)).toBe('acceso-1')
    expect(tokenAcceso(869_000)).toBe('acceso-1')
    expect(tokenAcceso(871_000)).toBeNull()
    expect(tokenRenovacion()).toBe('renovacion-1')
  })

  it('limpiar borra ambos tokens', () => {
    guardarSesion(sesionNueva(1))
    limpiarSesion()
    expect(tokenAcceso()).toBeNull()
    expect(tokenRenovacion()).toBeNull()
  })
})

describe('solicitar', () => {
  const fetchFalso = vi.fn<typeof fetch>()

  beforeEach(() => {
    configurarAlmacen(almacenEnMemoria())
    fetchFalso.mockReset()
    vi.stubGlobal('fetch', fetchFalso)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    alExpirarSesion(null)
  })

  it('envia el token de acceso vigente', async () => {
    guardarSesion(sesionNueva(1))
    fetchFalso.mockResolvedValueOnce(respuesta(200, { id: 1 }))

    await solicitar('/api/perfil', { autenticada: true })

    const [, init] = fetchFalso.mock.calls[0]
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer acceso-1')
  })

  it('si recibe 401 renueva la sesion una vez y reintenta', async () => {
    guardarSesion(sesionNueva(1))
    fetchFalso
      .mockResolvedValueOnce(respuesta(401))
      .mockResolvedValueOnce(respuesta(200, sesionNueva(2)))
      .mockResolvedValueOnce(respuesta(200, { id: 1 }))

    await expect(solicitar('/api/perfil', { autenticada: true })).resolves.toEqual({ id: 1 })
    expect(fetchFalso.mock.calls[1][0]).toContain('/api/auth/refrescar')
    expect(tokenRenovacion()).toBe('renovacion-2')
  })

  it('varias peticiones a la vez comparten una sola renovacion', async () => {
    configurarAlmacen(almacenEnMemoria())
    guardarSesion({ ...sesionNueva(1), accesoExpiraEnSegundos: 0 }) // acceso vencido
    fetchFalso.mockImplementation(async (url) =>
      String(url).includes('/refrescar') ? respuesta(200, sesionNueva(2)) : respuesta(200, { ok: true }),
    )

    await Promise.all([
      solicitar('/api/perfil', { autenticada: true }),
      solicitar('/api/perfil', { autenticada: true }),
      solicitar('/api/perfil', { autenticada: true }),
    ])

    const renovaciones = fetchFalso.mock.calls.filter(([url]) => String(url).includes('/refrescar'))
    expect(renovaciones).toHaveLength(1)
  })

  it('si la renovacion falla, limpia la sesion y avisa', async () => {
    guardarSesion({ ...sesionNueva(1), accesoExpiraEnSegundos: 0 })
    fetchFalso.mockResolvedValueOnce(respuesta(401))
    const expiro = vi.fn()
    alExpirarSesion(expiro)

    await expect(solicitar('/api/perfil', { autenticada: true })).rejects.toMatchObject({ estado: 401 })
    expect(expiro).toHaveBeenCalledOnce()
    expect(tokenRenovacion()).toBeNull()
  })

  it('sin conexion conserva la sesion y no la da por expirada', async () => {
    guardarSesion({ ...sesionNueva(1), accesoExpiraEnSegundos: 0 })
    fetchFalso.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const expiro = vi.fn()
    alExpirarSesion(expiro)

    await expect(solicitar('/api/perfil', { autenticada: true })).rejects.toMatchObject({ estado: 0 })
    expect(expiro).not.toHaveBeenCalled()
    expect(tokenRenovacion()).toBe('renovacion-1')
  })

  it('convierte el mensaje de error del backend', async () => {
    fetchFalso.mockResolvedValueOnce(
      respuesta(400, { mensaje: 'El correo no es válido', campos: { correo: 'El correo no es válido' } }),
    )

    const error = await solicitar('/api/auth/login', { metodo: 'POST', cuerpo: {} }).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).message).toBe('El correo no es válido')
    expect((error as ApiError).campos.correo).toBe('El correo no es válido')
  })
})
