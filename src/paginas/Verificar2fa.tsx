import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { Alerta } from '../componentes/Alerta'
import { BotonEnviar } from '../componentes/BotonEnviar'
import { Campo } from '../componentes/Campo'
import { LayoutAcceso } from '../componentes/LayoutAcceso'
import { useAuth } from '../contexto/useAuth'
import { mensajeDeError } from '../lib/errores'
import { limpiarCodigo } from '../lib/validacion'

/** Segundo paso del inicio de sesion: codigo de 6 digitos o codigo de recuperacion. */
export function Verificar2fa() {
  const { paso, verificar2fa } = useAuth()
  const navegar = useNavigate()
  const [usarRecuperacion, setUsarRecuperacion] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)

  if (paso?.estado !== 'VERIFICAR_2FA') {
    return <Navigate to="/ingresar" replace />
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setError(null)
    setCargando(true)
    try {
      const restantes = await verificar2fa(codigo)
      navegar('/', { replace: true, state: usarRecuperacion ? { codigosRestantes: restantes } : undefined })
    } catch (e) {
      setError(mensajeDeError(e))
      setCodigo('')
      setCargando(false)
    }
  }

  const valido = usarRecuperacion ? codigo.replace(/[\s-]/g, '').length === 8 : codigo.length === 6

  return (
    <LayoutAcceso
      titulo="Código de verificación"
      subtitulo={
        usarRecuperacion
          ? 'Escribe uno de tus códigos de recuperación (XXXX-XXXX).'
          : 'Abre tu app autenticadora y escribe el código de 6 dígitos.'
      }
      pie={
        <Link to="/ingresar" style={{ color: 'var(--lime-cream)' }}>
          Volver
        </Link>
      }
    >
      {error && <Alerta tipo="error">{error}</Alerta>}
      <form onSubmit={enviar} noValidate>
        {usarRecuperacion ? (
          <Campo
            etiqueta="Código de recuperación"
            className="codigo-input"
            autoCapitalize="characters"
            autoComplete="off"
            placeholder="XXXX-XXXX"
            maxLength={9}
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.toUpperCase())}
            autoFocus
          />
        ) : (
          <Campo
            etiqueta="Código de 6 dígitos"
            className="codigo-input"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000"
            value={codigo}
            onChange={(e) => setCodigo(limpiarCodigo(e.target.value))}
            autoFocus
          />
        )}
        <BotonEnviar cargando={cargando} disabled={!valido}>
          Entrar
        </BotonEnviar>
      </form>
      <p className="centrado" style={{ marginTop: '1rem', marginBottom: 0 }}>
        <button
          type="button"
          className="boton boton-texto"
          onClick={() => {
            setUsarRecuperacion(!usarRecuperacion)
            setCodigo('')
            setError(null)
          }}
        >
          {usarRecuperacion ? 'Usar el código de mi app' : 'Perdí mi celular: usar código de recuperación'}
        </button>
      </p>
    </LayoutAcceso>
  )
}
