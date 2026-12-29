import type { GastoFijo } from '../lib/facturasApi'
import { formatearPesos } from '../lib/formato'
import { avance } from '../lib/montos'

/** Avance de un gasto por cuotas: cuotas pagadas, total, lo que llevas (lo pagado de verdad) y lo que falta. */
export function AvanceCuotas({ gastoFijo: g, compacto = false }: { gastoFijo: GastoFijo; compacto?: boolean }) {
  if (g.total === null || g.pagado === null || g.porPagar === null || g.cuotasPlan === null) return null
  const barra = avance(Math.min(g.pagado, g.total), g.total)
  const completo = g.porPagar === 0 && g.total > 0

  if (compacto) {
    return (
      <span className="avance-cuotas-compacto">
        <span className="texto-suave detalle">
          {completo
            ? `Pagado completo ✓ ${formatearPesos(g.pagado)}`
            : `Llevas ${formatearPesos(g.pagado)} de ${formatearPesos(g.total)}`}
        </span>
        <span className="barra-avance barra-bolsillo" aria-hidden="true">
          <span style={{ width: `${barra.ancho}%` }} />
        </span>
      </span>
    )
  }

  return (
    <section className="avance-cuotas" aria-label="Avance de las cuotas">
      <div className="fila-grupo-mes">
        <strong>
          {g.pagos} de {g.cuotasPlan} {g.cuotasPlan === 1 ? 'cuota pagada' : 'cuotas pagadas'}
        </strong>
        <span className={completo ? 'queda listo' : 'queda'}>
          {completo ? '¡Pagado completo! ✓' : `${Math.floor(barra.ancho)} % pagado`}
        </span>
      </div>
      <div
        className="barra-avance"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(barra.ancho)}
        aria-label="Avance del pago de las cuotas"
      >
        <span style={{ width: `${barra.ancho}%` }} />
      </div>
      <dl className="totales-facturas">
        <div>
          <dt>Total</dt>
          <dd>{formatearPesos(g.total)}</dd>
        </div>
        <div>
          <dt>Llevas</dt>
          <dd>{formatearPesos(g.pagado)}</dd>
        </div>
        <div>
          <dt>Te falta</dt>
          <dd>{formatearPesos(g.porPagar)}</dd>
        </div>
      </dl>
    </section>
  )
}
