import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { Alerta } from '../componentes/Alerta'
import { BotonEnviar } from '../componentes/BotonEnviar'
import { Campo } from '../componentes/Campo'
import { useConfirmacion } from '../componentes/useConfirmacion'
import { useAuth } from '../contexto/useAuth'
import { mensajeDeError } from '../lib/errores'
import { formatearFecha } from '../lib/formato'
import {
  enlaceInvitacion,
  invitacionesApi,
  mensajeInvitacion,
  type EstadoInvitacion,
  type InvitacionCreada,
  type InvitacionResumen,
} from '../lib/invitacionesApi'

const ETIQUETAS: Record<EstadoInvitacion, string> = {
  PENDIENTE: 'Pendiente',
  USADA: 'Usada',
  VENCIDA: 'Vencida',
  CANCELADA: 'Cancelada',
  ANULADA: 'Anulada',
}

/** Solo administradoras: generar enlaces de invitacion de un solo uso y ver su estado. */
export function Invitaciones() {
  const { usuario } = useAuth()
  if (!usuario?.esAdmin) {
    return <Navigate to="/" replace />
  }
  return <GestionInvitaciones />
}

function GestionInvitaciones() {
  const [lista, setLista] = useState<InvitacionResumen[] | null>(null)
  const [errorLista, setErrorLista] = useState<string | null>(null)
  const [creada, setCreada] = useState<InvitacionCreada | null>(null)
  const [preguntar, confirmacion] = useConfirmacion()

  const cargar = useCallback(() => {
    invitacionesApi
      .listar()
      .then((l) => {
        setLista(l)
        setErrorLista(null)
      })
      .catch((e: unknown) => setErrorLista(mensajeDeError(e)))
  }, [])

  useEffect(cargar, [cargar])

  async function cancelar(invitacion: InvitacionResumen) {
    const confirmado = await preguntar({
      titulo: '¿Cancelar la invitación?',
      mensaje: invitacion.nota ? (
        <>
          La invitación <strong>{invitacion.nota}</strong> deja de funcionar y nadie podrá crear una cuenta con ese
          código.
        </>
      ) : (
        'El enlace deja de funcionar y nadie podrá crear una cuenta con ese código.'
      ),
      textoConfirmar: 'Cancelar invitación',
      textoCancelar: 'Volver',
      icono: '✉️',
      peligro: true,
    })
    if (!confirmado) return
    try {
      await invitacionesApi.cancelar(invitacion.id)
      cargar()
    } catch (e) {
      setErrorLista(mensajeDeError(e))
    }
  }

  return (
    <>
      <h1>Invitaciones</h1>
      <p className="texto-suave">
        Cada invitación sirve para crear una sola cuenta y vence en 7 días. La persona necesita el enlace y el código.
      </p>

      {creada ? (
        <InvitacionNueva
          invitacion={creada}
          alTerminar={() => {
            setCreada(null)
          }}
        />
      ) : (
        <GenerarInvitacion
          alCrear={(nueva) => {
            setCreada(nueva)
            cargar()
          }}
        />
      )}

      <section className="tarjeta" aria-labelledby="titulo-lista-invitaciones">
        <h2 id="titulo-lista-invitaciones">Generadas</h2>
        {errorLista && <Alerta tipo="error">{errorLista}</Alerta>}
        {lista === null && !errorLista && <p className="texto-suave">Cargando…</p>}
        {lista?.length === 0 && <p className="texto-suave">Todavía no has generado invitaciones.</p>}
        {lista && lista.length > 0 && (
          <ul className="lista-invitaciones">
            {lista.map((i) => (
              <li key={i.id}>
                <div className="fila-invitacion">
                  <strong>{i.nota ?? 'Sin nota'}</strong>
                  <span className={`chip-estado estado-${i.estado.toLowerCase()}`}>{ETIQUETAS[i.estado]}</span>
                </div>
                <div className="texto-suave detalle-invitacion">
                  {i.estado === 'USADA' && i.usadaEn
                    ? `Usada por ${i.usadaPor ?? 'una cuenta eliminada'} el ${formatearFecha(i.usadaEn)}`
                    : i.estado === 'PENDIENTE'
                      ? `Creada el ${formatearFecha(i.creadaEn)} · vence el ${formatearFecha(i.expiraEn)}`
                      : `Creada el ${formatearFecha(i.creadaEn)}`}
                </div>
                {i.estado === 'PENDIENTE' && (
                  <button type="button" className="boton boton-texto boton-cancelar" onClick={() => cancelar(i)}>
                    Cancelar invitación
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      {confirmacion}
    </>
  )
}

function GenerarInvitacion({ alCrear }: { alCrear(invitacion: InvitacionCreada): void }) {
  const [nota, setNota] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setError(null)
    setCargando(true)
    try {
      alCrear(await invitacionesApi.crear(nota))
      setNota('')
    } catch (e) {
      setError(mensajeDeError(e))
    } finally {
      setCargando(false)
    }
  }

  return (
    <form className="tarjeta" onSubmit={enviar} noValidate>
      <h2>Nueva invitación</h2>
      {error && <Alerta tipo="error">{error}</Alerta>}
      <Campo
        etiqueta="¿Para quién es? (opcional)"
        placeholder="Ej.: Para Carlos"
        maxLength={100}
        value={nota}
        onChange={(e) => setNota(e.target.value)}
        ayuda="Solo la ves tú, para saber quién usó cada invitación."
      />
      <BotonEnviar cargando={cargando}>Generar invitación</BotonEnviar>
    </form>
  )
}

function InvitacionNueva({ invitacion, alTerminar }: { invitacion: InvitacionCreada; alTerminar(): void }) {
  const enlace = enlaceInvitacion(window.location.origin, invitacion.token)
  const [copiado, setCopiado] = useState<'enlace' | 'codigo' | null>(null)
  const puedeCompartir = typeof navigator.share === 'function'

  async function copiar(que: 'enlace' | 'codigo') {
    await navigator.clipboard.writeText(que === 'enlace' ? enlace : invitacion.codigo)
    setCopiado(que)
  }

  async function compartir() {
    try {
      await navigator.share({ title: 'Invitación a Finix', text: mensajeInvitacion(enlace, invitacion.codigo) })
    } catch {
      // La persona cerro el menu de compartir
    }
  }

  return (
    <section className="tarjeta resultado-invitacion" aria-labelledby="titulo-invitacion-nueva">
      <h2 id="titulo-invitacion-nueva">Invitación lista</h2>
      <Alerta tipo="aviso">
        Guarda o comparte el enlace y el código ahora: <strong>no se vuelven a mostrar.</strong> Si los pierdes, cancela
        esta invitación y genera otra.
      </Alerta>

      <div className="dato">
        <span className="etiqueta">Enlace</span>
        <code className="clave-secreta enlace-invitacion">{enlace}</code>
      </div>
      <div className="dato">
        <span className="etiqueta">Código de invitación</span>
        <code className="clave-secreta codigo-invitacion">{invitacion.codigo}</code>
      </div>
      <p className="texto-suave" style={{ fontSize: '0.9rem' }}>
        Vence el {formatearFecha(invitacion.expiraEn)}. Para más seguridad, envía el enlace y el código por canales
        distintos.
      </p>

      <div className="fila-botones" style={{ marginBottom: '0.6rem' }}>
        <button type="button" className="boton boton-secundario" onClick={() => copiar('enlace')}>
          {copiado === 'enlace' ? '✓ Enlace copiado' : 'Copiar enlace'}
        </button>
        <button type="button" className="boton boton-secundario" onClick={() => copiar('codigo')}>
          {copiado === 'codigo' ? '✓ Código copiado' : 'Copiar código'}
        </button>
      </div>
      <div className="fila-botones">
        {puedeCompartir && (
          <button type="button" className="boton boton-primario" onClick={compartir}>
            Compartir enlace y código
          </button>
        )}
        <button type="button" className="boton boton-texto" onClick={alTerminar}>
          Listo, generar otra
        </button>
      </div>
    </section>
  )
}
