import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Alerta } from '../componentes/Alerta'
import { FormularioCuenta } from '../componentes/FormularioCuenta'
import { LayoutAcceso } from '../componentes/LayoutAcceso'
import { useAuth } from '../contexto/useAuth'
import { authApi } from '../lib/authApi'
import { mensajeDeError } from '../lib/errores'
import { formatearFecha } from '../lib/formato'

type Revision = { estado: 'revisando' } | { estado: 'vigente'; expiraEn: string | null } | { estado: 'no-vigente' }

const pieIngresar = (
  <>
    ¿Ya tienes cuenta?{' '}
    <Link to="/ingresar" style={{ color: 'var(--lime-cream)' }}>
      Iniciar sesión
    </Link>
  </>
)

/** Crear cuenta con un enlace de invitacion (/registro?inv=...) y su codigo de un solo uso. */
export function Registro() {
  const [parametros] = useSearchParams()
  const token = parametros.get('inv')?.trim() ?? ''

  if (!token) {
    return (
      <LayoutAcceso titulo="Crear cuenta" pie={pieIngresar}>
        <Alerta tipo="info">
          Finix funciona solo por invitación. Pide a quien administra Finix un <strong>enlace de invitación</strong> y
          ábrelo: ahí podrás crear tu cuenta con el código que te den.
        </Alerta>
        <Link to="/ingresar" className="boton boton-secundario">
          Volver a iniciar sesión
        </Link>
      </LayoutAcceso>
    )
  }
  return <RegistroConInvitacion key={token} token={token} />
}

function RegistroConInvitacion({ token }: { token: string }) {
  const { registrar } = useAuth()
  const [revision, setRevision] = useState<Revision>({ estado: 'revisando' })
  const [errorRevision, setErrorRevision] = useState<string | null>(null)

  useEffect(() => {
    let vigente = true
    authApi
      .consultarInvitacion(token)
      .then((r) => {
        if (vigente) setRevision(r.vigente ? { estado: 'vigente', expiraEn: r.expiraEn } : { estado: 'no-vigente' })
      })
      .catch((e: unknown) => {
        // Si no se pudo revisar (sin conexion), se deja intentar: el registro vuelve a validar
        if (vigente) {
          setErrorRevision(mensajeDeError(e))
          setRevision({ estado: 'vigente', expiraEn: null })
        }
      })
    return () => {
      vigente = false
    }
  }, [token])

  if (revision.estado === 'revisando') {
    return (
      <LayoutAcceso titulo="Revisando tu invitación…">
        <p className="texto-suave">Un momento.</p>
      </LayoutAcceso>
    )
  }

  if (revision.estado === 'no-vigente') {
    return (
      <LayoutAcceso titulo="Invitación no disponible" pie={pieIngresar}>
        <Alerta tipo="error">
          Esta invitación ya fue usada, venció o se canceló. Pide una nueva a quien te invitó.
        </Alerta>
        <Link to="/ingresar" className="boton boton-secundario">
          Ir a iniciar sesión
        </Link>
      </LayoutAcceso>
    )
  }

  return (
    <LayoutAcceso titulo="Crear cuenta" subtitulo="Te invitaron a Finix. Completa tus datos." pie={pieIngresar}>
      <FormularioCuenta
        etiquetaCodigo="Código de invitación"
        ayudaCodigo="El código de 8 caracteres que te dieron con el enlace (XXXX-XXXX)."
        campoCodigo="codigo"
        enviar={(d) => registrar({ ...d, invitacion: token })}
        antes={
          <>
            {errorRevision && <Alerta tipo="aviso">{errorRevision}</Alerta>}
            {revision.expiraEn && (
              <p className="texto-suave" style={{ fontSize: '0.9rem' }}>
                Invitación válida hasta el {formatearFecha(revision.expiraEn)}.
              </p>
            )}
          </>
        }
      />
    </LayoutAcceso>
  )
}
