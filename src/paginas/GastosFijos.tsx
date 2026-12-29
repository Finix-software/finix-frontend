import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Alerta } from '../componentes/Alerta'
import { AvanceCuotas } from '../componentes/AvanceCuotas'
import { FormularioGastoFijo } from '../componentes/FormularioGastoFijo'
import { configuracionApi, type Grupo } from '../lib/configuracionApi'
import { mensajeDeError } from '../lib/errores'
import { facturasApi, textoFrecuencia, type GastoFijo } from '../lib/facturasApi'
import { formatearPesos } from '../lib/formato'

/** Lista de gastos fijos: las plantillas que generan las facturas de cada mes. */
export function GastosFijos() {
  const [lista, setLista] = useState<GastoFijo[] | null>(null)
  const [grupos, setGrupos] = useState<Grupo[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const [edicion, setEdicion] = useState<{ gastoFijo: GastoFijo | null } | null>(null)
  const cerrar = useCallback(() => setEdicion(null), [])

  useEffect(() => {
    configuracionApi
      .grupos()
      .then(setGrupos)
      .catch((e: unknown) => setError(mensajeDeError(e)))
  }, [])

  useEffect(() => {
    facturasApi
      .gastosFijos()
      .then(setLista)
      .catch((e: unknown) => setError(mensajeDeError(e)))
  }, [version])

  const vigentes = lista?.filter((g) => g.vigente) ?? []
  const pasados = lista?.filter((g) => !g.vigente) ?? []

  return (
    <>
      <Link to="/facturas" className="volver">
        ‹ Facturas
      </Link>
      <h1>Gastos fijos</h1>
      <p className="texto-suave">
        Regístralos una vez: aparecen solos en las facturas de cada mes, o solo durante sus cuotas.
      </p>
      {error && <Alerta tipo="error">{error}</Alerta>}
      {!lista && !error && <p className="texto-suave">Cargando…</p>}

      {lista && lista.length === 0 && (
        <div className="tarjeta centrado">
          <p className="texto-suave">Aún no tienes gastos fijos. Agrega el arriendo, los servicios o tus créditos.</p>
        </div>
      )}

      {vigentes.length > 0 && <ListaGastos titulo="Activos" lista={vigentes} alAbrir={(g) => setEdicion({ gastoFijo: g })} />}
      {pasados.length > 0 && (
        <ListaGastos titulo="Terminados" lista={pasados} alAbrir={(g) => setEdicion({ gastoFijo: g })} />
      )}

      <div className="espacio-flotante" aria-hidden="true" />
      <button
        type="button"
        className="boton-flotante"
        disabled={!grupos}
        onClick={() => setEdicion({ gastoFijo: null })}
        aria-label="Agregar gasto fijo"
      >
        +
      </button>

      {edicion && grupos && (
        <FormularioGastoFijo
          gastoFijo={edicion.gastoFijo}
          grupos={grupos}
          alCerrar={cerrar}
          alGuardar={() => setVersion((v) => v + 1)}
        />
      )}
    </>
  )
}

function ListaGastos({ titulo, lista, alAbrir }: { titulo: string; lista: GastoFijo[]; alAbrir(g: GastoFijo): void }) {
  return (
    <section className="dia-movimientos" aria-label={titulo}>
      <h2 className="titulo-dia">{titulo}</h2>
      <ul className="tarjeta lista-movimientos">
        {lista.map((g) => (
          <li key={g.id}>
            <button type="button" className="fila-movimiento" onClick={() => alAbrir(g)}>
              <span className="punto-color" style={{ background: g.categoriaColor ?? '#6c757d' }} aria-hidden="true" />
              <span className="datos-movimiento">
                <span className="concepto">{g.concepto}</span>
                <span className="texto-suave detalle">
                  {g.categoriaNombre}
                  {g.categoriaArchivada ? ' (eliminada)' : ''}
                  {g.diaPago !== null ? ` · Día ${g.diaPago}` : ''}
                </span>
                <span className="texto-suave detalle">{textoFrecuencia(g)}</span>
                <AvanceCuotas gastoFijo={g} compacto />
              </span>
              <span className="monto-movimiento">{formatearPesos(g.monto)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
