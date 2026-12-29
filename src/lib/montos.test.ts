import { describe, expect, it } from 'vitest'
import {
  agruparPorDia,
  avance,
  fechaSugerida,
  formatearMontoEntrada,
  hoyBogota,
  leerMonto,
  mesDeFecha,
  tituloDia,
} from './montos'
import { mesAnterior } from './movimientosApi'

describe('montos', () => {
  it('lee lo que se escribe como pesos enteros', () => {
    expect(leerMonto('1.234.567')).toBe(1234567)
    expect(leerMonto('$ 45 000')).toBe(45000)
    expect(leerMonto('007')).toBe(7)
    expect(leerMonto('')).toBeNull()
    expect(leerMonto('abc')).toBeNull()
  })

  it('formatea con puntos de mil y vuelve a leerse igual', () => {
    expect(formatearMontoEntrada(1234567)).toBe('1.234.567')
    expect(formatearMontoEntrada(500)).toBe('500')
    expect(formatearMontoEntrada(null)).toBe('')
    expect(leerMonto(formatearMontoEntrada(98765432))).toBe(98765432)
  })
})

describe('fechas', () => {
  it('hoy en hora de Colombia', () => {
    expect(hoyBogota(new Date('2027-01-01T03:00:00Z'))).toBe('2026-12-31')
  })

  it('sugiere una fecha dentro del mes que se esta viendo', () => {
    expect(fechaSugerida({ anio: 2026, mes: 12 }, '2026-12-29')).toBe('2026-12-29')
    expect(fechaSugerida({ anio: 2026, mes: 2 }, '2026-12-29')).toBe('2026-02-28')
    expect(fechaSugerida({ anio: 2027, mes: 3 }, '2026-12-29')).toBe('2027-03-01')
  })

  it('titula los dias', () => {
    expect(tituloDia('2026-12-29', '2026-12-29')).toBe('Hoy')
    expect(tituloDia('2026-12-28', '2026-12-29')).toBe('Ayer')
    expect(tituloDia('2026-12-31', '2027-01-01')).toBe('Ayer')
    expect(tituloDia('2026-12-15', '2026-12-29')).toMatch(/^mar\w* 15 dic\w*$/)
  })

  it('saca el mes de una fecha', () => {
    expect(mesDeFecha('2027-01-05')).toEqual({ anio: 2027, mes: 1 })
  })

  it('agrupa por dia sin cambiar el orden', () => {
    const grupos = agruparPorDia([
      { fecha: '2026-12-29', id: 3 },
      { fecha: '2026-12-29', id: 2 },
      { fecha: '2026-12-20', id: 1 },
    ])
    expect(grupos.map((g) => [g.fecha, g.items.map((i) => i.id)])).toEqual([
      ['2026-12-29', [3, 2]],
      ['2026-12-20', [1]],
    ])
  })
})

describe('mesAnterior', () => {
  it('nombra el mes del que viene el saldo, cruzando el año', () => {
    expect(mesAnterior({ anio: 2027, mes: 1 })).toEqual({ anio: 2026, mes: 12 })
    expect(mesAnterior({ anio: 2026, mes: 12 })).toEqual({ anio: 2026, mes: 11 })
  })
})

describe('avance del presupuesto', () => {
  it('calcula el porcentaje gastado y si se paso', () => {
    expect(avance(50, 200)).toEqual({ ancho: 25, excedido: false })
    expect(avance(146000, 140351)).toEqual({ ancho: 100, excedido: true })
    expect(avance(0, 0)).toEqual({ ancho: 0, excedido: false })
    expect(avance(10, 0)).toEqual({ ancho: 100, excedido: true })
  })
})
