import { useEffect, useState, type ReactNode } from 'react'

interface Props {
  cargando: boolean
  children: ReactNode
  disabled?: boolean
}

/**
 * Boton principal de un formulario. Si la respuesta tarda (el servidor gratuito se duerme),
 * avisa que puede demorar hasta un minuto.
 */
export function BotonEnviar({ cargando, children, disabled }: Props) {
  const [lento, setLento] = useState(false)

  useEffect(() => {
    if (!cargando) return
    const temporizador = setTimeout(() => setLento(true), 6000)
    return () => {
      clearTimeout(temporizador)
      setLento(false)
    }
  }, [cargando])

  return (
    <>
      <button type="submit" className="boton boton-primario" disabled={cargando || disabled}>
        {cargando ? 'Un momento…' : children}
      </button>
      {lento && (
        <p className="ayuda centrado texto-suave" role="status" style={{ marginTop: '0.5rem', fontSize: '0.85rem' }}>
          El servidor está despertando, puede tardar hasta un minuto.
        </p>
      )}
    </>
  )
}
