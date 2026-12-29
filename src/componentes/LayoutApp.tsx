import { NavLink, Outlet, useLocation } from 'react-router'

interface ItemNav {
  ruta: string
  texto: string
  icono: string
  pronto?: boolean
  /** Otras rutas en las que este item se ve activo (p. ej. Perfil en Configuracion). */
  tambien?: string[]
}

const ITEMS: ItemNav[] = [
  { ruta: '/', texto: 'Inicio', icono: '🏠' },
  { ruta: '/movimientos', texto: 'Movimientos', icono: '📒' },
  { ruta: '/ahorro', texto: 'Ahorro', icono: '🐷', pronto: true },
  { ruta: '/perfil', texto: 'Perfil', icono: '👤', tambien: ['/configuracion', '/invitaciones'] },
]

function Enlaces() {
  const { pathname } = useLocation()
  return ITEMS.map((item) =>
    item.pronto ? (
      <span key={item.ruta} className="nav-item deshabilitado" aria-disabled="true" title="Próximamente">
        <span className="icono-nav" aria-hidden="true">
          {item.icono}
        </span>
        {item.texto}
      </span>
    ) : (
      <NavLink
        key={item.ruta}
        to={item.ruta}
        end
        className={({ isActive }) => {
          const activo = isActive || item.tambien?.some((r) => pathname.startsWith(r))
          return `nav-item${activo ? ' activo' : ''}`
        }}
      >
        <span className="icono-nav" aria-hidden="true">
          {item.icono}
        </span>
        {item.texto}
      </NavLink>
    ),
  )
}

/** Marco de la app con sesion: cabecera, contenido y navegacion (abajo en celular, arriba en computador). */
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
