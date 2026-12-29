import { useEffect, useId, type ReactNode } from 'react'

interface Props {
  titulo: string
  alCerrar(): void
  children: ReactNode
}

/** Ventana para editar algo sin salir de la pantalla. Se cierra con Escape o tocando fuera. */
export function Dialogo({ titulo, alCerrar, children }: Props) {
  const idTitulo = useId()

  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape') alCerrar()
    }
    document.addEventListener('keydown', alTeclear)
    return () => document.removeEventListener('keydown', alTeclear)
  }, [alCerrar])

  return (
    <div
      className="dialogo-fondo"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) alCerrar()
      }}
    >
      <div className="dialogo dialogo-formulario" role="dialog" aria-modal="true" aria-labelledby={idTitulo}>
        <h2 id={idTitulo}>{titulo}</h2>
        {children}
      </div>
    </div>
  )
}
