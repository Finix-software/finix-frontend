import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Alerta } from '../componentes/Alerta'
import { Dialogo } from '../componentes/Dialogo'
import { FormularioMovimiento } from '../componentes/FormularioMovimiento'
import { CifrasMes } from '../componentes/ResumenMes'
import { SelectorMes } from '../componentes/SelectorMes'
import { ahorroApi, textoTipo, type MovimientoBolsillo } from '../lib/ahorroApi'
import { configuracionApi, type Grupo, type TipoIngreso } from '../lib/configuracionApi'
import { mensajeDeError } from '../lib/errores'
import { formatearPesos } from '../lib/formato'
import { agruparPorDia, fechaSugerida, hoyBogota, mesDeFecha, tituloDia } from '../lib/montos'
import {
  COLOR_PENDIENTE,
  mesAnterior,
  movimientosApi,
  type Movimiento,
  type ResumenMes,
} from '../lib/movimientosApi'
import { mesActual, mismoMes, nombreMes, type Mes } from '../lib/presupuesto'

type Filtro = 'TODOS' | 'GASTO' | 'INGRESO'

const FILTROS: { valor: Filtro; texto: string }[] = [
  { valor: 'TODOS', texto: 'Todos' },
  { valor: 'GASTO', texto: 'Gastos' },
  { valor: 'INGRESO', texto: 'Ingresos' },
]

/** "2026-12" -> { anio: 2026, mes: 12 }; cualquier otra cosa -> null */
function leerMesUrl(valor: string | null): Mes | null {
  const partes = /^(\d{4})-(\d{2})$/.exec(valor ?? '')
  if (!partes) return null
  const mes = Number(partes[2])
  return mes >= 1 && mes <= 12 ? { anio: Number(partes[1]), mes } : null
}

/** Ingresos y gastos de un mes, con su resumen y el boton para registrar. */
export function Movimientos() {
  const [parametros, setParametros] = useSearchParams()
  const mes = leerMesUrl(parametros.get('mes')) ?? mesActual()
  const [filtro, setFiltro] = useState<Filtro>('TODOS')
  const [version, setVersion] = useState(0)
  const [edicion, setEdicion] = useState<{ movimiento: Movimiento | null } | null>(null)
  const [saldo, setSaldo] = useState<ResumenMes | null>(null)
  const [config, setConfig] = useState<{ grupos: Grupo[]; tipos: TipoIngreso[] } | null>(null)
  const [errorConfig, setErrorConfig] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([configuracionApi.grupos(), configuracionApi.tiposIngreso()])
      .then(([grupos, tipos]) => setConfig({ grupos, tipos }))
      .catch((e: unknown) => setErrorConfig(mensajeDeError(e)))
  }, [])

  const irAMes = useCallback(
    (nuevo: Mes) => {
      const valor = `${nuevo.anio}-${String(nuevo.mes).padStart(2, '0')}`
      setParametros(mismoMes(nuevo, mesActual()) ? {} : { mes: valor }, { replace: true })
    },
    [setParametros],
  )

  const cerrar = useCallback(() => setEdicion(null), [])
  const cerrarSaldo = useCallback(() => setSaldo(null), [])

  function alGuardar(fecha: string) {
    setVersion((v) => v + 1)
    const destino = mesDeFecha(fecha)
    if (!mismoMes(destino, mes)) irAMes(destino)
  }

  return (
    <>
      <h1>Movimientos</h1>
      <SelectorMes mes={mes} alCambiar={irAMes} etiqueta="Mes de los movimientos" />
      {errorConfig && <Alerta tipo="error">{errorConfig}</Alerta>}

      <ContenidoMes
        key={`${mes.anio}-${mes.mes}`}
        mes={mes}
        version={version}
        filtro={filtro}
        alFiltrar={setFiltro}
        alAbrir={(movimiento) => setEdicion({ movimiento })}
        alAbrirSaldo={setSaldo}
      />

      <div className="espacio-flotante" aria-hidden="true" />
      <button
        type="button"
        className="boton-flotante"
        onClick={() => setEdicion({ movimiento: null })}
        disabled={!config}
        aria-label="Agregar movimiento"
      >
        +
      </button>

      {edicion && config && (
        <FormularioMovimiento
          movimiento={edicion.movimiento}
          fechaInicial={fechaSugerida(mes, hoyBogota())}
          grupos={config.grupos}
          tipos={config.tipos}
          alCerrar={cerrar}
          alGuardar={alGuardar}
        />
      )}
      {saldo && config && (
        <CategoriaSaldo
          resumen={saldo}
          grupos={config.grupos}
          alCerrar={cerrarSaldo}
          alGuardar={() => {
            setSaldo(null)
            setVersion((v) => v + 1)
          }}
        />
      )}
    </>
  )
}

