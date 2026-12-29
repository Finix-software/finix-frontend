import { useCallback, useRef, useState, type ReactNode } from 'react'
import { Confirmacion } from './Confirmacion'

export interface Pregunta {
  titulo: string
  mensaje: ReactNode
  textoConfirmar: string
  textoCancelar?: string
  icono?: string
  peligro?: boolean
}

/**
 * Reemplazo de window.confirm con el dialogo de la app:
 *   const [preguntar, confirmacion] = useConfirmacion()
 *   if (!(await preguntar({ ... }))) return
 * y se pinta {confirmacion} en el componente.
 */
export function useConfirmacion(): [(pregunta: Pregunta) => Promise<boolean>, ReactNode] {
  const [pregunta, setPregunta] = useState<Pregunta | null>(null)
  const resolver = useRef<((respuesta: boolean) => void) | null>(null)

  const preguntar = useCallback((nueva: Pregunta) => {
    resolver.current?.(false)
    setPregunta(nueva)
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve
    })
  }, [])

  const responder = useCallback((respuesta: boolean) => {
    resolver.current?.(respuesta)
    resolver.current = null
    setPregunta(null)
  }, [])

  const cancelar = useCallback(() => responder(false), [responder])

  const elemento = pregunta && (
    <Confirmacion
      titulo={pregunta.titulo}
      textoConfirmar={pregunta.textoConfirmar}
      textoCancelar={pregunta.textoCancelar}
      icono={pregunta.icono}
      peligro={pregunta.peligro}
      alConfirmar={() => responder(true)}
      alCancelar={cancelar}
    >
      <p>{pregunta.mensaje}</p>
    </Confirmacion>
  )

  return [preguntar, elemento]
}
