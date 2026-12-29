import { mesActual, mismoMes, moverMes, nombreMes, type Mes } from '../lib/presupuesto'

interface Props {
  mes: Mes
  alCambiar(mes: Mes): void
  etiqueta?: string
}

/** ‹ Diciembre 2026 › con atajo para volver al mes actual. */
export function SelectorMes({ mes, alCambiar, etiqueta = 'Mes' }: Props) {
  const hoy = mesActual()
  return (
    <>
      <div className="selector-mes" role="group" aria-label={etiqueta}>
        <button type="button" className="boton boton-texto" onClick={() => alCambiar(moverMes(mes, -1))} aria-label="Mes anterior">
          ‹
        </button>
        <div className="mes-elegido" aria-live="polite">
          <strong>{nombreMes(mes)}</strong>
          {mismoMes(mes, hoy) && <span className="texto-suave">Este mes</span>}
        </div>
        <button type="button" className="boton boton-texto" onClick={() => alCambiar(moverMes(mes, 1))} aria-label="Mes siguiente">
          ›
        </button>
      </div>
      {!mismoMes(mes, hoy) && (
        <button type="button" className="boton boton-texto ir-hoy" onClick={() => alCambiar(hoy)}>
          Volver a {nombreMes(hoy, false)}
        </button>
      )}
    </>
  )
}