interface PropsContenido {
  mes: Mes
  version: number
  filtro: Filtro
  alFiltrar(filtro: Filtro): void
  alAbrir(movimiento: Movimiento): void
  alAbrirSaldo(resumen: ResumenMes): void
}

/** Fila de la lista del mes: un ingreso o gasto, o un aporte / retiro de un bolsillo. */
type Fila = { clase: 'movimiento'; fecha: string; m: Movimiento } | { clase: 'ahorro'; fecha: string; m: MovimientoBolsillo }

/** Une los movimientos y los de bolsillos (ambos del mas reciente al mas antiguo) sin perder el orden. */
function unir(lista: Movimiento[], ahorro: MovimientoBolsillo[]): Fila[] {
  const filas: Fila[] = []
  let i = 0
  let j = 0
  while (i < lista.length || j < ahorro.length) {
    if (j >= ahorro.length || (i < lista.length && lista[i].fecha >= ahorro[j].fecha)) {
      filas.push({ clase: 'movimiento', fecha: lista[i].fecha, m: lista[i++] })
    } else {
      filas.push({ clase: 'ahorro', fecha: ahorro[j].fecha, m: ahorro[j++] })
    }
  }
  return filas
}

function ContenidoMes({ mes, version, filtro, alFiltrar, alAbrir, alAbrirSaldo }: PropsContenido) {
  const navegar = useNavigate()
  const [datos, setDatos] = useState<{ lista: Movimiento[]; ahorro: MovimientoBolsillo[]; resumen: ResumenMes } | null>(
    null,
  )
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let vigente = true
    Promise.all([
      movimientosApi.listar(mes.anio, mes.mes),
      movimientosApi.resumen(mes.anio, mes.mes),
      ahorroApi.delMes(mes.anio, mes.mes),
    ])
      .then(([lista, resumen, ahorro]) => {
        if (!vigente) return
        setDatos({ lista, ahorro, resumen })
        setError(null)
      })
      .catch((e: unknown) => vigente && setError(mensajeDeError(e)))
    return () => {
      vigente = false
    }
  }, [mes, version])

  if (!datos) {
    return error ? <Alerta tipo="error">{error}</Alerta> : <p className="texto-suave">Cargando…</p>
  }

  const { lista, ahorro, resumen } = datos
  const hoy = hoyBogota()
  // Los aportes y retiros no son ingresos ni gastos: solo se ven con "Todos"
  const visibles: Fila[] =
    filtro === 'TODOS'
      ? unir(lista, ahorro)
      : lista.filter((m) => m.tipo === filtro).map((m) => ({ clase: 'movimiento', fecha: m.fecha, m }))
  const anterior = nombreMes(mesAnterior(resumen), false)
  const negativo = resumen.saldoAnterior < 0

  return (
    <>
      {error && <Alerta tipo="error">{error}</Alerta>}
      <CifrasMes resumen={resumen} />

      <div className="pestanas filtro-movimientos" role="group" aria-label="Filtrar movimientos">
        {FILTROS.map((f) => (
          <button
            key={f.valor}
            type="button"
            className={`pestana${filtro === f.valor ? ' activa' : ''}`}
            aria-pressed={filtro === f.valor}
            onClick={() => alFiltrar(f.valor)}
          >
            {f.texto}
          </button>
        ))}
      </div>

      {/* Saldo mes anterior: siempre como ingreso (aunque sea $0); si es negativo, ademas como gasto */}
      {(filtro !== 'GASTO' || negativo) && (
        <section className="dia-movimientos" aria-label="Saldo mes anterior">
          <h2 className="titulo-dia">Saldo de {anterior}</h2>
          <ul className="tarjeta lista-movimientos">
            {filtro !== 'GASTO' && (
              <li>
                <div className="fila-movimiento fija">
                  <span className="punto-color" style={{ background: 'var(--fern)' }} aria-hidden="true" />
                  <span className="datos-movimiento">
                    <span className="concepto">Saldo mes anterior</span>
                    <span className="texto-suave detalle">
                      {negativo ? `En ${anterior} gastaste más de lo que entró` : `Lo que te quedó en ${anterior}`}
                    </span>
                  </span>
                  <span className="monto-movimiento ingreso">+{formatearPesos(Math.max(resumen.saldoAnterior, 0))}</span>
                </div>
              </li>
            )}
            {negativo && filtro !== 'INGRESO' && (
              <li>
                <button type="button" className="fila-movimiento" onClick={() => alAbrirSaldo(resumen)}>
                  <span
                    className="punto-color"
                    style={{ background: resumen.saldoCategoriaColor ?? COLOR_PENDIENTE }}
                    aria-hidden="true"
                  />
                  <span className="datos-movimiento">
                    <span className="concepto">Saldo mes anterior</span>
                    {resumen.saldoCategoriaNombre ? (
                      <span className="texto-suave detalle">{resumen.saldoCategoriaNombre}</span>
                    ) : (
                      <span className="detalle pendiente">Pendiente · toca para elegir la categoría</span>
                    )}
                  </span>
                  <span className="monto-movimiento gasto">−{formatearPesos(-resumen.saldoAnterior)}</span>
                </button>
              </li>
            )}
          </ul>
        </section>
      )}

      {visibles.length === 0 ? (
        <div className="tarjeta centrado">
          <p className="texto-suave" style={{ marginBottom: 0 }}>
            {lista.length === 0 && ahorro.length === 0
              ? `No hay movimientos en ${nombreMes(mes, false)}. Toca + para registrar el primero.`
              : `No hay ${filtro === 'GASTO' ? 'gastos' : 'ingresos'} en ${nombreMes(mes, false)}.`}
          </p>
        </div>
      ) : (
        agruparPorDia(visibles).map((dia) => (
          <section key={dia.fecha} className="dia-movimientos" aria-label={tituloDia(dia.fecha, hoy)}>
            <h2 className="titulo-dia">{tituloDia(dia.fecha, hoy)}</h2>
            <ul className="tarjeta lista-movimientos">
              {dia.items.map((fila) =>
                fila.clase === 'ahorro' ? (
                  <FilaAhorro key={`a${fila.m.id}`} m={fila.m} alAbrir={() => navegar(`/ahorro/${fila.m.bolsilloId}`)} />
                ) : (
                <li key={fila.m.id}>
                  <button type="button" className="fila-movimiento" onClick={() => alAbrir(fila.m)}>
                    <span
                      className="punto-color"
                      style={{ background: fila.m.tipo === 'GASTO' ? (fila.m.categoriaColor ?? '#6c757d') : 'var(--fern)' }}
                      aria-hidden="true"
                    />
                    <span className="datos-movimiento">
                      <span className="concepto">
                        {fila.m.concepto}
                        {fila.m.gastoFijoId !== null && <span className="etiqueta-factura">Factura</span>}
                      </span>
                      <span className="texto-suave detalle">
                        {fila.m.tipo === 'GASTO'
                          ? `${fila.m.categoriaNombre ?? ''}${fila.m.categoriaArchivada ? ' (eliminada)' : ''}`
                          : (fila.m.tipoIngresoNombre ?? 'Ingreso')}
                      </span>
                    </span>
                    <span className={`monto-movimiento ${fila.m.tipo === 'GASTO' ? 'gasto' : 'ingreso'}`}>
                      {fila.m.tipo === 'GASTO' ? '−' : '+'}
                      {formatearPesos(fila.m.monto)}
                    </span>
                  </button>
                </li>
                ),
              )}
            </ul>
          </section>
        ))
      )}
    </>
  )
}

