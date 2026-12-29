import type { ReactNode } from 'react'

const ICONOS = { error: '⚠️', aviso: '🔐', exito: '✅', info: 'ℹ️' } as const

interface Props {
  tipo: keyof typeof ICONOS
  children: ReactNode
}

export function Alerta({ tipo, children }: Props) {
  return (
    <div className={`alerta alerta-${tipo}`} role={tipo === 'error' ? 'alert' : 'status'}>
      <span aria-hidden="true">{ICONOS[tipo]}</span>
      <div>{children}</div>
    </div>
  )
}
