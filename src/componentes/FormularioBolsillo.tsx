import { useId, useState, type FormEvent } from 'react'
import { ahorroApi, type Bolsillo, type BolsilloDetalle } from '../lib/ahorroApi'
import { camposDeError, mensajeDeError } from '../lib/errores'
import { formatearMontoEntrada, leerMonto, MONTO_MAXIMO } from '../lib/montos'
import { PALETA } from '../lib/presupuesto'
import { Alerta } from './Alerta'
import { BotonEnviar } from './BotonEnviar'
import { Campo } from './Campo'
import { Dialogo } from './Dialogo'
import { useConfirmacion } from './useConfirmacion'

interface Props {
  /** null = bolsillo nuevo */
  bolsillo: Bolsillo | null
  /** Color sugerido para uno nuevo. */
  colorSugerido?: string
  alCerrar(): void
  /** Detalle guardado; null si se elimino. */
  alGuardar(resultado: BolsilloDetalle | null): void
}

/** Crear o editar un bolsillo: nombre, color, meta y saldo inicial; tambien archivarlo o eliminarlo. */
export function FormularioBolsillo({ bolsillo, colorSugerido = PALETA[0], alCerrar, alGuardar }: Props) {
  const [nombre, setNombre] = useState(bolsillo?.nombre ?? '')
  const [color, setColor] = useState(bolsillo?.color ?? colorSugerido)
  const [meta, setMeta] = useState<number | null>(bolsillo?.meta ?? null)
  const [saldoInicial, setSaldoInicial] = useState<number | null>(bolsillo?.saldoInicial || null)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const [preguntar, confirmacion] = useConfirmacion()
  const idMeta = useId()
  const idInicial = useId()
  const colores = PALETA.includes(color) ? PALETA : [...PALETA, color]

  async function ejecutar(accion: () => Promise<BolsilloDetalle | null>) {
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
    if (!nombre.trim()) locales.nombre = 'Escribe un nombre'
    if (meta !== null && meta > MONTO_MAXIMO) locales.meta = 'La meta es demasiado grande'
    if (saldoInicial !== null && saldoInicial > MONTO_MAXIMO) locales.saldoInicial = 'El saldo es demasiado grande'
    setErrores(locales)
    if (Object.keys(locales).length > 0) return
    const datos = { nombre, color, meta: meta || null, saldoInicial: saldoInicial ?? 0 }
    void ejecutar(() => (bolsillo ? ahorroApi.editar(bolsillo.id, datos) : ahorroApi.crear(datos)))
  }

  async function eliminar() {
    if (!bolsillo) return
    const confirmado = await preguntar({
      titulo: '¿Eliminar el bolsillo?',
      mensaje: (
        <>
          Se elimina <strong>{bolsillo.nombre}</strong>. No se puede deshacer.
        </>
      ),
      textoConfirmar: 'Eliminar',
      icono: '🗑️',
      peligro: true,
    })
    if (confirmado) void ejecutar(async () => (await ahorroApi.eliminar(bolsillo.id), null))
  }

  return (
    <Dialogo titulo={bolsillo ? 'Editar bolsillo' : 'Nuevo bolsillo'} alCerrar={alCerrar}>
      <form onSubmit={enviar} noValidate>
        {error && <Alerta tipo="error">{error}</Alerta>}
        <Campo
          etiqueta="Nombre"
          maxLength={50}
          autoFocus={!bolsillo}
          placeholder="Ej.: Emergencias, Viaje, Moto"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          error={errores.nombre}
        />

        <fieldset className="campo selector-color">
          <legend>Color</legend>
          <div className="colores">
            {colores.map((c, i) => (
              <label key={c} className="opcion-color" style={{ background: c }}>
                <input
                  type="radio"
                  name="color-bolsillo"
                  value={c}
                  checked={color === c}
                  onChange={() => setColor(c)}
                  aria-label={`Color ${i + 1}`}
                />
              </label>
            ))}
          </div>
        </fieldset>

        <CampoMonto
          id={idMeta}
          etiqueta="Meta (opcional)"
          ayuda="Cuánto quieres juntar en este bolsillo."
          valor={meta}
          alCambiar={setMeta}
          error={errores.meta}
        />
        <CampoMonto
          id={idInicial}
          etiqueta="Saldo inicial (opcional)"
          ayuda="Lo que ya tienes guardado. No se resta de ningún mes."
          valor={saldoInicial}
          alCambiar={setSaldoInicial}
          error={errores.saldoInicial}
        />

        <div className="fila-botones">
          <BotonEnviar cargando={cargando}>{bolsillo ? 'Guardar cambios' : 'Crear bolsillo'}</BotonEnviar>
          {bolsillo && (
            <button
              type="button"
              className="boton boton-secundario"
              disabled={cargando}
              onClick={() => void ejecutar(() => ahorroApi.archivar(bolsillo.id, !bolsillo.archivado))}
            >
              {bolsillo.archivado ? 'Reactivar' : 'Archivar'}
            </button>
          )}
          {bolsillo && bolsillo.movimientos === 0 && (
            <button type="button" className="boton boton-peligro" disabled={cargando} onClick={() => void eliminar()}>
              Eliminar
            </button>
          )}
          <button type="button" className="boton boton-texto" onClick={alCerrar}>
            Cancelar
          </button>
        </div>
        {bolsillo && !bolsillo.archivado && bolsillo.saldo !== 0 && (
          <p className="texto-suave nota-formulario">Para archivarlo primero retira todo su saldo.</p>
        )}
      </form>
      {confirmacion}
    </Dialogo>
  )
}

interface PropsMonto {
  id: string
  etiqueta: string
  ayuda?: string
  valor: number | null
  alCambiar(valor: number | null): void
  error?: string
  autoFocus?: boolean
}

/** Campo de pesos con puntos de miles. */
export function CampoMonto({ id, etiqueta, ayuda, valor, alCambiar, error, autoFocus }: PropsMonto) {
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      <div className={`entrada-monto${error ? ' con-error' : ''}`}>
        <span aria-hidden="true">$</span>
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          autoFocus={autoFocus}
          value={formatearMontoEntrada(valor)}
          onChange={(e) => alCambiar(leerMonto(e.target.value))}
          aria-invalid={error ? true : undefined}
          aria-describedby={ayuda ? `${id}-ayuda` : undefined}
        />
      </div>
      {error ? (
        <span className="error-campo">{error}</span>
      ) : (
        ayuda && (
          <span id={`${id}-ayuda`} className="ayuda">
            {ayuda}
          </span>
        )
      )}
    </div>
  )
}