/** Aporte (sale del disponible) o retiro (vuelve) de un bolsillo; al tocarlo se abre el bolsillo. */
function FilaAhorro({ m, alAbrir }: { m: MovimientoBolsillo; alAbrir(): void }) {
  const aporte = m.tipo === 'APORTE'
  return (
    <li>
      <button type="button" className="fila-movimiento" onClick={alAbrir}>
        <span className="punto-color" style={{ background: m.bolsilloColor ?? 'var(--palm-leaf)' }} aria-hidden="true" />
        <span className="datos-movimiento">
          <span className="concepto">
            {m.concepto ?? `${textoTipo(m.tipo)} ${aporte ? 'a' : 'de'} ${m.bolsilloNombre ?? 'un bolsillo'}`}
            <span className="etiqueta-ahorro">Ahorro</span>
          </span>
          <span className="texto-suave detalle">
            {textoTipo(m.tipo)} · {m.bolsilloNombre}
          </span>
        </span>
        <span className={`monto-movimiento ${aporte ? 'ahorro' : 'ingreso'}`}>
          {aporte ? '−' : '+'}
          {formatearPesos(m.monto)}
        </span>
      </button>
    </li>
  )
}

interface PropsSaldo {
  resumen: ResumenMes
  grupos: Grupo[]
  alCerrar(): void
  alGuardar(): void
}

