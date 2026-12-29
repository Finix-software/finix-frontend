import { createBrowserRouter, RouterProvider } from 'react-router'
import { LayoutApp } from './componentes/LayoutApp'
import { RutaPrivada, RutaPublica } from './componentes/Rutas'
import { AuthProvider } from './contexto/AuthContext'
import { CodigosRecuperacion } from './paginas/CodigosRecuperacion'
import { Configurar2fa } from './paginas/Configurar2fa'
import { Ingresar } from './paginas/Ingresar'
import { Inicio } from './paginas/Inicio'
import { Invitaciones } from './paginas/Invitaciones'
import { NoEncontrada } from './paginas/NoEncontrada'
import { Perfil } from './paginas/Perfil'
import { Recuperar } from './paginas/Recuperar'
import { Registro } from './paginas/Registro'
import { RegistroInicial } from './paginas/RegistroInicial'
import { Verificar2fa } from './paginas/Verificar2fa'

const router = createBrowserRouter([
  { path: '/ingresar', element: <RutaPublica><Ingresar /></RutaPublica> },
  { path: '/registro', element: <RutaPublica><Registro /></RutaPublica> },
  { path: '/registro/inicial', element: <RutaPublica><RegistroInicial /></RutaPublica> },
  { path: '/recuperar', element: <RutaPublica><Recuperar /></RutaPublica> },
  { path: '/2fa/configurar', element: <RutaPublica><Configurar2fa /></RutaPublica> },
  { path: '/2fa/verificar', element: <RutaPublica><Verificar2fa /></RutaPublica> },
  { path: '/2fa/codigos', element: <RutaPrivada><CodigosRecuperacion /></RutaPrivada> },
  {
    path: '/',
    element: <RutaPrivada><LayoutApp /></RutaPrivada>,
    children: [
      { index: true, element: <Inicio /> },
      { path: 'perfil', element: <Perfil /> },
      { path: 'invitaciones', element: <Invitaciones /> },
    ],
  },
  { path: '*', element: <NoEncontrada /> },
])

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  )
}
