import { useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { camposDeError, mensajeDeError } from '../lib/errores'
import { errorContrasena } from '../lib/validacion'
import { Alerta } from './Alerta'
import { BotonEnviar } from './BotonEnviar'
import { Campo } from './Campo'

export interface DatosFormularioCuenta {
  nombre: string
  correo: string
  contrasena: string
  codigo: string
}

interface Props {
  /** Etiqueta del campo de codigo (invitacion o inicial) */
  etiquetaCodigo: string
  ayudaCodigo?: string
  /** Nombre del campo de codigo en los errores del backend */
  campoCodigo: string
  enviar(datos: DatosFormularioCuenta): Promise<unknown>
  antes?: ReactNode
}

/** Formulario de crear cuenta, compartido por el registro con invitacion y el inicial. */
export function FormularioCuenta({ etiquetaCodigo, ayudaCodigo, campoCodigo, enviar, antes }: Props) {
  const navegar = useNavigate()
  const [datos, setDatos] = useState({ nombre: '', correo: '', contrasena: '', confirmar: '', codigo: '' })
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)

  const cambiar = (campo: keyof typeof datos) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setDatos({ ...datos, [campo]: e.target.value })

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault()
    setError(null)
    const locales: Record<string, string> = {}
    const problemaContrasena = errorContrasena(datos.contrasena)
    if (problemaContrasena) locales.contrasena = problemaContrasena
    if (datos.contrasena !== datos.confirmar) locales.confirmar = 'Las contraseñas no coinciden'
    setErrores(locales)
    if (Object.keys(locales).length > 0) return

    setCargando(true)
    try {
      await enviar({ nombre: datos.nombre, correo: datos.correo, contrasena: datos.contrasena, codigo: datos.codigo })
      navegar('/2fa/configurar')
    } catch (e) {
      setError(mensajeDeError(e))
      const campos = camposDeError(e)
      setErrores({ ...campos, codigo: campos[campoCodigo] ?? campos.codigo })
      setCargando(false)
    }
  }

  const completo = datos.nombre && datos.correo && datos.contrasena && datos.confirmar && datos.codigo

  return (
    <>
      {antes}
      {error && <Alerta tipo="error">{error}</Alerta>}
      <form onSubmit={alEnviar} noValidate>
        <Campo etiqueta="Nombre" autoComplete="name" value={datos.nombre} onChange={cambiar('nombre')} error={errores.nombre} />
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
          etiqueta="Contraseña"
          type="password"
          autoComplete="new-password"
          value={datos.contrasena}
          onChange={cambiar('contrasena')}
          error={errores.contrasena}
          ayuda="Mínimo 8 caracteres, con letras y números."
        />
        <Campo
          etiqueta="Confirmar contraseña"
          type="password"
          autoComplete="new-password"
          value={datos.confirmar}
          onChange={cambiar('confirmar')}
          error={errores.confirmar}
        />
        <Campo
          etiqueta={etiquetaCodigo}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          value={datos.codigo}
          onChange={cambiar('codigo')}
          error={errores.codigo}
          ayuda={ayudaCodigo}
        />
        <BotonEnviar cargando={cargando} disabled={!completo}>
          Crear cuenta
        </BotonEnviar>
      </form>
    </>
  )
}
