import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface Props {
  titulo: string
  children: ReactNode
  /** Texto del boton que confirma (p. ej. "Quitar pago"). */
  textoConfirmar: string
  /** Texto del boton que sale sin hacer nada (por defecto "Cancelar"). */
  textoCancelar?: string
  icono?: string
  /** Accion que borra algo: el boton de confirmar va en rojo. */
  peligro?: boolean
  cargando?: boolean
  alConfirmar(): void
  alCancelar(): void
}

/**
 * Pregunta de confirmacion propia de la app (en lugar de la ventana del navegador): centrada en la
 * pantalla, con el foco en Cancelar para no confirmar sin querer. Se cierra con Escape o tocando fuera.
 */
export function Confirmacion({
  titulo,
  children,
  textoConfirmar,
  textoCancelar = 'Cancelar',
  icono = '⚠️',
  peligro = false,
  cargando = false,
  alConfirmar,
  alCancelar,
}: Props) {
  const idTitulo = useId()
  const idTexto = useId()
  const cancelar = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    cancelar.current?.focus()
    // En captura y sin propagar: si hay un formulario abierto debajo, Escape solo cierra la confirmacion
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        alCancelar()
      }
    }
    document.addEventListener('keydown', alTeclear, true)
    return () => document.removeEventListener('keydown', alTeclear, true)
  }, [alCancelar])

  // Va directo en <body> para quedar encima de cualquier otro dialogo
  return createPortal(
    <div
      className="dialogo-fondo confirmacion-fondo"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !cargando) alCancelar()
      }}
    >
      <div
        className="dialogo confirmacion"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={idTexto}
      >
        <div className={`icono${peligro ? ' icono-peligro' : ''}`} aria-hidden="true">
          {icono}
        </div>
        <h2 id={idTitulo}>{titulo}</h2>
        <div id={idTexto} className="texto-confirmacion">
          {children}
        </div>
        <div className="botones-confirmacion">
          <button ref={cancelar} type="button" className="boton boton-secundario" disabled={cargando} onClick={alCancelar}>
            {textoCancelar}
          </button>
          <button
            type="button"
            className={`boton ${peligro ? 'boton-peligro-solido' : 'boton-primario'}`}
            disabled={cargando}
            onClick={alConfirmar}
          >
            {cargando ? 'Un momento…' : textoConfirmar}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
