import { useEffect, useState } from 'react'
import { API_URL, apiGet, type HealthResponse } from './lib/api'
import './App.css'

type Estado =
  | { tipo: 'cargando' }
  | { tipo: 'ok'; data: HealthResponse }
  | { tipo: 'error'; mensaje: string }

function App() {
  const [estado, setEstado] = useState<Estado>({ tipo: 'cargando' })

  useEffect(() => {
    apiGet<HealthResponse>('/api/health')
      .then((data) => setEstado({ tipo: 'ok', data }))
      .catch((error: Error) => setEstado({ tipo: 'error', mensaje: error.message }))
  }, [])

  return (
    <main className="app">
      <h1>Finix</h1>
      <p className="subtitulo">Proyecto base: React + Vite + TypeScript</p>

      <section className="tarjeta">
        <h2>Conexión con el backend</h2>
        <p className="url">{API_URL}</p>
        {estado.tipo === 'cargando' && <p>Comprobando…</p>}
        {estado.tipo === 'ok' && (
          <p className="ok">
            Conectado a <strong>{estado.data.service}</strong> ({estado.data.status})
          </p>
        )}
        {estado.tipo === 'error' && (
          <p className="error">
            Sin conexión: {estado.mensaje}. ¿Está corriendo finix-backend?
          </p>
        )}
      </section>
    </main>
  )
}

export default App
