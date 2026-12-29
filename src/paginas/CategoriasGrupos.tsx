import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Alerta } from '../componentes/Alerta'
import { BotonEnviar } from '../componentes/BotonEnviar'
import { Campo } from '../componentes/Campo'
import { Dialogo } from '../componentes/Dialogo'
import { useConfirmacion } from '../componentes/useConfirmacion'
import { configuracionApi, type Categoria, type Grupo } from '../lib/configuracionApi'
import { camposDeError, mensajeDeError } from '../lib/errores'
import { PALETA } from '../lib/presupuesto'

type Edicion =
  | { tipo: 'categoria'; categoria: Categoria | null; grupoId: number }
  | { tipo: 'grupo'; grupo: Grupo | null }

/** Grupos de presupuesto con sus categorias: crear, editar, mover de grupo y eliminar. */
export function CategoriasGrupos() {
  const [grupos, setGrupos] = useState<Grupo[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [edicion, setEdicion] = useState<Edicion | null>(null)

  const cargar = useCallback(() => {
    configuracionApi
      .grupos()
      .then((g) => {
        setGrupos(g)
        setError(null)
      })
      .catch((e: unknown) => setError(mensajeDeError(e)))
  }, [])

  useEffect(cargar, [cargar])

  const cerrar = useCallback(() => setEdicion(null), [])
  const [preguntar, confirmacion] = useConfirmacion()

  async function eliminarGrupo(grupo: Grupo) {
    const confirmado = await preguntar({
      titulo: '¿Eliminar el grupo?',
      mensaje: (
        <>
          Se elimina el grupo <strong>{grupo.nombre}</strong>. Tus movimientos ya registrados no se borran.
        </>
      ),
      textoConfirmar: 'Eliminar',
      icono: '🗑️',
      peligro: true,
    })
    if (!confirmado) return
    try {
      await configuracionApi.eliminarGrupo(grupo.id)
      cargar()
    } catch (e) {
      setError(mensajeDeError(e))
    }
  }

  const gruposDeGasto = grupos?.filter((g) => !g.esAhorro) ?? []

  return (
    <>
      <p className="texto-suave">
        Cada categoría pertenece a un grupo. El presupuesto de cada grupo es un porcentaje de tus ingresos del mes.
      </p>
      {error && <Alerta tipo="error">{error}</Alerta>}
      {grupos === null && !error && <p className="texto-suave">Cargando…</p>}

      {grupos?.map((grupo) => (
        <section key={grupo.id} className="tarjeta" aria-label={`Grupo ${grupo.nombre}`}>
          <div className="cabecera-grupo">
            <h2>{grupo.nombre}</h2>
            <div className="acciones-grupo">
              <button
                type="button"
                className="boton boton-texto"
                onClick={() => setEdicion({ tipo: 'grupo', grupo })}
                aria-label={`Renombrar el grupo ${grupo.nombre}`}
              >
                Renombrar
              </button>
              {!grupo.esAhorro && (
                <button
                  type="button"
                  className="boton boton-texto texto-peligro"
                  onClick={() => eliminarGrupo(grupo)}
                  aria-label={`Eliminar el grupo ${grupo.nombre}`}
                >
                  Eliminar
                </button>
              )}
            </div>
          </div>

          {grupo.esAhorro ? (
            <p className="texto-suave nota-grupo">
              Este grupo no lleva categorías: se llena con lo que aportes a tus bolsillos de ahorro.
            </p>
          ) : (
            <>
              {grupo.categorias.length === 0 && (
                <p className="texto-suave nota-grupo">Este grupo todavía no tiene categorías.</p>
              )}
              <ul className="lista-categorias">
                {grupo.categorias.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      className="fila-categoria"
                      onClick={() => setEdicion({ tipo: 'categoria', categoria: c, grupoId: grupo.id })}
                      aria-label={`Editar la categoría ${c.nombre}`}
                    >
                      <span className="punto-color" style={{ background: c.color }} aria-hidden="true" />
                      <span className="nombre-categoria">{c.nombre}</span>
                      <span className="texto-suave" aria-hidden="true">
                        Editar ›
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="boton boton-texto agregar"
                onClick={() => setEdicion({ tipo: 'categoria', categoria: null, grupoId: grupo.id })}
              >
                + Agregar categoría
              </button>
            </>
          )}
        </section>
      ))}

      {grupos && (
        <button type="button" className="boton boton-secundario" onClick={() => setEdicion({ tipo: 'grupo', grupo: null })}>
          + Nuevo grupo
        </button>
      )}

      {edicion?.tipo === 'categoria' && (
        <EditarCategoria
          categoria={edicion.categoria}
          grupoInicial={edicion.grupoId}
          grupos={gruposDeGasto}
          sugerido={PALETA[(grupos?.flatMap((g) => g.categorias).length ?? 0) % PALETA.length]}
          alCerrar={cerrar}
          alGuardar={() => {
            cerrar()
            cargar()
          }}
        />
      )}
      {edicion?.tipo === 'grupo' && (
        <EditarGrupo
          grupo={edicion.grupo}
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

interface PropsCategoria {
  categoria: Categoria | null
  grupoInicial: number
  grupos: Grupo[]
  sugerido: string
  alCerrar(): void
  alGuardar(): void
}

function EditarCategoria({ categoria, grupoInicial, grupos, sugerido, alCerrar, alGuardar }: PropsCategoria) {
  const [nombre, setNombre] = useState(categoria?.nombre ?? '')
  const [grupoId, setGrupoId] = useState(categoria?.grupoId ?? grupoInicial)
  const [color, setColor] = useState(categoria?.color ?? sugerido)
  const [preguntar, confirmacion] = useConfirmacion()
  const [error, setError] = useState<string | null>(null)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [cargando, setCargando] = useState(false)

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setError(null)
    setErrores({})
    setCargando(true)
    try {
      const datos = { nombre, grupoId, color }
      if (categoria) {
        await configuracionApi.editarCategoria(categoria.id, datos)
      } else {
        await configuracionApi.crearCategoria(datos)
      }
      alGuardar()
    } catch (e) {
      setError(mensajeDeError(e))
      setErrores(camposDeError(e))
    } finally {
      setCargando(false)
    }
  }

  async function eliminar() {
    if (!categoria) return
    const confirmado = await preguntar({
      titulo: '¿Eliminar la categoría?',
      mensaje: (
        <>
          Se elimina <strong>{categoria.nombre}</strong>. Los gastos que ya la usan la conservan.
        </>
      ),
      textoConfirmar: 'Eliminar',
      icono: '🗑️',
      peligro: true,
    })
    if (!confirmado) return
    try {
      await configuracionApi.eliminarCategoria(categoria.id)
      alGuardar()
    } catch (e) {
      setError(mensajeDeError(e))
    }
  }

  return (
    <Dialogo titulo={categoria ? 'Editar categoría' : 'Nueva categoría'} alCerrar={alCerrar}>
      <form onSubmit={enviar} noValidate>
        {error && <Alerta tipo="error">{error}</Alerta>}
        <Campo
          etiqueta="Nombre"
          maxLength={50}
          autoFocus
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          error={errores.nombre}
        />
        <div className="campo">
          <label htmlFor="grupo-categoria">Grupo</label>
          <select id="grupo-categoria" value={grupoId} onChange={(e) => setGrupoId(Number(e.target.value))}>
            {grupos.map((g) => (
              <option key={g.id} value={g.id}>
                {g.nombre}
              </option>
            ))}
          </select>
        </div>
        <fieldset className="campo selector-color">
          <legend>Color</legend>
          <div className="colores">
            {PALETA.map((c) => (
              <label key={c} className="opcion-color" style={{ background: c }}>
                <input
                  type="radio"
                  name="color"
                  value={c}
                  checked={color === c}
                  onChange={() => setColor(c)}
                  aria-label={`Color ${PALETA.indexOf(c) + 1}`}
                />
              </label>
            ))}
          </div>
        </fieldset>
        <div className="fila-botones">
          <BotonEnviar cargando={cargando} disabled={!nombre.trim()}>
            {categoria ? 'Guardar cambios' : 'Agregar categoría'}
          </BotonEnviar>
          {categoria && (
            <button type="button" className="boton boton-peligro" onClick={eliminar}>
              Eliminar categoría
            </button>
          )}
          <button type="button" className="boton boton-texto" onClick={alCerrar}>
            Cancelar
          </button>
        </div>
      </form>
      {confirmacion}
    </Dialogo>
  )
}

function EditarGrupo({ grupo, alCerrar, alGuardar }: { grupo: Grupo | null; alCerrar(): void; alGuardar(): void }) {
  const [nombre, setNombre] = useState(grupo?.nombre ?? '')
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setError(null)
    setCargando(true)
    try {
      if (grupo) {
        await configuracionApi.renombrarGrupo(grupo.id, nombre)
      } else {
        await configuracionApi.crearGrupo(nombre)
      }
      alGuardar()
    } catch (e) {
      setError(mensajeDeError(e))
    } finally {
      setCargando(false)
    }
  }

  return (
    <Dialogo titulo={grupo ? 'Renombrar grupo' : 'Nuevo grupo'} alCerrar={alCerrar}>
      <form onSubmit={enviar} noValidate>
        {error && <Alerta tipo="error">{error}</Alerta>}
        <Campo
          etiqueta="Nombre del grupo"
          maxLength={50}
          autoFocus
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          ayuda={grupo ? undefined : 'Empieza con 0 %. Asígnale un porcentaje en la pestaña Presupuesto.'}
        />
        <div className="fila-botones">
          <BotonEnviar cargando={cargando} disabled={!nombre.trim() || nombre.trim() === grupo?.nombre}>
            {grupo ? 'Guardar nombre' : 'Crear grupo'}
          </BotonEnviar>
          <button type="button" className="boton boton-texto" onClick={alCerrar}>
            Cancelar
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
