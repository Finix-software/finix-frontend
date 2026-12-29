import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Alerta } from '../componentes/Alerta'
import { BotonEnviar } from '../componentes/BotonEnviar'
import { Campo } from '../componentes/Campo'
import { LayoutAcceso } from '../componentes/LayoutAcceso'
import { useAuth } from '../contexto/useAuth'
import { mensajeDeError } from '../lib/errores'

export function Ingresar() {
  const { ingresar } = useAuth()
  const navegar = useNavigate()
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setError(null)
    setCargando(true)
    try {
      const estado = await ingresar(correo, contrasena)
      navegar(estado === 'CONFIGURAR_2FA' ? '/2fa/configurar' : '/2fa/verificar')
    } catch (e) {
      setError(mensajeDeError(e))
    } finally {
      setCargando(false)
    }
  }

  return (
    <LayoutAcceso
      titulo="Iniciar sesión"
      subtitulo="Entra con tu correo y contraseña."
      pie={
        <>
          ¿No tienes cuenta?{' '}
          <Link to="/registro" style={{ color: 'var(--lime-cream)' }}>
            Crear cuenta
          </Link>
        </>
      }
    >
      {error && <Alerta tipo="error">{error}</Alerta>}
      <form onSubmit={enviar} noValidate>
        <Campo
          etiqueta="Correo"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          required
        />
        <Campo
          etiqueta="Contraseña"
          type="password"
          autoComplete="current-password"
          value={contrasena}
          onChange={(e) => setContrasena(e.target.value)}
          required
        />
        <BotonEnviar cargando={cargando} disabled={!correo || !contrasena}>
          Continuar
        </BotonEnviar>
      </form>
      <p className="centrado" style={{ marginTop: '1rem', marginBottom: 0 }}>
        <Link to="/recuperar">Olvidé mi contraseña</Link>
      </p>
    </LayoutAcceso>
  )
}
