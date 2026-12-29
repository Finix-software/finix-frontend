import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import type { Grupo } from '../lib/configuracionApi'
import { camposDeError, mensajeDeError } from '../lib/errores'
import { facturasApi, mesATexto, mesSiguiente, textoAMes, textoTotalCuotas, type GastoFijo } from '../lib/facturasApi'
import { formatearMontoEntrada, leerMonto, MONTO_MAXIMO } from '../lib/montos'
import { mesActual, nombreMes } from '../lib/presupuesto'
import { Alerta } from './Alerta'
import { AvanceCuotas } from './AvanceCuotas'
import { BotonEnviar } from './BotonEnviar'
import { Campo } from './Campo'
import { Dialogo } from './Dialogo'
import { useConfirmacion } from './useConfirmacion'

interface Props {
  /** null = gasto fijo nuevo */
  gastoFijo: GastoFijo | null
  grupos: Grupo[]
  alCerrar(): void
  alGuardar(): void
}

/** Crear, editar, terminar o eliminar un gasto fijo (la plantilla de una factura). */
export function FormularioGastoFijo({ gastoFijo, grupos, alCerrar, alGuardar }: Props) {
  const g = gastoFijo
  const [monto, setMonto] = useState<number | null>(g?.monto ?? null)
  const [concepto, setConcepto] = useState(g?.concepto ?? '')
  const [categoriaId, setCategoriaId] = useState<number | null>(g?.categoriaId ?? null)
  const [porCuotas, setPorCuotas] = useState(g?.cuotas != null)
  const [cuotas, setCuotas] = useState(g?.cuotas != null ? String(g.cuotas) : '')
  const [inicio, setInicio] = useState(mesATexto(g ? { anio: g.anioInicio, mes: g.mesInicio } : mesActual()))
  const [dia, setDia] = useState(g?.diaPago != null ? String(g.diaPago) : '')
  const [terminando, setTerminando] = useState(false)
  const [ultimoMes, setUltimoMes] = useState(mesATexto(mesActual()))
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const idMonto = useId()
  const [preguntar, confirmacion] = useConfirmacion()
  const cajaTerminar = useRef<HTMLDivElement>(null)

  // La caja para terminar queda debajo de los botones: se trae a la vista al abrirla
  useEffect(() => {
    if (terminando) cajaTerminar.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [terminando])

  const categorias = grupos.filter((gr) => !gr.esAhorro).flatMap((gr) => gr.categorias)
  const extra =
    g && !categorias.some((c) => c.id === g.categoriaId)
      ? [{ id: g.categoriaId, nombre: `${g.categoriaNombre} (eliminada)`, color: g.categoriaColor ?? '#6c757d' }]
      : []

  function validar(): Record<string, string> {
    const e: Record<string, string> = {}
    if (!monto) e.monto = 'Escribe el monto'
    else if (monto > MONTO_MAXIMO) e.monto = 'El monto es demasiado grande'
    if (!concepto.trim()) e.concepto = 'Escribe un concepto'
    if (!categoriaId) e.categoriaId = 'Elige una categoría'
    if (!textoAMes(inicio)) e.mesInicio = 'Elige el mes de inicio'
    const n = Number(cuotas)
    if (porCuotas && (!Number.isInteger(n) || n < 1 || n > 120)) e.cuotas = 'Las cuotas deben ser entre 1 y 120'
    const d = Number(dia)
    if (dia !== '' && (!Number.isInteger(d) || d < 1 || d > 31)) e.diaPago = 'El día de pago debe estar entre 1 y 31'
    return e
  }

  async function ejecutar(accion: () => Promise<unknown>) {
    setError(null)
    setCargando(true)
    try {
      await accion()
      alGuardar()
      alCerrar()
    } catch (e) {
      setError(mensajeDeError(e))
      setErrores(camposDeError(e))
    } finally {
      setCargando(false)
    }
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    const locales = validar()
    setErrores(locales)
    if (Object.keys(locales).length > 0) return
    const mes = textoAMes(inicio)!
    const datos = {
      concepto,
      monto: monto ?? 0,
      categoriaId,
      diaPago: dia === '' ? null : Number(dia),
      anioInicio: mes.anio,
      mesInicio: mes.mes,
      cuotas: porCuotas ? Number(cuotas) : null,
    }
    void ejecutar(() => (g ? facturasApi.editar(g.id, datos) : facturasApi.crear(datos)))
  }

  function terminar() {
    if (!g) return
    const ultimo = textoAMes(ultimoMes)
    if (!ultimo) {
      setErrores({ ultimoMes: 'Elige el último mes' })
      return
    }
    void ejecutar(() => facturasApi.terminar(g.id, mesSiguiente(ultimo)))
  }

  async function eliminar() {
    if (!g) return
    const confirmado = await preguntar({
      titulo: '¿Eliminar el gasto fijo?',
      mensaje: (
        <>
          <strong>{g.concepto}</strong> deja de aparecer en tus facturas. No se puede deshacer.
        </>
      ),
      textoConfirmar: 'Eliminar',
      icono: '🗑️',
      peligro: true,
    })
    if (confirmado) void ejecutar(() => facturasApi.eliminar(g.id))
  }

  return (
    <Dialogo titulo={g ? 'Editar gasto fijo' : 'Nuevo gasto fijo'} alCerrar={alCerrar}>
      <form onSubmit={enviar} noValidate>
        {error && <Alerta tipo="error">{error}</Alerta>}
        {g && <AvanceCuotas gastoFijo={g} />}
        {g && g.pagos > 0 && (
          <p className="texto-suave">Los cambios aplican a los meses sin pagar; lo ya pagado no cambia.</p>
        )}

        <div className="campo">
          <label htmlFor={idMonto}>{porCuotas ? 'Valor de cada cuota' : 'Monto esperado'}</label>
          <div className={`entrada-monto${errores.monto ? ' con-error' : ''}`}>
            <span aria-hidden="true">$</span>
            <input
              id={idMonto}
              inputMode="numeric"
              autoComplete="off"
              autoFocus={!g}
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
          placeholder="Ej.: Arriendo, Internet, Crédito"
          value={concepto}
          onChange={(e) => setConcepto(e.target.value)}
          error={errores.concepto}
        />

        <fieldset className="campo selector-chips">
          <legend>Categoría</legend>
          <div className="chips">
            {[...categorias, ...extra].map((c) => (
              <label key={c.id} className={`chip${categoriaId === c.id ? ' activo' : ''}`}>
                <input type="radio" name="categoria-fijo" checked={categoriaId === c.id} onChange={() => setCategoriaId(c.id)} />
                <span className="punto-color" style={{ background: c.color }} aria-hidden="true" />
                {c.nombre}
              </label>
            ))}
          </div>
          {errores.categoriaId && <span className="error-campo">{errores.categoriaId}</span>}
        </fieldset>

        <div className="selector-tipo selector-frecuencia" role="radiogroup" aria-label="Frecuencia">
          {[false, true].map((cuotasSi) => (
            <button
              key={String(cuotasSi)}
              type="button"
              role="radio"
              aria-checked={porCuotas === cuotasSi}
              className={porCuotas === cuotasSi ? 'activo' : undefined}
              onClick={() => setPorCuotas(cuotasSi)}
            >
              {cuotasSi ? 'Por cuotas' : 'Cada mes'}
            </button>
          ))}
        </div>

        <div className="fila-campos">
          <Campo
            etiqueta={porCuotas ? 'Mes de la primera cuota' : 'Desde el mes'}
            type="month"
            min="2000-01"
            max="2100-12"
            placeholder="AAAA-MM"
            value={inicio}
            onChange={(e) => setInicio(e.target.value)}
            error={errores.mesInicio}
          />
          {porCuotas && (
            <Campo
              etiqueta="Número de cuotas"
              type="number"
              inputMode="numeric"
              min={1}
              max={120}
              value={cuotas}
              onChange={(e) => setCuotas(e.target.value)}
              error={errores.cuotas}
            />
          )}
        </div>
        {porCuotas && textoTotalCuotas(monto, Number(cuotas)) && (
          <p className="total-cuotas" aria-live="polite">
            {textoTotalCuotas(monto, Number(cuotas))}
          </p>
        )}

        <Campo
          etiqueta="Día de pago (opcional)"
          type="number"
          inputMode="numeric"
          min={1}
          max={31}
          placeholder="Ej.: 15"
          ayuda="Para ordenarlas y avisarte cuáles vencieron. Si el mes es más corto, vence el último día."
          value={dia}
          onChange={(e) => setDia(e.target.value)}
          error={errores.diaPago}
        />

        <div className="fila-botones">
          <BotonEnviar cargando={cargando}>{g ? 'Guardar cambios' : 'Guardar'}</BotonEnviar>
          {g && !g.terminado && !terminando && (
            <button type="button" className="boton boton-secundario" onClick={() => setTerminando(true)}>
              Terminar
            </button>
          )}
          {g?.terminado && (
            <button
              type="button"
              className="boton boton-secundario"
              disabled={cargando}
              onClick={() => ejecutar(() => facturasApi.terminar(g.id, null))}
            >
              Reanudar
            </button>
          )}
          {g && g.pagos === 0 && (
            <button type="button" className="boton boton-peligro" disabled={cargando} onClick={eliminar}>
              Eliminar
            </button>
          )}
          <button type="button" className="boton boton-texto" onClick={alCerrar}>
            Cancelar
          </button>
        </div>

        {terminando && (
          <div className="caja-terminar" ref={cajaTerminar}>
            <Campo
              etiqueta="Último mes en que aparece"
              type="month"
              min="2000-01"
              max="2100-12"
              placeholder="AAAA-MM"
              value={ultimoMes}
              onChange={(e) => setUltimoMes(e.target.value)}
              error={errores.ultimoMes}
              ayuda={
                textoAMes(ultimoMes)
                  ? `Desde ${nombreMes(mesSiguiente(textoAMes(ultimoMes)!), false)} ya no aparece. Los meses pagados no cambian.`
                  : undefined
              }
            />
            <div className="fila-botones">
              <button type="button" className="boton boton-primario" disabled={cargando} onClick={terminar}>
                Terminar gasto fijo
              </button>
              <button type="button" className="boton boton-texto" onClick={() => setTerminando(false)}>
                No terminar
              </button>
            </div>
          </div>
        )}
      </form>
      {confirmacion}
    </Dialogo>
  )
}
