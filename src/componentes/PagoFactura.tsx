import { useId, useState, type FormEvent } from 'react'
import { camposDeError, mensajeDeError } from '../lib/errores'
import { facturasApi, type Factura, type FacturasMes } from '../lib/facturasApi'
import { formatearPesos } from '../lib/formato'
import { formatearMontoEntrada, leerMonto, MONTO_MAXIMO } from '../lib/montos'
import { nombreMes, type Mes } from '../lib/presupuesto'
import { Alerta } from './Alerta'
import { BotonEnviar } from './BotonEnviar'
import { Campo } from './Campo'
import { Dialogo } from './Dialogo'

interface Props {
  factura: Factura
  mes: Mes
  fechaInicial: string
  alCerrar(): void
  alPagar(resultado: FacturasMes): void
}

function ultimoDia({ anio, mes }: Mes): string {
  const dia = new Date(Date.UTC(anio, mes, 0)).getUTCDate()
  return `${anio}-${String(mes).padStart(2, '0')}-${dia}`
}

/** Marcar pagada una factura: cuanto se pago de verdad y cuando (dentro del mes de la factura). */
export function PagoFactura({ factura, mes, fechaInicial, alCerrar, alPagar }: Props) {
  const [monto, setMonto] = useState<number | null>(factura.esperado)
  const [fecha, setFecha] = useState(fechaInicial)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const idMonto = useId()
  const primerDia = `${mes.anio}-${String(mes.mes).padStart(2, '0')}-01`

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setError(null)
    const locales: Record<string, string> = {}
    if (!monto) locales.monto = 'Escribe el monto'
    else if (monto > MONTO_MAXIMO) locales.monto = 'El monto es demasiado grande'
    if (!fecha) locales.fecha = 'Elige la fecha'
    else if (fecha < primerDia || fecha > ultimoDia(mes)) locales.fecha = `Debe ser una fecha de ${nombreMes(mes, false)}`
    setErrores(locales)
    if (Object.keys(locales).length > 0) return
    setCargando(true)
    try {
      alPagar(await facturasApi.pagar(mes.anio, mes.mes, factura.gastoFijoId, monto ?? 0, fecha))
      alCerrar()
    } catch (e) {
      setError(mensajeDeError(e))
      setErrores(camposDeError(e))
    } finally {
      setCargando(false)
    }
  }

  return (
    <Dialogo titulo={`Pagar ${factura.concepto}`} alCerrar={alCerrar}>
      <form onSubmit={enviar} noValidate>
        <p className="texto-suave">
          Esperado: <strong>{formatearPesos(factura.esperado)}</strong>
          {factura.cuota !== null && ` · Cuota ${factura.cuota} de ${factura.cuotas}`}. Se registra como gasto en{' '}
          {factura.categoriaNombre ?? 'su categoría'}.
        </p>
        {error && <Alerta tipo="error">{error}</Alerta>}

        <div className="campo">
          <label htmlFor={idMonto}>¿Cuánto pagaste?</label>
          <div className={`entrada-monto${errores.monto ? ' con-error' : ''}`}>
            <span aria-hidden="true">$</span>
            <input
              id={idMonto}
              inputMode="numeric"
              autoComplete="off"
              value={formatearMontoEntrada(monto)}
              onChange={(e) => setMonto(leerMonto(e.target.value))}
              aria-invalid={errores.monto ? true : undefined}
            />
          </div>
          {errores.monto && <span className="error-campo">{errores.monto}</span>}
        </div>

        <Campo
          etiqueta="Fecha del pago"
          type="date"
          min={primerDia}
          max={ultimoDia(mes)}
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          error={errores.fecha}
        />

        <div className="fila-botones">
          <BotonEnviar cargando={cargando}>Marcar pagada</BotonEnviar>
          <button type="button" className="boton boton-texto" onClick={alCerrar}>
            Cancelar
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
