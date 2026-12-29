import { useLocation } from 'react-router'
import { Alerta } from '../componentes/Alerta'
import { useAuth } from '../contexto/useAuth'
import { formatearPesos, primerNombre } from '../lib/formato'

const RESUMEN = ['Ingresos', 'Gastado', 'Ahorrado', 'Disponible']

/** Inicio temporal: el resumen real del mes llega en el Modulo 3. */
export function Inicio() {
  const { usuario } = useAuth()
  const estado = useLocation().state as { codigosRestantes?: number } | null
  const restantes = estado?.codigosRestantes

  return (
    <>
      <section className="saludo">
        <h1>Hola, {primerNombre(usuario?.nombre ?? '')} 👋</h1>
        <p className="texto-suave">Este es tu espacio para llevar tus finanzas.</p>
      </section>

      {restantes !== undefined && (
        <Alerta tipo="aviso">
          Entraste con un código de recuperación. Te quedan <strong>{restantes}</strong>.
        </Alerta>
      )}

      <div className="rejilla-resumen">
        {RESUMEN.map((titulo) => (
          <div key={titulo} className="mini-tarjeta">
            <div className="titulo">{titulo}</div>
            <div className="valor">{formatearPesos(0)}</div>
          </div>
        ))}
      </div>

      <div className="tarjeta">
        <h2>
          Resumen del mes <span className="etiqueta-pronto">Pronto</span>
        </h2>
        <p className="texto-suave" style={{ marginBottom: 0 }}>
          Aquí verás tus ingresos, gastos, ahorro y presupuesto por grupo. Lo construimos en los próximos módulos.
        </p>
      </div>
    </>
  )
}
