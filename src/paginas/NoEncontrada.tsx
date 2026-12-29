import { Link } from 'react-router'
import { LayoutAcceso } from '../componentes/LayoutAcceso'

export function NoEncontrada() {
  return (
    <LayoutAcceso titulo="Página no encontrada">
      <p className="texto-suave">La dirección que abriste no existe.</p>
      <Link to="/" className="boton boton-primario">
        Ir al inicio
      </Link>
    </LayoutAcceso>
  )
}
