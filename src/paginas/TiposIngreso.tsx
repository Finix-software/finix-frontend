import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Alerta } from '../componentes/Alerta'
import { BotonEnviar } from '../componentes/BotonEnviar'
import { Campo } from '../componentes/Campo'
import { Dialogo } from '../componentes/Dialogo'
import { useConfirmacion } from '../componentes/useConfirmacion'
import { configuracionApi, type TipoIngreso } from '../lib/configuracionApi'
import { mensajeDeError } from '../lib/errores'

/** Lista propia de tipos de ingreso; al registrar un ingreso elegir uno sera opcional. */
export function TiposIngreso() {
  const [tipos, setTipos] = useState<TipoIngreso[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [editando, setEditando] = useState<TipoIngreso | null>(null)

  const cargar = useCallback(() => {
    configuracionApi
      .tiposIngreso()
      .then((t) => {
        setTipos(t)
        setError(null)
      })
      .catch((e: unknown) => setError(mensajeDeError(e)))
  }, [])

  useEffect(cargar, [cargar])

  const cerrar = useCallback(() => setEditando(null), [])
  const [preguntar, confirmacion] = useConfirmacion()

  async function eliminar(tipo: TipoIngreso) {
    const confirmado = await preguntar({
      titulo: '¿Eliminar el tipo de ingreso?',
      mensaje: (
        <>
          Se elimina <strong>{tipo.nombre}</strong>. Los ingresos que ya lo usan lo conservan.
        </>
      ),
      textoConfirmar: 'Eliminar',
      icono: '🗑️',
      peligro: true,
    })
    if (!confirmado) return
    try {
      await configuracionApi.eliminarTipo(tipo.id)
      cargar()
    } catch (e) {
      setError(mensajeDeError(e))
    }
  }

  return (
    <>
      <p className="texto-suave">Úsalos para clasificar tus ingresos. Al registrar un ingreso, elegir el tipo es opcional.</p>
      <AgregarTipo alCrear={cargar} />
      <section className="tarjeta" aria-labelledby="titulo-tipos">
        <h2 id="titulo-tipos">Tus tipos de ingreso</h2>
        {error && <Alerta tipo="error">{error}</Alerta>}
        {tipos === null && !error && <p className="texto-suave">Cargando…</p>}
        {tipos?.length === 0 && <p className="texto-suave">No tienes tipos de ingreso. Agrega el primero arriba.</p>}
        <ul className="lista-tipos">
          {tipos?.map((t) => (
            <li key={t.id}>
              <span>{t.nombre}</span>
              <span className="acciones-grupo">
                <button
                  type="button"
                  className="boton boton-texto"
                  onClick={() => setEditando(t)}
                  aria-label={`Renombrar ${t.nombre}`}
                >
                  Renombrar
                </button>
                <button
                  type="button"
                  className="boton boton-texto texto-peligro"
                  onClick={() => eliminar(t)}
                  aria-label={`Eliminar ${t.nombre}`}
                >
                  Eliminar
                </button>
              </span>
            </li>
          ))}
        </ul>
      </section>
      {editando && (
        <RenombrarTipo
          tipo={editando}
          alCerrar={cerrar}
          alGuardar={() => {
            cerrar()
            cargar()
          }}
        />
      )}
      {confirmacion}
    </>
  )
}

function AgregarTipo({ alCrear }: { alCrear(): void }) {
  const [nombre, setNombre] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setError(null)
    setCargando(true)
    try {
      await configuracionApi.crearTipo(nombre)
      setNombre('')
      alCrear()
    } catch (e) {
      setError(mensajeDeError(e))
    } finally {
      setCargando(false)
    }
  }

  return (
    <form className="tarjeta" onSubmit={enviar} noValidate>
      <h2>Nuevo tipo de ingreso</h2>
      {error && <Alerta tipo="error">{error}</Alerta>}
      <Campo
        etiqueta="Nombre"
        placeholder="Ej.: Arriendo"
        maxLength={50}
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
      />
      <BotonEnviar cargando={cargando} disabled={!nombre.trim()}>
        Agregar
      </BotonEnviar>
    </form>
  )
}

function RenombrarTipo({ tipo, alCerrar, alGuardar }: { tipo: TipoIngreso; alCerrar(): void; alGuardar(): void }) {
  const [nombre, setNombre] = useState(tipo.nombre)
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setError(null)
    setCargando(true)
    try {
      await configuracionApi.renombrarTipo(tipo.id, nombre)
      alGuardar()
    } catch (e) {
      setError(mensajeDeError(e))
    } finally {
      setCargando(false)
    }
  }

  return (
    <Dialogo titulo="Renombrar tipo de ingreso" alCerrar={alCerrar}>
      <form onSubmit={enviar} noValidate>
        {error && <Alerta tipo="error">{error}</Alerta>}
        <Campo etiqueta="Nombre" maxLength={50} autoFocus value={nombre} onChange={(e) => setNombre(e.target.value)} />
        <div className="fila-botones">
          <BotonEnviar cargando={cargando} disabled={!nombre.trim() || nombre.trim() === tipo.nombre}>
            Guardar nombre
          </BotonEnviar>
          <button type="button" className="boton boton-texto" onClick={alCerrar}>
            Cancelar
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