/** Elegir la categoria del saldo negativo que llega del mes anterior. */
function CategoriaSaldo({ resumen, grupos, alCerrar, alGuardar }: PropsSaldo) {
  const [categoriaId, setCategoriaId] = useState<number | null>(resumen.saldoCategoriaId)
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const categorias = grupos.filter((g) => !g.esAhorro).flatMap((g) => g.categorias)
  const extra =
    resumen.saldoCategoriaId && !categorias.some((c) => c.id === resumen.saldoCategoriaId)
      ? [{ id: resumen.saldoCategoriaId, nombre: `${resumen.saldoCategoriaNombre} (eliminada)`, color: resumen.saldoCategoriaColor ?? '#6c757d' }]
      : []

  async function guardar(id: number | null) {
    setError(null)
    setCargando(true)
    try {
      await movimientosApi.asignarCategoriaSaldo(resumen.anio, resumen.mes, id)
      alGuardar()
    } catch (e) {
      setError(mensajeDeError(e))
    } finally {
      setCargando(false)
    }
  }

  return (
    <Dialogo titulo="Saldo mes anterior" alCerrar={alCerrar}>
      <p className="texto-suave">
        En {nombreMes(mesAnterior(resumen), false)} gastaste {formatearPesos(-resumen.saldoAnterior)} más de lo que
        entró. Ese valor cuenta como gasto en {nombreMes(resumen, false)}: elige en qué categoría.
      </p>
      {error && <Alerta tipo="error">{error}</Alerta>}
      <fieldset className="campo selector-chips">
        <legend>Categoría</legend>
        <div className="chips">
          {[...categorias, ...extra].map((c) => (
            <label key={c.id} className={`chip${categoriaId === c.id ? ' activo' : ''}`}>
              <input type="radio" name="categoria-saldo" checked={categoriaId === c.id} onChange={() => setCategoriaId(c.id)} />
              <span className="punto-color" style={{ background: c.color }} aria-hidden="true" />
              {c.nombre}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="fila-botones">
        <button
          type="button"
          className="boton boton-primario"
          disabled={cargando || categoriaId === null || categoriaId === resumen.saldoCategoriaId}
          onClick={() => guardar(categoriaId)}
        >
          Guardar categoría
        </button>
        {resumen.saldoCategoriaId !== null && (
          <button type="button" className="boton boton-secundario" disabled={cargando} onClick={() => guardar(null)}>
            Dejar pendiente
          </button>
        )}
        <button type="button" className="boton boton-texto" onClick={alCerrar}>
          Cancelar
        </button>
      </div>
    </Dialogo>
  )
}
