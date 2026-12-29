import { describe, expect, it } from 'vitest'
import { colorGrupo, estadoSuma, limitarPorcentaje, mesActual, mismoMes, moverMes, nombreMes, sumar } from './presupuesto'

describe('mesActual', () => {
  it('usa la hora de Colombia', () => {
    // 1 de enero 03:00 UTC = 31 de diciembre 22:00 en Bogota
    expect(mesActual(new Date('2027-01-01T03:00:00Z'))).toEqual({ anio: 2026, mes: 12 })
    expect(mesActual(new Date('2027-01-01T06:00:00Z'))).toEqual({ anio: 2027, mes: 1 })
  })
})

describe('moverMes', () => {
  it('cruza el cambio de año en ambos sentidos', () => {
    expect(moverMes({ anio: 2026, mes: 12 }, 1)).toEqual({ anio: 2027, mes: 1 })
    expect(moverMes({ anio: 2027, mes: 1 }, -1)).toEqual({ anio: 2026, mes: 12 })
    expect(moverMes({ anio: 2026, mes: 5 }, 14)).toEqual({ anio: 2027, mes: 7 })
    expect(moverMes({ anio: 2026, mes: 5 }, 0)).toEqual({ anio: 2026, mes: 5 })
  })

  it('compara meses', () => {
    expect(mismoMes({ anio: 2026, mes: 12 }, moverMes({ anio: 2027, mes: 1 }, -1))).toBe(true)
    expect(mismoMes({ anio: 2026, mes: 12 }, { anio: 2025, mes: 12 })).toBe(false)
  })
})

describe('nombreMes', () => {
  it('nombra el mes en español', () => {
    expect(nombreMes({ anio: 2026, mes: 12 })).toBe('Diciembre 2026')
    expect(nombreMes({ anio: 2027, mes: 1 }, false)).toBe('enero 2027')
  })
})

describe('porcentajes', () => {
  it('limita a enteros entre 0 y 100', () => {
    expect(limitarPorcentaje(120)).toBe(100)
    expect(limitarPorcentaje(-5)).toBe(0)
    expect(limitarPorcentaje(33.6)).toBe(34)
    expect(limitarPorcentaje(Number('abc'))).toBe(0)
  })

  it('dice cuanto falta o sobra para 100', () => {
    expect(sumar([50, 30, 20])).toBe(100)
    expect(estadoSuma(100)).toEqual({ completo: true, texto: 'Suma 100 %' })
    expect(estadoSuma(90)).toEqual({ completo: false, texto: 'Faltan 10 % por repartir' })
    expect(estadoSuma(105)).toEqual({ completo: false, texto: 'Te pasaste por 5 %' })
  })

  it('el grupo de ahorro siempre tiene su color', () => {
    expect(colorGrupo(0, true)).toBe(colorGrupo(5, true))
    expect(colorGrupo(0, false)).not.toBe(colorGrupo(1, false))
  })
})
