import { useId, useState, type FormEvent } from 'react'
import {
  ahorroApi,
  TIPOS_BOLSILLO,
  textoTipo,
  type Bolsillo,
  type BolsilloDetalle,
  type MovimientoBolsillo,
  type TipoMovimientoBolsillo,
} from '../lib/ahorroApi'
import { camposDeError, mensajeDeError } from '../lib/errores'
import { formatearPesos } from '../lib/formato'
import { MONTO_MAXIMO } from '../lib/montos'
import { Alerta } from './Alerta'
import { BotonEnviar } from './BotonEnviar'
import { Campo } from './Campo'
import { Dialogo } from './Dialogo'
import { CampoMonto } from './FormularioBolsillo'
import { useConfirmacion } from './useConfirmacion'

/** Ejemplo del campo Concepto según lo que se registra. */
const EJEMPLO_CONCEPTO: Record<TipoMovimientoBolsillo, string> = {
  APORTE: 'Ej.: Aporte de la quincena',
  RETIRO: 'Ej.: Pago del tiquete',
  RENDIMIENTO: 'Ej.: Intereses de diciembre',
}

interface Props {
  bolsillo: Bolsillo
  /** null = movimiento nuevo del tipo indicado */
  movimiento: MovimientoBolsillo | null
  tipoInicial: TipoMovimientoBolsillo
  fechaInicial: string
  alCerrar(): void
  alGuardar(resultado: BolsilloDetalle): void
}

const AYUDA: Record<TipoMovimientoBolsillo, string> = {
  APORTE: 'Sale de tu disponible del mes y cuenta en tu presupuesto de ahorro.',
  RETIRO: 'Vuelve a tu disponible del mes. Si es para pagar algo, registra ese gasto en Movimientos.',
  RENDIMIENTO: 'Intereses o ganancias: suben el saldo del bolsillo sin tocar tu disponible.',
}

/** Aportar, retirar o registrar un rendimiento (o corregir uno ya registrado). */
export function FormularioMovimientoBolsillo({
  bolsillo,
  movimiento,
  tipoInicial,
  fechaInicial,
  alCerrar,
  alGuardar,
}: Props) {
  const [tipo, setTipo] = useState<TipoMovimientoBolsillo>(movimiento?.tipo ?? tipoInicial)
  const [monto, setMonto] = useState<number | null>(movimiento?.monto ?? null)
  const [fecha, setFecha] = useState(movimiento?.fecha ?? fechaInicial)
  const [concepto, setConcepto] = useState(movimiento?.concepto ?? '')
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const [preguntar, confirmacion] = useConfirmacion()
  const idMonto = useId()

  // Lo que se puede retirar: el saldo sin contar este mismo movimiento si se esta corrigiendo
  const efectoActual = movimiento ? (movimiento.tipo === 'RETIRO' ? -movimiento.monto : movimiento.monto) : 0
  const disponible = bolsillo.saldo - efectoActual

  async function ejecutar(accion: () => Promise<BolsilloDetalle>) {
    setError(null)
    setCargando(true)
    try {
      alGuardar(await accion())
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
    const locales: Record<string, string> = {}
    if (!monto) locales.monto = 'Escribe el monto'
    else if (monto > MONTO_MAXIMO) locales.monto = 'El monto es demasiado grande'
    else if (tipo === 'RETIRO' && monto > disponible) locales.monto = `Solo hay ${formatearPesos(disponible)} en el bolsillo`
    if (!fecha) locales.fecha = 'Elige la fecha'
    setErrores(locales)
    if (Object.keys(locales).length > 0) return
    const datos = { tipo, monto: monto ?? 0, fecha, concepto: concepto || null }
    void ejecutar(() =>
      movimiento ? ahorroApi.editarMovimiento(movimiento.id, datos) : ahorroApi.mover(bolsillo.id, datos),
    )
  }

  async function eliminar() {
    if (!movimiento) return
    const confirmado = await preguntar({
      titulo: `¿Eliminar este ${textoTipo(movimiento.tipo).toLowerCase()}?`,
      mensaje: (
        <>
          Se borra el {textoTipo(movimiento.tipo).toLowerCase()} de <strong>{formatearPesos(movimiento.monto)}</strong> de{' '}
          {bolsillo.nombre}. No se puede deshacer.
        </>
      ),
      textoConfirmar: 'Eliminar',
      icono: '🗑️',
      peligro: true,
    })
    if (confirmado) void ejecutar(() => ahorroApi.eliminarMovimiento(movimiento.id))
  }

  return (
    <Dialogo titulo={movimiento ? `Editar ${textoTipo(tipo).toLowerCase()}` : bolsillo.nombre} alCerrar={alCerrar}>
      <form onSubmit={enviar} noValidate>
        {error && <Alerta tipo="error">{error}</Alerta>}
        <div className="selector-tipo selector-bolsillo" role="radiogroup" aria-label="Tipo de movimiento">
          {TIPOS_BOLSILLO.map((t) => (
            <button
              key={t.valor}
              type="button"
              role="radio"
              aria-checked={tipo === t.valor}
              className={`tipo-${t.valor.toLowerCase()}${tipo === t.valor ? ' activo' : ''}`}
              onClick={() => setTipo(t.valor)}
            >
              {t.texto}
            </button>
          ))}
        </div>
        <p className="texto-suave ayuda-tipo">{AYUDA[tipo]}</p>

        <CampoMonto
          id={idMonto}
          etiqueta="Monto"
          ayuda={tipo === 'RETIRO' ? `En el bolsillo: ${formatearPesos(disponible)}` : undefined}
          valor={monto}
          alCambiar={setMonto}
          error={errores.monto}
          autoFocus={!movimiento}
        />
        <Campo
          etiqueta="Fecha"
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          error={errores.fecha}
        />
        <Campo
          etiqueta="Concepto (opcional)"
          maxLength={100}
          placeholder={EJEMPLO_CONCEPTO[tipo]}
          value={concepto}
          onChange={(e) => setConcepto(e.target.value)}
          error={errores.concepto}
        />

        <div className="fila-botones">
          <BotonEnviar cargando={cargando}>{movimiento ? 'Guardar cambios' : `Guardar ${textoTipo(tipo).toLowerCase()}`}</BotonEnviar>
          {movimiento && (
            <button type="button" className="boton boton-peligro" disabled={cargando} onClick={() => void eliminar()}>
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
