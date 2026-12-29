import { describe, expect, it } from 'vitest'
import { formatearFecha } from './formato'
import { enlaceInvitacion, mensajeInvitacion } from './invitacionesApi'

describe('enlaceInvitacion', () => {
  it('arma el enlace de registro con el token', () => {
    expect(enlaceInvitacion('https://finix-software.vercel.app', 'abc_DEF-123')).toBe(
      'https://finix-software.vercel.app/registro?inv=abc_DEF-123',
    )
  })

  it('no duplica la barra final del origen', () => {
    expect(enlaceInvitacion('http://localhost:5173/', 'x')).toBe('http://localhost:5173/registro?inv=x')
  })

  it('el token se puede leer de vuelta desde la URL', () => {
    const enlace = enlaceInvitacion('http://localhost:5173', 'k3J9_a-B')
    expect(new URL(enlace).searchParams.get('inv')).toBe('k3J9_a-B')
  })
})

describe('mensajeInvitacion', () => {
  it('incluye el enlace y el codigo', () => {
    const texto = mensajeInvitacion('https://finix.test/registro?inv=t', '7KQM-4TXP')
    expect(texto).toContain('https://finix.test/registro?inv=t')
    expect(texto).toContain('7KQM-4TXP')
  })
})

describe('formatearFecha', () => {
  it('muestra la fecha en hora de Colombia', () => {
    // 3 a. m. UTC del 6 de enero = 10 p. m. del 5 de enero en Bogota
    expect(formatearFecha('2027-01-06T03:00:00Z')).toMatch(/^5 ene\w* 2027$/)
  })
})
