import { useEffect, useState, type FormEvent } from 'react'
import { Alerta } from '../componentes/Alerta'
import { BotonEnviar } from '../componentes/BotonEnviar'
import { configuracionApi, type Presupuesto } from '../lib/configuracionApi'
import { mensajeDeError } from '../lib/errores'
import {
  colorGrupo,
  estadoSuma,
  limitarPorcentaje,
  mesActual,
  mismoMes,
  moverMes,
  nombreMes,
  sumar,
  type Mes,
} from '../lib/presupuesto'

/** Porcentaje del ingreso para cada grupo, mes a mes. */
export function PresupuestoMes() {
  const hoy = mesActual()
  const [mes, setMes] = useState<Mes>(hoy)

  return (
    <>
      <p className="texto-suave">
        Reparte tus ingresos del mes entre tus grupos. Un mes que no cambies usa los porcentajes del último mes que
        configuraste.
      </p>
      <div className="selector-mes" role="group" aria-label="Mes del presupuesto">
        <button type="button" className="boton boton-texto" onClick={() => setMes(moverMes(mes, -1))} aria-label="Mes anterior">
          ‹
        </button>
        <div className="mes-elegido" aria-live="polite">
          <strong>{nombreMes(mes)}</strong>
          {mismoMes(mes, hoy) && <span className="texto-suave">Este mes</span>}
        </div>
        <button type="button" className="boton boton-texto" onClick={() => setMes(moverMes(mes, 1))} aria-label="Mes siguiente">
          ›
        </button>
      </div>
      {!mismoMes(mes, hoy) && (
        <button type="button" className="boton boton-texto ir-hoy" onClick={() => setMes(hoy)}>
          Volver a {nombreMes(hoy, false)}
        </button>
      )}
      <EditorMes key={`${mes.anio}-${mes.mes}`} mes={mes} />
    </>
  )
}

function EditorMes({ mes }: { mes: Mes }) {
  const [presupuesto, setPresupuesto] = useState<Presupuesto | null>(null)
  const [valores, setValores] = useState<Record<number, number>>({})
  const [error, setError] = useState<string | null>(null)
  const [guardado, setGuardado] = useState(false)
  const [cargando, setCargando] = useState(false)

  function aplicar(p: Presupuesto) {
    setPresupuesto(p)
    setValores(Object.fromEntries(p.grupos.filter((g) => !g.archivado).map((g) => [g.grupoId, g.porcentaje])))
  }

  useEffect(() => {
    let vigente = true
    configuracionApi
      .presupuesto(mes.anio, mes.mes)
      .then((p) => vigente && aplicar(p))
      .catch((e: unknown) => vigente && setError(mensajeDeError(e)))
    return () => {
      vigente = false
    }
  }, [mes])

  if (!presupuesto) {
    return error ? <Alerta tipo="error">{error}</Alerta> : <p className="texto-suave">Cargando…</p>
  }

  const activos = presupuesto.grupos.filter((g) => !g.archivado)
  const eliminados = presupuesto.grupos.filter((g) => g.archivado)
  const total = sumar(activos.map((g) => valores[g.grupoId] ?? 0))
  const suma = estadoSuma(total)
  const cambiado = activos.some((g) => (valores[g.grupoId] ?? 0) !== g.porcentaje) || eliminados.length > 0

  function cambiar(grupoId: number, valor: number) {
    setGuardado(false)
    setValores({ ...valores, [grupoId]: limitarPorcentaje(valor) })
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    setError(null)
    setCargando(true)
    try {
      const porcentajes = activos.map((g) => ({ grupoId: g.grupoId, porcentaje: valores[g.grupoId] ?? 0 }))
      aplicar(await configuracionApi.guardarPresupuesto(mes.anio, mes.mes, porcentajes))
      setGuardado(true)
    } catch (e) {
      setError(mensajeDeError(e))
    } finally {
      setCargando(false)
    }
  }

  return (
    <form className="tarjeta" onSubmit={guardar} noValidate>
      <p className="origen-presupuesto texto-suave">
        {presupuesto.origen === 'PROPIO' && `Porcentajes guardados para ${nombreMes(mes, false)}.`}
        {presupuesto.origen === 'INICIAL' && 'Usando los porcentajes iniciales (aún no los has cambiado).'}
        {presupuesto.origen === 'HEREDADO' &&
          presupuesto.heredadoAnio !== null &&
          presupuesto.heredadoMes !== null &&
          `Heredado de ${nombreMes({ anio: presupuesto.heredadoAnio, mes: presupuesto.heredadoMes }, false)}.`}
      </p>

      {guardado && (
        <Alerta tipo="exito">
          Guardado. Los meses siguientes que no cambies usarán estos porcentajes.
        </Alerta>
      )}
      {error && <Alerta tipo="error">{error}</Alerta>}
      {eliminados.length > 0 && (
        <Alerta tipo="aviso">
          Este mes incluía {eliminados.map((g) => `${g.nombre} (${g.porcentaje} %)`).join(', ')}, que ya eliminaste.
          Para guardar cambios, reparte ese porcentaje entre tus grupos actuales.
        </Alerta>
      )}

      <div className="barra-presupuesto" aria-hidden="true">
        {activos.map((g, i) => (
          <span
            key={g.grupoId}
            style={{ width: `${Math.min(valores[g.grupoId] ?? 0, 100)}%`, background: colorGrupo(i, g.esAhorro) }}
          />
        ))}
      </div>
      <p className={`estado-suma ${suma.completo ? 'completa' : 'incompleta'}`} role="status">
        {suma.texto}
      </p>

      <ul className="lista-porcentajes">
        {activos.map((g, i) => {
          const valor = valores[g.grupoId] ?? 0
          return (
            <li key={g.grupoId}>
              <label htmlFor={`pct-${g.grupoId}`} className="nombre-porcentaje">
                <span className="punto-color" style={{ background: colorGrupo(i, g.esAhorro) }} aria-hidden="true" />
                {g.nombre}
              </label>
              <div className="control-porcentaje">
                <button
                  type="button"
                  className="boton-paso"
                  onClick={() => cambiar(g.grupoId, valor - 5)}
                  disabled={valor <= 0}
                  aria-label={`Bajar ${g.nombre} 5 %`}
                >
                  −
                </button>
                <input
                  id={`pct-${g.grupoId}`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={100}
                  value={valor}
                  onChange={(e) => cambiar(g.grupoId, Number(e.target.value))}
                  onFocus={(e) => e.target.select()}
                />
                <span aria-hidden="true">%</span>
                <button
                  type="button"
                  className="boton-paso"
                  onClick={() => cambiar(g.grupoId, valor + 5)}
                  disabled={valor >= 100}
                  aria-label={`Subir ${g.nombre} 5 %`}
                >
                  +
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      <BotonEnviar cargando={cargando} disabled={!suma.completo || !cambiado}>
        Guardar para {nombreMes(mes, false)}
      </BotonEnviar>
    </form>
  )
}
