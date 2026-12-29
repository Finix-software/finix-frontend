import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { alExpirarSesion, ApiError } from '../lib/api'
import { authApi, type EstadoPaso, type SesionAbierta, type Usuario } from '../lib/authApi'
import { guardarSesion, limpiarSesion, tokenRenovacion } from '../lib/sesion'
import { AuthContext, type Paso2fa, type ValorAuth } from './contexto'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  // Si hay una sesion guardada, se revisa al abrir la app
  const [iniciando, setIniciando] = useState(() => tokenRenovacion() !== null)
  const [sinConexion, setSinConexion] = useState(false)
  const [paso, setPaso] = useState<Paso2fa | null>(null)
  const [codigosNuevos, setCodigosNuevos] = useState<string[] | null>(null)

  /** Renueva la sesion guardada y carga el perfil (solo actualiza estado al responder). */
  const cargarPerfil = useCallback(() => {
    authApi
      .perfil()
      .then(setUsuario)
      .catch((e: unknown) => {
        if (e instanceof ApiError && e.estado === 0) {
          setSinConexion(true) // se conserva la sesion para reintentar
        } else {
          limpiarSesion()
        }
      })
      .finally(() => setIniciando(false))
  }, [])

  useEffect(() => {
    alExpirarSesion(() => setUsuario(null))
    if (tokenRenovacion()) {
      cargarPerfil()
    }
    return () => alExpirarSesion(null)
  }, [cargarPerfil])

  const reintentar = useCallback(() => {
    setIniciando(true)
    setSinConexion(false)
    cargarPerfil()
  }, [cargarPerfil])

  const abrirSesion = useCallback((sesion: SesionAbierta) => {
    guardarSesion(sesion)
    setUsuario(sesion.usuario)
    setSinConexion(false)
    setPaso(null)
  }, [])

  const exigirPaso = useCallback(
    (estado: EstadoPaso): string => {
      if (!paso || paso.estado !== estado) {
        throw new ApiError(401, 'Tu sesión expiró. Inicia sesión de nuevo.')
      }
      return paso.token
    },
    [paso],
  )

  const valor = useMemo<ValorAuth>(
    () => ({
      usuario,
      iniciando,
      sinConexion,
      reintentar,
      paso,
      codigosNuevos,
      async registrar(datos) {
        const r = await authApi.registrar(datos)
        setPaso({ estado: r.estado, token: r.tokenTemporal })
        return r.estado
      },
      async registrarInicial(datos) {
        const r = await authApi.registrarInicial(datos)
        setPaso({ estado: r.estado, token: r.tokenTemporal })
        return r.estado
      },
      async ingresar(correo, contrasena) {
        const r = await authApi.ingresar(correo, contrasena)
        setPaso({ estado: r.estado, token: r.tokenTemporal })
        return r.estado
      },
      configurar2fa() {
        return authApi.configurar2fa(exigirPaso('CONFIGURAR_2FA'))
      },
      async activar2fa(codigo) {
        const r = await authApi.activar2fa(exigirPaso('CONFIGURAR_2FA'), codigo)
        setCodigosNuevos(r.codigosRecuperacion)
        abrirSesion(r.sesion)
      },
      async verificar2fa(codigo) {
        const r = await authApi.verificar2fa(exigirPaso('VERIFICAR_2FA'), codigo)
        abrirSesion(r.sesion)
        return r.codigosRecuperacionRestantes
      },
      descartarCodigos() {
        setCodigosNuevos(null)
      },
      actualizarUsuario(nuevo) {
        setUsuario(nuevo)
      },
      async salir() {
        const refresh = tokenRenovacion()
        limpiarSesion()
        setUsuario(null)
        setPaso(null)
        if (refresh) {
          await authApi.salir(refresh).catch(() => undefined)
        }
      },
    }),
    [usuario, iniciando, sinConexion, reintentar, paso, codigosNuevos, abrirSesion, exigirPaso],
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}
