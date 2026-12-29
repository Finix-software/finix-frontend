import { Link, NavLink, Outlet } from 'react-router'

const SECCIONES = [
  { ruta: 'categorias', nombre: 'Categorías' },
  { ruta: 'presupuesto', nombre: 'Presupuesto' },
  { ruta: 'ingresos', nombre: 'Ingresos' },
]

/** Configuracion de las finanzas propias: categorias y grupos, presupuesto por mes y tipos de ingreso. */
export function Configuracion() {
  return (
    <>
      <Link to="/perfil" className="volver">
        ‹ Perfil
      </Link>
      <h1>Configurar mis finanzas</h1>
      <nav className="pestanas" aria-label="Secciones de configuración">
        {SECCIONES.map((s) => (
          <NavLink key={s.ruta} to={s.ruta} className={({ isActive }) => `pestana${isActive ? ' activa' : ''}`}>
            {s.nombre}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </>
  )
}
