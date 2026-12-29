import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Alerta } from '../componentes/Alerta'
import { BotonEnviar } from '../componentes/BotonEnviar'
import { Campo } from '../componentes/Campo'
import { useAuth } from '../contexto/useAuth'
import { authApi } from '../lib/authApi'
import { camposDeError, mensajeDeError } from '../lib/errores'
import { errorContrasena, limpiarCodigo } from '../lib/validacion'

function EditarNombre() {
  const { usuario, actualizarUsuario } = useAuth()
  const [nombre, setNombre] = useState(usuario?.nombre ?? '')
  const [mensaje, setMensaje] = useState<{ tipo: 'exito' | 'error'; texto: string } | null>(null)
  const [cargando, setCargando] = useState(false)

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setMensaje(null)
    setCargando(true)
    try {
      actualizarUsuario(await authApi.actualizarPerfil(nombre))
      setMensaje({ tipo: 'exito', texto: 'Nombre actualizado' })
    } catch (e) {
      setMensaje({ tipo: 'error', texto: mensajeDeError(e) })
    } finally {
      setCargando(false)
    }
  }

  return (
    <form className="tarjeta" onSubmit={enviar} noValidate>
      <h2>Tus datos</h2>
      <div className="dato">
        <span className="etiqueta">Correo</span>
        <span className="valor">{usuario?.correo}</span>
      </div>
      {mensaje && <Alerta tipo={mensaje.tipo}>{mensaje.texto}</Alerta>}
      <Campo etiqueta="Nombre" autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} />
      <BotonEnviar cargando={cargando} disabled={!nombre.trim() || nombre.trim() === usuario?.nombre}>
        Guardar nombre
      </BotonEnviar>
    </form>
  )
}

function CambiarContrasena() {
  const vacio = { actual: '', nueva: '', confirmar: '', codigo: '' }
  const [datos, setDatos] = useState(vacio)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [mensaje, setMensaje] = useState<{ tipo: 'exito' | 'error'; texto: string } | null>(null)
  const [cargando, setCargando] = useState(false)

  const cambiar = (campo: keyof typeof datos) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setDatos({ ...datos, [campo]: campo === 'codigo' ? limpiarCodigo(e.target.value) : e.target.value })

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setMensaje(null)
    const locales: Record<string, string> = {}
    const problema = errorContrasena(datos.nueva)
    if (problema) locales.nueva = problema
    if (datos.nueva !== datos.confirmar) locales.confirmar = 'Las contraseñas no coinciden'
    setErrores(locales)
    if (Object.keys(locales).length > 0) return

    setCargando(true)
    try {
      await authApi.cambiarContrasena(datos.actual, datos.nueva, datos.codigo)
      setDatos(vacio)
      setMensaje({ tipo: 'exito', texto: 'Contraseña cambiada. Cerramos tus sesiones en otros dispositivos.' })
    } catch (e) {
      setMensaje({ tipo: 'error', texto: mensajeDeError(e) })
      setErrores(camposDeError(e))
      setDatos({ ...datos, codigo: '' })
    } finally {
      setCargando(false)
    }
  }

  const completo = datos.actual && datos.nueva && datos.confirmar && datos.codigo.length === 6

  return (
    <form className="tarjeta" onSubmit={enviar} noValidate>
      <h2>Cambiar contraseña</h2>
      {mensaje && <Alerta tipo={mensaje.tipo}>{mensaje.texto}</Alerta>}
      <Campo
        etiqueta="Contraseña actual"
        type="password"
        autoComplete="current-password"
        value={datos.actual}
        onChange={cambiar('actual')}
        error={errores.actual}
      />
      <Campo
        etiqueta="Nueva contraseña"
        type="password"
        autoComplete="new-password"
        value={datos.nueva}
        onChange={cambiar('nueva')}
        error={errores.nueva}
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
      <Campo
        etiqueta="Código de 6 dígitos de tu app"
        inputMode="numeric"
        autoComplete="one-time-code"
        value={datos.codigo}
        onChange={cambiar('codigo')}
        error={errores.codigo}
      />
      <BotonEnviar cargando={cargando} disabled={!completo}>
        Cambiar contraseña
      </BotonEnviar>
    </form>
  )
}

export function Perfil() {
  const { salir, usuario } = useAuth()
  const navegar = useNavigate()

  async function cerrarSesion() {
    await salir()
    navegar('/ingresar', { replace: true })
  }

  return (
    <>
      <h1>Perfil</h1>
      <div className="tarjeta">
        <h2>Mis finanzas</h2>
        <p className="texto-suave">Tus categorías y grupos, el porcentaje de cada grupo por mes y tus tipos de ingreso.</p>
        <Link to="/configuracion" className="boton boton-primario">
          Configurar mis finanzas
        </Link>
      </div>
      {usuario?.esAdmin && (
        <div className="tarjeta">
          <h2>Invitaciones</h2>
          <p className="texto-suave">Genera enlaces de un solo uso para que otras personas creen su cuenta.</p>
          <Link to="/invitaciones" className="boton boton-primario">
            Gestionar invitaciones
          </Link>
        </div>
      )}
      <EditarNombre />
      <CambiarContrasena />
      <div className="tarjeta">
        <h2>Seguridad</h2>
        <p className="texto-suave">La verificación en dos pasos está activa en tu cuenta.</p>
        <button type="button" className="boton boton-peligro" onClick={cerrarSesion}>
          Cerrar sesión
        </button>
      </div>
    </>
  )
}
