import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import { LayoutApp } from './componentes/LayoutApp'
import { RutaPrivada, RutaPublica } from './componentes/Rutas'
import { AuthProvider } from './contexto/AuthContext'
import { CategoriasGrupos } from './paginas/CategoriasGrupos'
import { CodigosRecuperacion } from './paginas/CodigosRecuperacion'
import { Configuracion } from './paginas/Configuracion'
import { Configurar2fa } from './paginas/Configurar2fa'
import { Facturas } from './paginas/Facturas'
import { GastosFijos } from './paginas/GastosFijos'
import { Ahorro } from './paginas/Ahorro'
import { Bolsillo } from './paginas/Bolsillo'
import { Ingresar } from './paginas/Ingresar'
import { Inicio } from './paginas/Inicio'
import { Invitaciones } from './paginas/Invitaciones'
import { Movimientos } from './paginas/Movimientos'
import { NoEncontrada } from './paginas/NoEncontrada'
import { Perfil } from './paginas/Perfil'
import { PresupuestoMes } from './paginas/PresupuestoMes'
import { Recuperar } from './paginas/Recuperar'
import { Registro } from './paginas/Registro'
import { RegistroInicial } from './paginas/RegistroInicial'
import { TiposIngreso } from './paginas/TiposIngreso'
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
      { path: 'movimientos', element: <Movimientos /> },
      { path: 'facturas', element: <Facturas /> },
      { path: 'facturas/gastos-fijos', element: <GastosFijos /> },
      { path: 'ahorro', element: <Ahorro /> },
      { path: 'ahorro/:id', element: <Bolsillo /> },
      { path: 'invitaciones', element: <Invitaciones /> },
      {
        path: 'configuracion',
        element: <Configuracion />,
        children: [
          { index: true, element: <Navigate to="categorias" replace /> },
          { path: 'categorias', element: <CategoriasGrupos /> },
          { path: 'presupuesto', element: <PresupuestoMes /> },
          { path: 'ingresos', element: <TiposIngreso /> },
        ],
      },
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
