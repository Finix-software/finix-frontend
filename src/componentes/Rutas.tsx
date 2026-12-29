import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../contexto/useAuth'
import { LayoutAcceso } from './LayoutAcceso'

function Cargando() {
  return (
    <LayoutAcceso titulo="Cargando…">
      <p className="texto-suave">Estamos preparando tu cuenta.</p>
    </LayoutAcceso>
  )
}

function SinConexion() {
  const { reintentar } = useAuth()
  return (
    <LayoutAcceso titulo="Sin conexión">
      <p className="texto-suave">No pudimos conectar con el servidor. Revisa tu conexión a internet.</p>
      <button type="button" className="boton boton-primario" onClick={reintentar}>
        Reintentar
      </button>
    </LayoutAcceso>
  )
}

/** Solo para personas con sesion iniciada. */
export function RutaPrivada({ children }: { children: ReactNode }) {
  const { usuario, iniciando, sinConexion } = useAuth()
  const ubicacion = useLocation()
  if (iniciando) {
    return <Cargando />
  }
  if (sinConexion && !usuario) {
    return <SinConexion />
  }
  if (!usuario) {
    return <Navigate to="/ingresar" replace state={{ desde: ubicacion.pathname }} />
  }
  return children
}

/** Pantallas de acceso: si ya hay sesion, se va al inicio. */
export function RutaPublica({ children }: { children: ReactNode }) {
  const { usuario, iniciando, codigosNuevos } = useAuth()
  if (iniciando) {
    return <Cargando />
  }
  if (usuario) {
    return <Navigate to={codigosNuevos ? '/2fa/codigos' : '/'} replace />
  }
  return children
}
