import { useId, useState, type FormEvent } from 'react'
import type { Grupo, TipoIngreso } from '../lib/configuracionApi'
import { camposDeError, mensajeDeError } from '../lib/errores'
import { formatearMontoEntrada, leerMonto, MONTO_MAXIMO } from '../lib/montos'
import { movimientosApi, type Movimiento, type TipoMovimiento } from '../lib/movimientosApi'
import { nombreMes } from '../lib/presupuesto'
import { Alerta } from './Alerta'
import { BotonEnviar } from './BotonEnviar'
import { Campo } from './Campo'
import { Dialogo } from './Dialogo'
import { useConfirmacion } from './useConfirmacion'

interface Props {
  /** null = movimiento nuevo */
  movimiento: Movimiento | null
  fechaInicial: string
  grupos: Grupo[]
  tipos: TipoIngreso[]
  alCerrar(): void
  /** Se llama tras guardar o eliminar, con la fecha afectada. */
  alGuardar(fecha: string): void
}

/** Registrar o corregir un ingreso o un gasto. */
export function FormularioMovimiento({ movimiento, fechaInicial, grupos, tipos, alCerrar, alGuardar }: Props) {
  const [tipo, setTipo] = useState<TipoMovimiento>(movimiento?.tipo ?? 'GASTO')
  const [monto, setMonto] = useState<number | null>(movimiento?.monto ?? null)
  const [concepto, setConcepto] = useState(movimiento?.concepto ?? '')
  const [categoriaId, setCategoriaId] = useState<number | null>(movimiento?.categoriaId ?? null)
  const [tipoIngresoId, setTipoIngresoId] = useState<number | null>(movimiento?.tipoIngresoId ?? null)
  const [fecha, setFecha] = useState(movimiento?.fecha ?? fechaInicial)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const idMonto = useId()
  const [preguntar, confirmacion] = useConfirmacion()

  // Pago de una factura: sigue siendo un gasto y su fecha debe quedar en el mes de la factura
  const periodo = movimiento?.periodoFactura ?? null
  const mesFactura = periodo !== null ? { anio: Math.floor(periodo / 100), mes: periodo % 100 } : null
  const limites = mesFactura
    ? {
        min: `${mesFactura.anio}-${String(mesFactura.mes).padStart(2, '0')}-01`,
        max: `${mesFactura.anio}-${String(mesFactura.mes).padStart(2, '0')}-${new Date(Date.UTC(mesFactura.anio, mesFactura.mes, 0)).getUTCDate()}`,
      }
    : { min: '2000-01-01', max: '2100-12-31' }

  // Categorias activas; si el gasto tiene una ya eliminada, se muestra para poder conservarla
  const categorias = grupos.filter((g) => !g.esAhorro).flatMap((g) => g.categorias)
  const extra =
    movimiento?.categoriaId && !categorias.some((c) => c.id === movimiento.categoriaId)
      ? [{ id: movimiento.categoriaId, nombre: `${movimiento.categoriaNombre} (eliminada)`, color: movimiento.categoriaColor ?? '#6c757d' }]
      : []
  const tiposVisibles =
    movimiento?.tipoIngresoId && !tipos.some((t) => t.id === movimiento.tipoIngresoId)
      ? [...tipos, { id: movimiento.tipoIngresoId, nombre: `${movimiento.tipoIngresoNombre} (eliminado)` }]
      : tipos

  function validar(): Record<string, string> {
    const e: Record<string, string> = {}
    if (!monto) e.monto = 'Escribe el monto'
    else if (monto > MONTO_MAXIMO) e.monto = 'El monto es demasiado grande'
    if (!concepto.trim()) e.concepto = 'Escribe un concepto'
    if (tipo === 'GASTO' && !categoriaId) e.categoriaId = 'Elige una categoría'
    if (!fecha) e.fecha = 'Elige la fecha'
    else if (mesFactura && (fecha < limites.min || fecha > limites.max)) {
      e.fecha = `Debe ser una fecha de ${nombreMes(mesFactura, false)}`
    }
    return e
  }

  async function guardar(seguir: boolean) {
    setError(null)
    setAviso(null)
    const locales = validar()
    setErrores(locales)
    if (Object.keys(locales).length > 0) return
    setCargando(true)
    try {
      const datos = { tipo, concepto, monto: monto ?? 0, fecha, categoriaId, tipoIngresoId }
      if (movimiento) {
        await movimientosApi.editar(movimiento.id, datos)
      } else {
        await movimientosApi.crear(datos)
      }
      alGuardar(fecha)
      if (seguir) {
        setMonto(null)
        setConcepto('')
        setAviso(`${tipo === 'GASTO' ? 'Gasto' : 'Ingreso'} guardado. Agrega el siguiente.`)
        document.getElementById(idMonto)?.focus()
      } else {
        alCerrar()
      }
    } catch (e) {
      setError(mensajeDeError(e))
      setErrores(camposDeError(e))
    } finally {
      setCargando(false)
    }
  }

  async function eliminar() {
    if (!movimiento) return
    const confirmado = await preguntar({
      titulo: `¿Eliminar este ${movimiento.tipo === 'GASTO' ? 'gasto' : 'ingreso'}?`,
      mensaje: mesFactura ? (
        <>
          <strong>{movimiento.concepto}</strong> se borra y la factura de {nombreMes(mesFactura, false)} queda sin pagar.
        </>
      ) : (
        <>
          <strong>{movimiento.concepto}</strong> se borra de tus movimientos. No se puede deshacer.
        </>
      ),
      textoConfirmar: 'Eliminar',
      icono: '🗑️',
      peligro: true,
    })
    if (!confirmado) return
    try {
      await movimientosApi.eliminar(movimiento.id)
      alGuardar(movimiento.fecha)
      alCerrar()
    } catch (e) {
      setError(mensajeDeError(e))
    }
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    void guardar(false)
  }

  const titulo = movimiento ? `Editar ${movimiento.tipo === 'GASTO' ? 'gasto' : 'ingreso'}` : 'Nuevo movimiento'

  return (
    <Dialogo titulo={titulo} alCerrar={alCerrar}>
      <form onSubmit={enviar} noValidate>
        {error && <Alerta tipo="error">{error}</Alerta>}
        {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
        {mesFactura && (
          <Alerta tipo="info">
            Es el pago de una factura de {nombreMes(mesFactura, false)}. Si lo eliminas, la factura queda sin pagar.
          </Alerta>
        )}

        {!mesFactura && <div className="selector-tipo" role="radiogroup" aria-label="Tipo de movimiento">
          {(['GASTO', 'INGRESO'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={tipo === t}
              className={`tipo-${t.toLowerCase()}${tipo === t ? ' activo' : ''}`}
              onClick={() => setTipo(t)}
            >
              {t === 'GASTO' ? 'Gasto' : 'Ingreso'}
            </button>
          ))}
        </div>}

        <div className="campo">
          <label htmlFor={idMonto}>Monto</label>
          <div className={`entrada-monto${errores.monto ? ' con-error' : ''}`}>
            <span aria-hidden="true">$</span>
            <input
              id={idMonto}
              inputMode="numeric"
              autoComplete="off"
              autoFocus={!movimiento}
              placeholder="0"
              value={formatearMontoEntrada(monto)}
              onChange={(e) => setMonto(leerMonto(e.target.value))}
              aria-invalid={errores.monto ? true : undefined}
            />
          </div>
          {errores.monto && <span className="error-campo">{errores.monto}</span>}
        </div>

        <Campo
          etiqueta="Concepto"
          maxLength={100}
          placeholder={tipo === 'GASTO' ? 'Ej.: Mercado' : 'Ej.: Quincena'}
          value={concepto}
          onChange={(e) => setConcepto(e.target.value)}
          error={errores.concepto}
        />

        {tipo === 'GASTO' ? (
          <fieldset className="campo selector-chips">
            <legend>Categoría</legend>
            <div className="chips">
              {[...categorias, ...extra].map((c) => (
                <label key={c.id} className={`chip${categoriaId === c.id ? ' activo' : ''}`}>
                  <input
                    type="radio"
                    name="categoria"
                    checked={categoriaId === c.id}
                    onChange={() => setCategoriaId(c.id)}
                  />
                  <span className="punto-color" style={{ background: c.color }} aria-hidden="true" />
                  {c.nombre}
                </label>
              ))}
            </div>
            {errores.categoriaId && <span className="error-campo">{errores.categoriaId}</span>}
          </fieldset>
        ) : (
          <fieldset className="campo selector-chips">
            <legend>Tipo de ingreso (opcional)</legend>
            <div className="chips">
              <label className={`chip${tipoIngresoId === null ? ' activo' : ''}`}>
                <input type="radio" name="tipo-ingreso" checked={tipoIngresoId === null} onChange={() => setTipoIngresoId(null)} />
                Sin tipo
              </label>
              {tiposVisibles.map((t) => (
                <label key={t.id} className={`chip${tipoIngresoId === t.id ? ' activo' : ''}`}>
                  <input
                    type="radio"
                    name="tipo-ingreso"
                    checked={tipoIngresoId === t.id}
                    onChange={() => setTipoIngresoId(t.id)}
                  />
                  {t.nombre}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <Campo
          etiqueta="Fecha"
          type="date"
          min={limites.min}
          max={limites.max}
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          error={errores.fecha}
        />

        <div className="fila-botones">
          <BotonEnviar cargando={cargando}>{movimiento ? 'Guardar cambios' : 'Guardar'}</BotonEnviar>
          {!movimiento && (
            <button type="button" className="boton boton-secundario" disabled={cargando} onClick={() => guardar(true)}>
              Guardar y agregar otro
            </button>
          )}
          {movimiento && (
            <button type="button" className="boton boton-peligro" onClick={eliminar}>
              Eliminar
            </button>
          )}
          <button type="button" className="boton boton-texto" onClick={alCerrar}>
            Cancelar
          </button>
        </div>
      </form>
      {confirmacion}
    </Dialogo>
  )
}
