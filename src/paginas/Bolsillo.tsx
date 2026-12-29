import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Alerta } from '../componentes/Alerta'
import { FormularioBolsillo } from '../componentes/FormularioBolsillo'
import { FormularioMovimientoBolsillo } from '../componentes/FormularioMovimientoBolsillo'
import {
  agruparPorMes,
  ahorroApi,
  faltaParaMeta,
  signoEnBolsillo,
  TIPOS_BOLSILLO,
  textoTipo,
  type BolsilloDetalle,
  type MovimientoBolsillo,
  type TipoMovimientoBolsillo,
} from '../lib/ahorroApi'
import { mensajeDeError } from '../lib/errores'
import { formatearPesos } from '../lib/formato'
import { hoyBogota, tituloDia } from '../lib/montos'

type Edicion = { tipo: 'bolsillo' } | { tipo: 'movimiento'; movimiento: MovimientoBolsillo | null; inicial: TipoMovimientoBolsillo }

/** Un bolsillo: saldo, meta, botones para aportar / retirar / rendimiento y su historial por mes. */
export function Bolsillo() {
  const { id } = useParams()
  const navegar = useNavigate()
  const [datos, setDatos] = useState<BolsilloDetalle | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [edicion, setEdicion] = useState<Edicion | null>(null)
  const cerrar = useCallback(() => setEdicion(null), [])

  useEffect(() => {
    ahorroApi
      .detalle(Number(id))
      .then(setDatos)
      .catch((e: unknown) => setError(mensajeDeError(e)))
  }, [id])

  const volver = (
    <Link to="/ahorro" className="volver">
      ‹ Ahorro
    </Link>
  )
  if (!datos) {
    return (
      <>
        {volver}
        {error ? <Alerta tipo="error">{error}</Alerta> : <p className="texto-suave">Cargando…</p>}
      </>
    )
  }

  const { bolsillo, movimientos } = datos
  const falta = faltaParaMeta(bolsillo)
  const hoy = hoyBogota()

  return (
    <>
      {volver}
      <div className="cabecera-bolsillo">
        <h1>
          <span className="punto-color" style={{ background: bolsillo.color }} aria-hidden="true" />
          {bolsillo.nombre}
        </h1>
        <button type="button" className="boton boton-secundario boton-chico" onClick={() => setEdicion({ tipo: 'bolsillo' })}>
          Editar
        </button>
      </div>
      {error && <Alerta tipo="error">{error}</Alerta>}
      {bolsillo.archivado && (
        <Alerta tipo="info">Este bolsillo está archivado. Reactívalo desde Editar para volver a moverlo.</Alerta>
      )}

      <section className="tarjeta total-ahorro" aria-label="Saldo del bolsillo">
        <span className="texto-suave">Saldo</span>
        <strong className="cifra-grande">{formatearPesos(bolsillo.saldo)}</strong>
        {bolsillo.meta !== null && (
          <>
            <div
              className="barra-avance"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={bolsillo.avance ?? 0}
              aria-label="Avance hacia la meta"
            >
              <span style={{ width: `${bolsillo.avance ?? 0}%`, background: bolsillo.color }} />
            </div>
            <span className="texto-suave">
              {falta === 0
                ? `¡Meta de ${formatearPesos(bolsillo.meta)} cumplida! 🎉`
                : `${bolsillo.avance} % de ${formatearPesos(bolsillo.meta)} · faltan ${formatearPesos(falta ?? 0)}`}
            </span>
          </>
        )}
        {bolsillo.saldoInicial > 0 && (
          <span className="texto-suave nota-ahorro">Incluye un saldo inicial de {formatearPesos(bolsillo.saldoInicial)}</span>
        )}
      </section>

      {!bolsillo.archivado && (
        <div className="acciones-bolsillo">
          {TIPOS_BOLSILLO.map((t) => (
            <button
              key={t.valor}
              type="button"
              className={`boton ${t.valor === 'APORTE' ? 'boton-primario' : 'boton-secundario'}`}
              disabled={t.valor === 'RETIRO' && bolsillo.saldo <= 0}
              onClick={() => setEdicion({ tipo: 'movimiento', movimiento: null, inicial: t.valor })}
            >
              {t.verbo}
            </button>
          ))}
        </div>
      )}

      {movimientos.length === 0 ? (
        <div className="tarjeta centrado">
          <p className="texto-suave" style={{ marginBottom: 0 }}>
            Aún no hay movimientos. Toca <strong>Aportar</strong> para guardar tu primer ahorro aquí.
          </p>
        </div>
      ) : (
        agruparPorMes(movimientos).map((grupo) => (
          <section key={grupo.clave} className="dia-movimientos" aria-label={grupo.titulo}>
            <h2 className="titulo-dia">{grupo.titulo}</h2>
            <ul className="tarjeta lista-movimientos">
              {grupo.items.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    className="fila-movimiento"
                    disabled={bolsillo.archivado}
                    onClick={() => setEdicion({ tipo: 'movimiento', movimiento: m, inicial: m.tipo })}
                  >
                    <span className={`icono-bolsillo tipo-${m.tipo.toLowerCase()}`} aria-hidden="true">
                      {signoEnBolsillo(m.tipo)}
                    </span>
                    <span className="datos-movimiento">
                      <span className="concepto">{m.concepto ?? textoTipo(m.tipo)}</span>
                      <span className="texto-suave detalle">
                        {textoTipo(m.tipo)} · {tituloDia(m.fecha, hoy)}
                      </span>
                    </span>
                    <span className={`monto-movimiento ${m.tipo === 'RETIRO' ? 'gasto' : 'ingreso'}`}>
                      {signoEnBolsillo(m.tipo)}
                      {formatearPesos(m.monto)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      {edicion?.tipo === 'bolsillo' && (
        <FormularioBolsillo
          bolsillo={bolsillo}
          alCerrar={cerrar}
          alGuardar={(r) => (r ? setDatos(r) : navegar('/ahorro'))}
        />
      )}
      {edicion?.tipo === 'movimiento' && (
        <FormularioMovimientoBolsillo
          bolsillo={bolsillo}
          movimiento={edicion.movimiento}
          tipoInicial={edicion.inicial}
          fechaInicial={hoy}
          alCerrar={cerrar}
          alGuardar={setDatos}
        />
      )}
    </>
  )
}
