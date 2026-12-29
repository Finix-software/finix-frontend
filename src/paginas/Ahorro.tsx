import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Alerta } from '../componentes/Alerta'
import { FormularioBolsillo } from '../componentes/FormularioBolsillo'
import { ahorroApi, faltaParaMeta, type Ahorro as DatosAhorro, type Bolsillo } from '../lib/ahorroApi'
import { mensajeDeError } from '../lib/errores'
import { formatearPesos } from '../lib/formato'
import { avance } from '../lib/montos'
import { movimientosApi, type ResumenMes } from '../lib/movimientosApi'
import { mesActual, nombreMes, PALETA } from '../lib/presupuesto'

/** Ahorro: total en bolsillos, lo aportado este mes frente al presupuesto y la lista de bolsillos. */
export function Ahorro() {
  const navegar = useNavigate()
  const [mes] = useState(mesActual)
  const [datos, setDatos] = useState<DatosAhorro | null>(null)
  const [resumen, setResumen] = useState<ResumenMes | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [creando, setCreando] = useState(false)
  const cerrar = useCallback(() => setCreando(false), [])

  useEffect(() => {
    Promise.all([ahorroApi.listar(), movimientosApi.resumen(mes.anio, mes.mes)])
      .then(([a, r]) => {
        setDatos(a)
        setResumen(r)
      })
      .catch((e: unknown) => setError(mensajeDeError(e)))
  }, [mes])

  const activos = datos?.bolsillos.filter((b) => !b.archivado) ?? []
  const archivados = datos?.bolsillos.filter((b) => b.archivado) ?? []
  const grupoAhorro = resumen?.grupos.find((g) => g.esAhorro)
  const colorSugerido = PALETA[(datos?.bolsillos.length ?? 0) % PALETA.length]

  return (
    <>
      <h1>Ahorro</h1>
      {error && <Alerta tipo="error">{error}</Alerta>}
      {!datos && !error && <p className="texto-suave">Cargando…</p>}

      {datos && (
        <>
          <section className="tarjeta total-ahorro" aria-label="Total ahorrado">
            <span className="texto-suave">Total ahorrado</span>
            <strong className="cifra-grande">{formatearPesos(datos.totalAhorrado)}</strong>
            <span className="texto-suave">
              En {activos.length} {activos.length === 1 ? 'bolsillo' : 'bolsillos'}
            </span>
          </section>

          {resumen && (
            <section className="tarjeta" aria-labelledby="titulo-ahorro-mes">
              <h2 id="titulo-ahorro-mes">Este mes</h2>
              <AhorroDelMes resumen={resumen} presupuesto={grupoAhorro?.presupuesto ?? 0} porcentaje={grupoAhorro?.porcentaje ?? 0} />
              <p className="texto-suave nota-ahorro">{nombreMes(mes)}</p>
            </section>
          )}

          {datos.bolsillos.length === 0 && (
            <div className="tarjeta centrado">
              <p className="texto-suave">
                Aún no tienes bolsillos. Crea uno para cada cosa que quieras juntar: emergencias, un viaje, la moto…
              </p>
            </div>
          )}

          {activos.length > 0 && (
            <ListaBolsillos titulo="Tus bolsillos" lista={activos} alAbrir={(b) => navegar(`/ahorro/${b.id}`)} />
          )}
          {archivados.length > 0 && (
            <ListaBolsillos titulo="Archivados" lista={archivados} alAbrir={(b) => navegar(`/ahorro/${b.id}`)} />
          )}

          <div className="espacio-flotante" aria-hidden="true" />
          <button type="button" className="boton-flotante" onClick={() => setCreando(true)} aria-label="Nuevo bolsillo">
            +
          </button>
        </>
      )}

      {creando && (
        <FormularioBolsillo
          bolsillo={null}
          colorSugerido={colorSugerido}
          alCerrar={cerrar}
          alGuardar={(r) => r && navegar(`/ahorro/${r.bolsillo.id}`)}
        />
      )}
    </>
  )
}

/** Aportado (aportes - retiros) del mes frente al presupuesto del grupo de ahorro. */
export function AhorroDelMes({ resumen, presupuesto, porcentaje }: { resumen: ResumenMes; presupuesto: number; porcentaje: number }) {
  const { ahorrado, aportes, retiros } = resumen.ahorro
  const barra = avance(Math.max(ahorrado, 0), presupuesto)
  const meta = presupuesto > 0 && ahorrado >= presupuesto
  return (
    <>
      <div className="fila-grupo-mes">
        <strong>
          {formatearPesos(ahorrado)} <span className="texto-suave">de {formatearPesos(presupuesto)}</span>
        </strong>
        <span className={meta ? 'queda listo' : 'queda'}>
          {meta ? 'Meta del mes ✓' : `Faltan ${formatearPesos(Math.max(presupuesto - ahorrado, 0))}`}
        </span>
      </div>
      <div
        className="barra-avance"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(barra.ancho)}
        aria-label={`Ahorro del mes frente a tu ${porcentaje} %`}
      >
        <span style={{ width: `${barra.ancho}%` }} />
      </div>
      <dl className="totales-facturas">
        <div>
          <dt>Aportado</dt>
          <dd>{formatearPesos(aportes)}</dd>
        </div>
        <div>
          <dt>Retirado</dt>
          <dd>{formatearPesos(retiros)}</dd>
        </div>
        <div>
          <dt>Tu {porcentaje} %</dt>
          <dd>{formatearPesos(presupuesto)}</dd>
        </div>
      </dl>
    </>
  )
}

function ListaBolsillos({ titulo, lista, alAbrir }: { titulo: string; lista: Bolsillo[]; alAbrir(b: Bolsillo): void }) {
  return (
    <section className="dia-movimientos" aria-label={titulo}>
      <h2 className="titulo-dia">{titulo}</h2>
      <ul className="tarjeta lista-movimientos">
        {lista.map((b) => {
          const falta = faltaParaMeta(b)
          return (
            <li key={b.id}>
              <button type="button" className="fila-movimiento fila-bolsillo" onClick={() => alAbrir(b)}>
                <span className="punto-color" style={{ background: b.color }} aria-hidden="true" />
                <span className="datos-movimiento">
                  <span className="concepto">{b.nombre}</span>
                  <span className="texto-suave detalle">
                    {b.meta === null
                      ? b.aportadoMes !== 0
                        ? `Este mes ${b.aportadoMes > 0 ? '+' : '−'}${formatearPesos(Math.abs(b.aportadoMes))}`
                        : 'Sin meta'
                      : falta === 0
                        ? `Meta de ${formatearPesos(b.meta)} cumplida ✓`
                        : `${b.avance} % de ${formatearPesos(b.meta)}`}
                  </span>
                  {b.avance !== null && (
                    <span className="barra-avance barra-bolsillo" aria-hidden="true">
                      <span style={{ width: `${b.avance}%`, background: b.color }} />
                    </span>
                  )}
                </span>
                <span className="monto-movimiento">{formatearPesos(b.saldo)}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
