import { formatearPesos } from '../lib/formato'
import { avance } from '../lib/montos'
import { COLOR_PENDIENTE, mesAnterior, type ResumenMes } from '../lib/movimientosApi'
import { colorGrupo, nombreMes } from '../lib/presupuesto'

/** Las cuatro cifras del mes: ingresos (con el saldo anterior), gastado, ahorrado y disponible. */
export function CifrasMes({ resumen }: { resumen: ResumenMes }) {
  const anterior = nombreMes(mesAnterior(resumen), false)
  return (
    <>
      <div className="rejilla-resumen">
        <Cifra titulo="Ingresos" valor={resumen.ingresos} />
        <Cifra titulo="Gastado" valor={resumen.gastado} />
        <Cifra titulo="Ahorrado" valor={resumen.ahorrado} />
        <Cifra titulo="Disponible" valor={resumen.disponible} destacada />
      </div>
      {resumen.saldoAnterior > 0 && (
        <p className="nota-saldo texto-suave">
          Ingresos incluye el saldo de {anterior}: <strong>{formatearPesos(resumen.saldoAnterior)}</strong>
        </p>
      )}
      {resumen.saldoAnterior < 0 && (
        <p className="nota-saldo texto-suave">
          Gastado incluye lo que te pasaste en {anterior}:{' '}
          <strong className="negativo">{formatearPesos(-resumen.saldoAnterior)}</strong>
          {resumen.saldoPendiente > 0 && ' (categoría pendiente)'}
        </p>
      )}
    </>
  )
}

function Cifra({ titulo, valor, destacada }: { titulo: string; valor: number; destacada?: boolean }) {
  return (
    <div className={`mini-tarjeta${destacada ? ' destacada' : ''}`}>
      <div className="titulo">{titulo}</div>
      <div className={`valor${valor < 0 ? ' negativo' : ''}`}>{formatearPesos(valor)}</div>
    </div>
  )
}

/** Presupuesto de cada grupo en pesos: asignado, gastado y lo que queda. */
export function GruposMes({ resumen }: { resumen: ResumenMes }) {
  const activos = resumen.grupos.filter((g) => !g.archivado || g.gastado > 0 || g.presupuesto > 0)
  return (
    <ul className="lista-grupos-mes">
      {activos.map((g, i) => {
        const barra = avance(g.gastado, g.presupuesto)
        return (
          <li key={g.grupoId}>
            <div className="fila-grupo-mes">
              <span className="nombre-porcentaje">
                <span className="punto-color" style={{ background: colorGrupo(i, g.esAhorro) }} aria-hidden="true" />
                {g.nombre}
                <span className="texto-suave porcentaje-chico">{g.porcentaje} %</span>
              </span>
              <span className={`queda${g.disponible < 0 ? ' negativo' : ''}`}>
                {g.disponible < 0 ? `Te pasaste ${formatearPesos(-g.disponible)}` : `Quedan ${formatearPesos(g.disponible)}`}
              </span>
            </div>
            <div
              className="barra-avance"
              role="progressbar"
              aria-label={`${g.nombre}: gastado`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={barra.ancho}
            >
              <span className={barra.excedido ? 'excedida' : undefined} style={{ width: `${barra.ancho}%` }} />
            </div>
            <div className="texto-suave detalle-grupo-mes">
              {g.esAhorro ? 'Ahorrado' : 'Gastado'} {formatearPesos(g.gastado)} de {formatearPesos(g.presupuesto)}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

/** Gasto por categoria, de mayor a menor (solo las que tienen gasto). */
export function CategoriasMes({ resumen }: { resumen: ResumenMes }) {
  const conGasto = resumen.categorias.filter((c) => c.gastado > 0)
  // El saldo negativo sin categoria aparece como "Pendiente"
  if (resumen.saldoPendiente > 0) {
    conGasto.push({ categoriaId: 0, nombre: 'Pendiente', color: COLOR_PENDIENTE, archivada: false, gastado: resumen.saldoPendiente })
    conGasto.sort((a, b) => b.gastado - a.gastado)
  }
  if (conGasto.length === 0) {
    return <p className="texto-suave">Aún no hay gastos este mes.</p>
  }
  return (
    <ul className="lista-categorias-mes">
      {conGasto.map((c) => (
        <li key={c.categoriaId}>
          <span className="nombre-porcentaje">
            <span className="punto-color" style={{ background: c.color }} aria-hidden="true" />
            {c.nombre}
            {c.archivada && <span className="texto-suave porcentaje-chico">(eliminada)</span>}
          </span>
          <strong>{formatearPesos(c.gastado)}</strong>
        </li>
      ))}
    </ul>
  )
}
