import type { ReactNode } from 'react'

interface Props {
  titulo: string
  subtitulo?: ReactNode
  children: ReactNode
  pie?: ReactNode
}

/** Marco de las pantallas sin sesion: fondo con la paleta y tarjeta centrada. */
export function LayoutAcceso({ titulo, subtitulo, children, pie }: Props) {
  return (
    <main className="acceso">
      <div className="acceso-marca">
        <span className="logo">Finix</span>
        <span className="lema">Tus finanzas personales, claras</span>
      </div>
      <section className="acceso-tarjeta" aria-labelledby="titulo-acceso">
        <h1 id="titulo-acceso">{titulo}</h1>
        {subtitulo && <p className="texto-suave">{subtitulo}</p>}
        {children}
      </section>
      {pie && <div className="acceso-pie" style={{ color: '#dbe5c4' }}>{pie}</div>}
    </main>
  )
}
