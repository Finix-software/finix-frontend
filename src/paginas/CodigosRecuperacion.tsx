import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { Alerta } from '../componentes/Alerta'
import { LayoutAcceso } from '../componentes/LayoutAcceso'
import { useAuth } from '../contexto/useAuth'

/** Muestra una sola vez los 10 codigos de recuperacion recien generados. */
export function CodigosRecuperacion() {
  const { codigosNuevos, descartarCodigos, usuario } = useAuth()
  const navegar = useNavigate()
  const [guardados, setGuardados] = useState(false)
  const [copiado, setCopiado] = useState(false)

  if (!codigosNuevos) {
    return <Navigate to="/" replace />
  }

  const texto = [
    'Finix - Códigos de recuperación',
    `Cuenta: ${usuario?.correo ?? ''}`,
    'Cada código sirve una sola vez si pierdes tu app autenticadora.',
    '',
    ...codigosNuevos,
  ].join('\n')

  async function copiar() {
    await navigator.clipboard.writeText(texto)
    setCopiado(true)
  }

  function descargar() {
    const url = URL.createObjectURL(new Blob([texto], { type: 'text/plain;charset=utf-8' }))
    const enlace = document.createElement('a')
    enlace.href = url
    enlace.download = 'finix-codigos-recuperacion.txt'
    enlace.click()
    URL.revokeObjectURL(url)
  }

  function continuar() {
    descartarCodigos()
    navegar('/', { replace: true })
  }

  return (
    <LayoutAcceso titulo="Guarda tus códigos" subtitulo="Verificación en dos pasos activada.">
      <Alerta tipo="aviso">
        Si pierdes tu celular, estos códigos son la única forma de entrar o recuperar tu contraseña. Cada uno sirve una
        vez. <strong>No volverás a verlos.</strong>
      </Alerta>
      <ul className="lista-codigos" aria-label="Códigos de recuperación">
        {codigosNuevos.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <div className="fila-botones" style={{ marginBottom: '1rem' }}>
        <button type="button" className="boton boton-secundario" onClick={copiar}>
          {copiado ? '✓ Copiados' : 'Copiar'}
        </button>
        <button type="button" className="boton boton-secundario" onClick={descargar}>
          Descargar .txt
        </button>
      </div>
      <label className="casilla">
        <input type="checkbox" checked={guardados} onChange={(e) => setGuardados(e.target.checked)} />
        Ya guardé mis códigos en un lugar seguro
      </label>
      <button type="button" className="boton boton-primario" disabled={!guardados} onClick={continuar}>
        Entrar a Finix
      </button>
    </LayoutAcceso>
  )
}
