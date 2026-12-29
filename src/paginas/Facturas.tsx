import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Alerta } from '../componentes/Alerta'
import { Confirmacion } from '../componentes/Confirmacion'
import { PagoFactura } from '../componentes/PagoFactura'
import { SelectorMes } from '../componentes/SelectorMes'
import { mensajeDeError } from '../lib/errores'
import {
  estadoFactura,
  facturasApi,
  fechaPagoSugerida,
  mesATexto,
  textoAMes,
  textoVencimiento,
  type Factura,
  type FacturasMes,
} from '../lib/facturasApi'
import { formatearPesos } from '../lib/formato'
import { avance, fechaSugerida, hoyBogota } from '../lib/montos'
import { COLOR_PENDIENTE } from '../lib/movimientosApi'
import { mesActual, mismoMes, nombreMes, type Mes } from '../lib/presupuesto'

/** Facturas del mes: los gastos fijos que tocan ese mes, con su check de pagado. */
export function Facturas() {
  const [parametros, setParametros] = useSearchParams()
  const mes = textoAMes(parametros.get('mes') ?? '') ?? mesActual()

  const irAMes = useCallback(
    (nuevo: Mes) => setParametros(mismoMes(nuevo, mesActual()) ? {} : { mes: mesATexto(nuevo) }, { replace: true }),
    [setParametros],
  )

  return (
    <>
      <div className="encabezado-pagina">
        <h1>Facturas</h1>
        <Link to="/facturas/gastos-fijos" className="boton boton-secundario boton-chico">
          Gastos fijos
        </Link>
      </div>
      <SelectorMes mes={mes} alCambiar={irAMes} etiqueta="Mes de las facturas" />
      <ContenidoMes key={mesATexto(mes)} mes={mes} />
    </>
  )
}

function ContenidoMes({ mes }: { mes: Mes }) {
  const [datos, setDatos] = useState<FacturasMes | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pagando, setPagando] = useState<Factura | null>(null)
  const cerrar = useCallback(() => setPagando(null), [])
  const [porDesmarcar, setPorDesmarcar] = useState<Factura | null>(null)
  const [desmarcando, setDesmarcando] = useState(false)
  const cancelarDesmarcar = useCallback(() => setPorDesmarcar(null), [])
  const hoy = hoyBogota()

  useEffect(() => {
    let vigente = true
    facturasApi
      .delMes(mes.anio, mes.mes)
      .then((d) => vigente && setDatos(d))
      .catch((e: unknown) => vigente && setError(mensajeDeError(e)))
    return () => {
      vigente = false
    }
  }, [mes])

  async function desmarcar(f: Factura) {
    setError(null)
    setDesmarcando(true)
    try {
      setDatos(await facturasApi.desmarcar(mes.anio, mes.mes, f.gastoFijoId))
    } catch (e) {
      setError(mensajeDeError(e))
    } finally {
      setDesmarcando(false)
      setPorDesmarcar(null)
    }
  }

  if (!datos) {
    return error ? <Alerta tipo="error">{error}</Alerta> : <p className="texto-suave">Cargando…</p>
  }

  const { facturas, resumen } = datos
  if (facturas.length === 0) {
    return (
      <div className="tarjeta centrado">
        <p className="texto-suave">No tienes facturas en {nombreMes(mes, false)}.</p>
        <Link to="/facturas/gastos-fijos" className="boton boton-primario">
          Agregar gastos fijos
        </Link>
      </div>
    )
  }

  const barra = avance(resumen.pagadas, resumen.total)

  return (
    <>
      {error && <Alerta tipo="error">{error}</Alerta>}

      <section className="tarjeta resumen-facturas" aria-label="Avance de las facturas">
        <div className="fila-grupo-mes">
          <strong>
            {resumen.pagadas} de {resumen.total} pagadas
          </strong>
          <span className={resumen.porPagar > 0 ? 'queda' : 'queda listo'}>
            {resumen.porPagar > 0 ? `Por pagar ${formatearPesos(resumen.porPagar)}` : 'Todo pagado ✓'}
          </span>
        </div>
        <div
          className="barra-avance"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={resumen.total}
          aria-valuenow={resumen.pagadas}
          aria-label="Facturas pagadas"
        >
          <span style={{ width: `${barra.ancho}%` }} />
        </div>
        <dl className="totales-facturas">
          <div>
            <dt>Esperado</dt>
            <dd>{formatearPesos(resumen.esperado)}</dd>
          </div>
          <div>
            <dt>Pagado</dt>
            <dd>{formatearPesos(resumen.pagado)}</dd>
          </div>
          <div>
            <dt>Por pagar</dt>
            <dd>{formatearPesos(resumen.porPagar)}</dd>
          </div>
        </dl>
      </section>

      <ul className="tarjeta lista-movimientos">
        {facturas.map((f) => {
          const estado = estadoFactura(f, hoy)
          const vencimiento = textoVencimiento(f, hoy)
          const detalle = [
            `${f.categoriaNombre ?? ''}${f.categoriaArchivada ? ' (eliminada)' : ''}`,
            f.cuota !== null ? `Cuota ${f.cuota} de ${f.cuotas}` : null,
          ]
            .filter(Boolean)
            .join(' · ')
          return (
            <li key={f.gastoFijoId} className={`fila-factura ${estado}`}>
              <button
                type="button"
                role="checkbox"
                aria-checked={f.pagada}
                aria-label={f.pagada ? `Desmarcar ${f.concepto}` : `Marcar pagada ${f.concepto}`}
                className={`check-factura${f.pagada ? ' marcado' : ''}`}
                onClick={() => (f.pagada ? setPorDesmarcar(f) : setPagando(f))}
              >
                {f.pagada ? '✓' : ''}
              </button>
              <span className="datos-movimiento">
                <span className="concepto">{f.concepto}</span>
                <span className="texto-suave detalle">
                  <span
                    className="punto-color mini"
                    style={{ background: f.categoriaColor ?? COLOR_PENDIENTE }}
                    aria-hidden="true"
                  />
                  {detalle}
                </span>
                {vencimiento && <span className={`detalle vencimiento ${estado}`}>{vencimiento}</span>}
              </span>
              <span className="monto-factura">
                <strong>{formatearPesos(f.pagada ? (f.pagado ?? 0) : f.esperado)}</strong>
                {f.pagada && f.pagado !== f.esperado && (
                  <span className="texto-suave">de {formatearPesos(f.esperado)}</span>
                )}
              </span>
            </li>
          )
        })}
      </ul>
      <p className="texto-suave nota-saldo">
        Al marcar una factura se registra como gasto en Movimientos. Lo que está por pagar no se resta del disponible.
      </p>

      {pagando && (
        <PagoFactura
          factura={pagando}
          mes={mes}
          fechaInicial={fechaPagoSugerida(pagando, mes, hoy, fechaSugerida(mes, hoy))}
          alCerrar={cerrar}
          alPagar={setDatos}
        />
      )}

      {porDesmarcar && (
        <Confirmacion
          titulo="¿Quitar el pago?"
          textoConfirmar="Quitar pago"
          icono="🧾"
          peligro
          cargando={desmarcando}
          alConfirmar={() => desmarcar(porDesmarcar)}
          alCancelar={cancelarDesmarcar}
        >
          <p>
            <strong>{porDesmarcar.concepto}</strong> vuelve a quedar por pagar y se borra el gasto de{' '}
            <strong>{formatearPesos(porDesmarcar.pagado ?? 0)}</strong> de Movimientos.
          </p>
        </Confirmacion>
      )}
    </>
  )
}
