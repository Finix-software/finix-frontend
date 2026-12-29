import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { Alerta } from '../componentes/Alerta'
import { CategoriasMes, CifrasMes, GruposMes } from '../componentes/ResumenMes'
import { useAuth } from '../contexto/useAuth'
import { ahorroApi, type Ahorro } from '../lib/ahorroApi'
import { mensajeDeError } from '../lib/errores'
import { formatearPesos, primerNombre } from '../lib/formato'
import { avance } from '../lib/montos'
import { mesAnterior, movimientosApi, type ResumenMes } from '../lib/movimientosApi'
import { mesActual, nombreMes } from '../lib/presupuesto'

/** Inicio: resumen del mes actual con el presupuesto por grupo y el gasto por categoria. */
export function Inicio() {
  const { usuario } = useAuth()
  const estado = useLocation().state as { codigosRestantes?: number } | null
  const restantes = estado?.codigosRestantes
  const [mes] = useState(mesActual)
  const [resumen, setResumen] = useState<ResumenMes | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ahorro, setAhorro] = useState<Ahorro | null>(null)

  useEffect(() => {
    ahorroApi
      .listar()
      .then(setAhorro)
      .catch(() => setAhorro(null))
  }, [])

  useEffect(() => {
    movimientosApi
      .resumen(mes.anio, mes.mes)
      .then(setResumen)
      .catch((e: unknown) => setError(mensajeDeError(e)))
  }, [mes])

  const sinMovimientos = resumen !== null && resumen.ingresosDelMes === 0 && resumen.gastado === 0

  return (
    <>
      <section className="saludo">
        <h1>Hola, {primerNombre(usuario?.nombre ?? '')} 👋</h1>
        <p className="texto-suave">Así va {nombreMes(mes, false)}.</p>
      </section>

      {restantes !== undefined && (
        <Alerta tipo="aviso">
          Entraste con un código de recuperación. Te quedan <strong>{restantes}</strong>.
        </Alerta>
      )}
      {error && <Alerta tipo="error">{error}</Alerta>}
      {!resumen && !error && <p className="texto-suave">Cargando…</p>}

      {resumen && (
        <>
          <CifrasMes resumen={resumen} />

          {resumen.saldoPendiente > 0 && (
            <Alerta tipo="aviso">
              Lo que te pasaste en {nombreMes(mesAnterior(resumen), false)} (
              {formatearPesos(resumen.saldoPendiente)}) quedó como gasto sin categoría.{' '}
              <Link to="/movimientos">Elige la categoría</Link>.
            </Alerta>
          )}

          {sinMovimientos && (
            <Alerta tipo="info">
              Aún no registras movimientos este mes. Empieza por tus ingresos en{' '}
              <Link to="/movimientos">Movimientos</Link>.
            </Alerta>
          )}

          <section className="tarjeta tarjeta-facturas" aria-labelledby="titulo-facturas-inicio">
            <h2 id="titulo-facturas-inicio">Facturas del mes</h2>
            {resumen.facturas.total === 0 ? (
              <p className="texto-suave">Aún no tienes gastos fijos.</p>
            ) : (
              <>
                <div className="fila-grupo-mes">
                  <strong>
                    {resumen.facturas.pagadas} de {resumen.facturas.total} pagadas
                  </strong>
                  <span className={resumen.facturas.porPagar > 0 ? 'queda' : 'queda listo'}>
                    {resumen.facturas.porPagar > 0
                      ? `Por pagar ${formatearPesos(resumen.facturas.porPagar)}`
                      : 'Todo pagado ✓'}
                  </span>
                </div>
                <div className="barra-avance" aria-hidden="true">
                  <span style={{ width: `${avance(resumen.facturas.pagadas, resumen.facturas.total).ancho}%` }} />
                </div>
              </>
            )}
            <Link to={resumen.facturas.total === 0 ? '/facturas/gastos-fijos' : '/facturas'}>
              {resumen.facturas.total === 0 ? 'Agregar gastos fijos ›' : 'Ver facturas ›'}
            </Link>
          </section>

          <section className="tarjeta" aria-labelledby="titulo-bolsillos-inicio">
            <h2 id="titulo-bolsillos-inicio">Tus bolsillos</h2>
            {ahorro === null || ahorro.bolsillos.every((b) => b.archivado) ? (
              <p className="texto-suave">Aún no tienes bolsillos de ahorro.</p>
            ) : (
              <>
                <div className="fila-grupo-mes">
                  <strong>Total {formatearPesos(ahorro.totalAhorrado)}</strong>
                  <span className="queda">
                    Este mes {resumen.ahorro.ahorrado < 0 ? '−' : '+'}
                    {formatearPesos(Math.abs(resumen.ahorro.ahorrado))}
                  </span>
                </div>
                <ul className="bolsillos-inicio">
                  {[...ahorro.bolsillos]
                    .filter((b) => !b.archivado)
                    .sort((a, b) => b.saldo - a.saldo)
                    .slice(0, 3)
                    .map((b) => (
                      <li key={b.id}>
                        <span className="punto-color" style={{ background: b.color }} aria-hidden="true" />
                        <span className="nombre-bolsillo">{b.nombre}</span>
                        {b.avance !== null && <span className="texto-suave">{b.avance} %</span>}
                        <strong>{formatearPesos(b.saldo)}</strong>
                      </li>
                    ))}
                </ul>
              </>
            )}
            <Link to="/ahorro">{ahorro?.bolsillos.length ? 'Ver ahorro ›' : 'Crear un bolsillo ›'}</Link>
          </section>

          <section className="tarjeta" aria-labelledby="titulo-presupuesto-inicio">
            <h2 id="titulo-presupuesto-inicio">Presupuesto por grupo</h2>
            <GruposMes resumen={resumen} />
            <Link to="/configuracion/presupuesto">Ajustar porcentajes ›</Link>
          </section>

          <section className="tarjeta" aria-labelledby="titulo-categorias-inicio">
            <h2 id="titulo-categorias-inicio">Gasto por categoría</h2>
            <CategoriasMes resumen={resumen} />
            <Link to="/movimientos">Ver movimientos ›</Link>
          </section>
        </>
      )}
    </>
  )
}
