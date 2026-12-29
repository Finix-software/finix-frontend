import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Alerta } from '../componentes/Alerta'
import { BotonEnviar } from '../componentes/BotonEnviar'
import { Campo } from '../componentes/Campo'
import { LayoutAcceso } from '../componentes/LayoutAcceso'
import { authApi } from '../lib/authApi'
import { camposDeError, mensajeDeError } from '../lib/errores'
import { errorContrasena } from '../lib/validacion'

/** Olvide mi contrasena: correo + codigo 2FA (o de recuperacion) + nueva contrasena. */
export function Recuperar() {
  const [datos, setDatos] = useState({ correo: '', codigo: '', nueva: '', confirmar: '' })
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [listo, setListo] = useState(false)
  const [cargando, setCargando] = useState(false)

  const cambiar = (campo: keyof typeof datos) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setDatos({ ...datos, [campo]: e.target.value })

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setError(null)
    const locales: Record<string, string> = {}
    const problema = errorContrasena(datos.nueva)
    if (problema) locales.nuevaContrasena = problema
    if (datos.nueva !== datos.confirmar) locales.confirmar = 'Las contraseñas no coinciden'
    setErrores(locales)
    if (Object.keys(locales).length > 0) return

    setCargando(true)
    try {
      await authApi.recuperar(datos.correo, datos.codigo, datos.nueva)
      setListo(true)
    } catch (e) {
      setError(mensajeDeError(e))
      setErrores(camposDeError(e))
      setDatos({ ...datos, codigo: '' })
    } finally {
      setCargando(false)
    }
  }

  if (listo) {
    return (
      <LayoutAcceso titulo="Contraseña actualizada">
        <Alerta tipo="exito">Ya puedes iniciar sesión con tu nueva contraseña. Cerramos tus otras sesiones.</Alerta>
        <Link to="/ingresar" className="boton boton-primario">
          Iniciar sesión
        </Link>
      </LayoutAcceso>
    )
  }

  const completo = datos.correo && datos.codigo && datos.nueva && datos.confirmar

  return (
    <LayoutAcceso
      titulo="Recuperar contraseña"
      subtitulo="Usa tu correo y el código de 6 dígitos de tu app autenticadora."
      pie={
        <Link to="/ingresar" style={{ color: 'var(--lime-cream)' }}>
          Volver a iniciar sesión
        </Link>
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
          value={datos.correo}
          onChange={cambiar('correo')}
          error={errores.correo}
        />
        <Campo
          etiqueta="Código de verificación"
          autoComplete="one-time-code"
          autoCapitalize="characters"
          maxLength={9}
          value={datos.codigo}
          onChange={cambiar('codigo')}
          error={errores.codigo}
          ayuda="El de 6 dígitos de tu app, o un código de recuperación si perdiste el celular."
        />
        <Campo
          etiqueta="Nueva contraseña"
          type="password"
          autoComplete="new-password"
          value={datos.nueva}
          onChange={cambiar('nueva')}
          error={errores.nuevaContrasena}
          ayuda="Mínimo 8 caracteres, con letras y números."
        />
        <Campo
          etiqueta="Confirmar nueva contraseña"
          type="password"
          autoComplete="new-password"
          value={datos.confirmar}
          onChange={cambiar('confirmar')}
          error={errores.confirmar}
        />
        <BotonEnviar cargando={cargando} disabled={!completo}>
          Cambiar contraseña
        </BotonEnviar>
      </form>
    </LayoutAcceso>
  )
}
