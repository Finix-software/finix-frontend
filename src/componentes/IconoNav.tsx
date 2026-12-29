import type { ReactNode } from 'react'

export type NombreIcono = 'inicio' | 'movimientos' | 'facturas' | 'ahorro' | 'perfil'

/** Trazos de cada icono (estilo de linea, 24x24). */
const TRAZOS: Record<NombreIcono, ReactNode> = {
  inicio: (
    <path d="M4 10.4 12 4l8 6.4V19a1 1 0 0 1-1 1h-4.25v-5.5h-5.5V20H5a1 1 0 0 1-1-1z" />
  ),
  movimientos: <path d="M5 20v-6M10 20V9M15 20v-8M20 20V5" />,
  facturas: (
    <>
      <path d="M6 3.5h12v17l-3-1.8-3 1.8-3-1.8-3 1.8z" />
      <path d="M9 8.5h6M9 12h6M9 15.5h3.5" />
    </>
  ),
  ahorro: (
    <>
      <rect x="3.5" y="6.5" width="17" height="13" rx="2.5" />
      <path d="M3.5 10.5h17M7 6.5l8.5-3 1.2 3" />
      <circle cx="16.25" cy="15" r="1" />
    </>
  ),
  perfil: (
    <>
      <circle cx="12" cy="8.25" r="3.75" />
      <path d="M4.75 20c.6-3.6 3.6-6 7.25-6s6.65 2.4 7.25 6" />
    </>
  ),
}

/** Icono de linea del menu principal; toma el color del texto. */
export function IconoNav({ nombre, activo = false }: { nombre: NombreIcono; activo?: boolean }) {
  return (
    <svg
      className="icono-nav"
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill={activo && nombre === 'inicio' ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={activo ? 2 : 1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {TRAZOS[nombre]}
    </svg>
  )
}
