import QRCode from 'qrcode'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { Alerta } from '../componentes/Alerta'
import { BotonEnviar } from '../componentes/BotonEnviar'
import { Campo } from '../componentes/Campo'
import { LayoutAcceso } from '../componentes/LayoutAcceso'
import { useAuth } from '../contexto/useAuth'
import type { Configuracion2fa } from '../lib/authApi'
import { mensajeDeError } from '../lib/errores'
import { limpiarCodigo } from '../lib/validacion'

/** Configuracion obligatoria del 2FA en el primer ingreso. */
export function Configurar2fa() {
  const { paso, configurar2fa, activar2fa } = useAuth()
  const navegar = useNavigate()
  const [alertaVista, setAlertaVista] = useState(false)
  const [config, setConfig] = useState<Configuracion2fa | null>(null)
  const [qr, setQr] = useState<string | null>(null)
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [copiado, setCopiado] = useState(false)
  const [cargando, setCargando] = useState(false)
  const pedido = useRef(false)

  const puedeConfigurar = paso?.estado === 'CONFIGURAR_2FA'

  useEffect(() => {
    if (!puedeConfigurar || pedido.current) return
    pedido.current = true
    configurar2fa()
      .then(async (c) => {
        setConfig(c)
        setQr(
          await QRCode.toDataURL(c.otpauthUri, {
            margin: 1,
            width: 440,
            color: { dark: '#132a13', light: '#ffffff' },
          }),
        )
      })
      .catch((e) => setError(mensajeDeError(e)))
  }, [puedeConfigurar, configurar2fa])

  if (!puedeConfigurar) {
    return <Navigate to="/ingresar" replace />
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setError(null)
    setCargando(true)
    try {
      await activar2fa(codigo)
      navegar('/2fa/codigos', { replace: true })
    } catch (e) {
      setError(mensajeDeError(e))
      setCodigo('')
    } finally {
      setCargando(false)
    }
  }

  async function copiarClave() {
    if (!config) return
    await navigator.clipboard.writeText(config.secreto)
    setCopiado(true)
  }

  return (
    <LayoutAcceso titulo="Verificación en dos pasos" subtitulo="Paso obligatorio para proteger tus finanzas.">
      {!alertaVista && (
        <div className="dialogo-fondo" role="alertdialog" aria-modal="true" aria-labelledby="titulo-alerta-2fa">
          <div className="dialogo">
            <div className="icono" aria-hidden="true">
              🔐
            </div>
            <h2 id="titulo-alerta-2fa" className="centrado">
              Activa la verificación en dos pasos
            </h2>
            <p className="texto-suave centrado">
              Antes de usar Finix debes vincular una app autenticadora (Google Authenticator, Microsoft Authenticator u
              otra). Te pediremos su código de 6 dígitos al iniciar sesión y para recuperar tu contraseña.
            </p>
            <button type="button" className="boton boton-primario" onClick={() => setAlertaVista(true)} autoFocus>
              Entendido, configurar ahora
            </button>
          </div>
        </div>
      )}

      {error && <Alerta tipo="error">{error}</Alerta>}

      <ol className="pasos">
        <li>Instala una app autenticadora en tu celular.</li>
        <li>Escanea el código QR o agrega la clave manualmente.</li>
        <li>Escribe el código de 6 dígitos que muestra la app.</li>
      </ol>

      {config && (
        <>
          {qr && (
            <div className="qr">
              <img src={qr} alt="Código QR para vincular Finix con tu app autenticadora" />
            </div>
          )}
          <a className="boton boton-secundario" href={config.otpauthUri} style={{ marginBottom: '0.75rem' }}>
            Abrir en mi app autenticadora
          </a>
          <p className="ayuda texto-suave" style={{ fontSize: '0.85rem', marginBottom: 0 }}>
            ¿Estás en el celular? Usa el botón de arriba o copia esta clave en tu app:
          </p>
          <code className="clave-secreta">{config.secreto.match(/.{1,4}/g)?.join(' ')}</code>
          <button type="button" className="boton boton-texto" onClick={copiarClave} style={{ marginBottom: '1rem' }}>
            {copiado ? '✓ Clave copiada' : 'Copiar clave'}
          </button>

          <form onSubmit={enviar} noValidate>
            <Campo
              etiqueta="Código de 6 dígitos"
              className="codigo-input"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              value={codigo}
              onChange={(e) => setCodigo(limpiarCodigo(e.target.value))}
            />
            <BotonEnviar cargando={cargando} disabled={codigo.length !== 6}>
              Activar y continuar
            </BotonEnviar>
          </form>
        </>
      )}
      {!config && !error && <p className="texto-suave centrado">Generando tu código QR…</p>}
    </LayoutAcceso>
  )
}
