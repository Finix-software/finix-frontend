import { NavLink, Outlet, useLocation } from 'react-router'
import { IconoNav, type NombreIcono } from './IconoNav'

interface ItemNav {
  ruta: string
  texto: string
  icono: NombreIcono
  pronto?: boolean
  /** Otras rutas en las que este item se ve activo (p. ej. Perfil en Configuracion). */
  tambien?: string[]
}

const ITEMS: ItemNav[] = [
  { ruta: '/', texto: 'Inicio', icono: 'inicio' },
  { ruta: '/movimientos', texto: 'Movimientos', icono: 'movimientos' },
  { ruta: '/facturas', texto: 'Facturas', icono: 'facturas', tambien: ['/facturas/'] },
  { ruta: '/ahorro', texto: 'Ahorro', icono: 'ahorro', tambien: ['/ahorro/'] },
  { ruta: '/perfil', texto: 'Perfil', icono: 'perfil', tambien: ['/configuracion', '/invitaciones'] },
]

function Enlaces() {
  const { pathname } = useLocation()
  return ITEMS.map((item) => {
    if (item.pronto) {
      return (
        <span
          key={item.ruta}
          className="nav-item deshabilitado"
          aria-disabled="true"
          aria-label={`${item.texto} (próximamente)`}
          title="Próximamente"
        >
          <IconoNav nombre={item.icono} />
          <span className="texto-nav">{item.texto}</span>
        </span>
      )
    }
    const activo =
      (item.ruta === '/' ? pathname === '/' : pathname === item.ruta) ||
      (item.tambien?.some((r) => pathname.startsWith(r)) ?? false)
    return (
      <NavLink
        key={item.ruta}
        to={item.ruta}
        end
        aria-label={item.texto}
        title={item.texto}
        aria-current={activo ? 'page' : undefined}
        className={`nav-item${activo ? ' activo' : ''}`}
      >
        <IconoNav nombre={item.icono} activo={activo} />
        <span className="texto-nav">{item.texto}</span>
      </NavLink>
    )
  })
}

/**
 * Marco de la app con sesion: cabecera, contenido y navegacion. En celular, barra inferior solo con
 * iconos (el activo dentro de un circulo); en computador, menu superior con texto.
 */
export function LayoutApp() {
  return (
    <div className="app">
      <header className="app-cabecera">
        <NavLink to="/" className="logo">
          Finix
        </NavLink>
        <nav className="nav-superior" aria-label="Principal">
          <Enlaces />
        </nav>
      </header>
      <main className="app-contenido">
        <Outlet />
      </main>
      <nav className="nav-inferior" aria-label="Principal">
        <Enlaces />
      </nav>
    </div>
  )
}
