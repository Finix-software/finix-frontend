import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { Alerta } from '../componentes/Alerta'
import { useAuth } from '../contexto/useAuth'
import { configuracionApi, type Presupuesto } from '../lib/configuracionApi'
import { mensajeDeError } from '../lib/errores'
import { formatearPesos, primerNombre } from '../lib/formato'
import { colorGrupo, mesActual, nombreMes } from '../lib/presupuesto'

const RESUMEN = ['Ingresos', 'Gastado', 'Ahorrado', 'Disponible']

/** Inicio: los montos del mes llegan en el Modulo 3; por ahora muestra el presupuesto en porcentajes. */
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

      <PresupuestoDelMes />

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
          Cuando registres ingresos y gastos, aquí verás cuánto llevas de cada grupo en pesos.
        </p>
      </div>
    </>
  )
}

function PresupuestoDelMes() {
  const [mes] = useState(mesActual)
  const [presupuesto, setPresupuesto] = useState<Presupuesto | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    configuracionApi
      .presupuesto(mes.anio, mes.mes)
      .then(setPresupuesto)
      .catch((e: unknown) => setError(mensajeDeError(e)))
  }, [mes])

  const grupos = presupuesto?.grupos.filter((g) => !g.archivado) ?? []

  return (
    <section className="tarjeta" aria-labelledby="titulo-presupuesto-inicio">
      <h2 id="titulo-presupuesto-inicio">Tu presupuesto de {nombreMes(mes, false)}</h2>
      {error && <Alerta tipo="error">{error}</Alerta>}
      {!presupuesto && !error && <p className="texto-suave">Cargando…</p>}
      {presupuesto && (
        <>
          <div className="barra-presupuesto" aria-hidden="true">
            {grupos.map((g, i) => (
              <span key={g.grupoId} style={{ width: `${g.porcentaje}%`, background: colorGrupo(i, g.esAhorro) }} />
            ))}
          </div>
          <ul className="leyenda-presupuesto">
            {grupos.map((g, i) => (
              <li key={g.grupoId}>
                <span className="punto-color" style={{ background: colorGrupo(i, g.esAhorro) }} aria-hidden="true" />
                {g.nombre} <strong>{g.porcentaje} %</strong>
              </li>
            ))}
          </ul>
        </>
      )}
      <Link to="/configuracion/presupuesto">Ajustar porcentajes ›</Link>
    </section>
  )
}
