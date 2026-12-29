import { describe, expect, it } from 'vitest'
import { formatearPesos } from './formato'
import {
  estadoFactura,
  fechaPagoSugerida,
  mesATexto,
  mesSiguiente,
  textoAMes,
  textoFrecuencia,
  textoTotalCuotas,
  textoVencimiento,
  type GastoFijo,
} from './facturasApi'

const base: GastoFijo = {
  id: 1,
  concepto: 'Internet',
  monto: 125000,
  categoriaId: 1,
  categoriaNombre: 'Necesidades',
  categoriaColor: '#31572c',
  categoriaArchivada: false,
  diaPago: 5,
  anioInicio: 2026,
  mesInicio: 1,
  cuotas: null,
  finAnio: null,
  finMes: null,
  terminado: false,
  vigente: true,
  pagos: 0,
  cuotasPlan: null,
  total: null,
  pagado: null,
  porPagar: null,
}

describe('estado y vencimiento de una factura', () => {
  const hoy = '2026-12-10'

  it('pagada, vencida o pendiente', () => {
    expect(estadoFactura({ pagada: true, vence: '2026-12-02' }, hoy)).toBe('pagada')
    expect(estadoFactura({ pagada: false, vence: '2026-12-02' }, hoy)).toBe('vencida')
    expect(estadoFactura({ pagada: false, vence: '2026-12-10' }, hoy)).toBe('pendiente')
    expect(estadoFactura({ pagada: false, vence: null }, hoy)).toBe('pendiente')
  })

  it('dice cuando vence o cuando se pago', () => {
    expect(textoVencimiento({ pagada: false, vence: '2026-12-15', fechaPago: null }, hoy)).toBe('Vence el 15')
    expect(textoVencimiento({ pagada: false, vence: '2026-12-02', fechaPago: null }, hoy)).toBe('Venció el 2')
    expect(textoVencimiento({ pagada: true, vence: '2026-12-02', fechaPago: '2026-12-03' }, hoy)).toBe('Pagada el 3')
    expect(textoVencimiento({ pagada: false, vence: null, fechaPago: null }, hoy)).toBeNull()
  })
})

describe('frecuencia de un gasto fijo', () => {
  it('cada mes, por cuotas o terminado', () => {
    expect(textoFrecuencia(base)).toBe('Cada mes desde enero 2026')
    expect(textoFrecuencia({ ...base, anioInicio: 2026, mesInicio: 11, cuotas: 3, finAnio: 2027, finMes: 1 })).toBe(
      '3 cuotas: noviembre 2026 a enero 2027',
    )
    expect(textoFrecuencia({ ...base, cuotas: 1, finAnio: 2026, finMes: 1 })).toBe('1 cuota en enero 2026')
    expect(textoFrecuencia({ ...base, terminado: true, finAnio: 2026, finMes: 3 })).toBe('Terminado: último mes marzo 2026')
  })
})

describe('meses y fechas', () => {
  it('pasa al mes siguiente cruzando el año', () => {
    expect(mesSiguiente({ anio: 2026, mes: 12 })).toEqual({ anio: 2027, mes: 1 })
    expect(mesSiguiente({ anio: 2026, mes: 3 })).toEqual({ anio: 2026, mes: 4 })
  })

  it('convierte el valor de un campo de mes', () => {
    expect(mesATexto({ anio: 2026, mes: 3 })).toBe('2026-03')
    expect(textoAMes('2026-03')).toEqual({ anio: 2026, mes: 3 })
    expect(textoAMes('2026-13')).toBeNull()
    expect(textoAMes('')).toBeNull()
  })

  it('sugiere la fecha del pago', () => {
    const dic = { anio: 2026, mes: 12 }
    expect(fechaPagoSugerida({ vence: '2026-12-15' }, dic, '2026-12-29', '2026-12-29')).toBe('2026-12-29')
    const nov = { anio: 2026, mes: 11 }
    expect(fechaPagoSugerida({ vence: '2026-11-15' }, nov, '2026-12-29', '2026-11-30')).toBe('2026-11-15')
    expect(fechaPagoSugerida({ vence: null }, nov, '2026-12-29', '2026-11-30')).toBe('2026-11-30')
  })

  it('muestra el total de un plan por cuotas', () => {
    expect(textoTotalCuotas(111_561, 3)).toBe(`Total: ${formatearPesos(334_683)} (3 cuotas de ${formatearPesos(111_561)})`)
    expect(textoTotalCuotas(50_000, 1)).toBe(`Total: ${formatearPesos(50_000)} (1 cuota de ${formatearPesos(50_000)})`)
    expect(textoTotalCuotas(null, 3)).toBeNull()
    expect(textoTotalCuotas(111_561, 0)).toBeNull()
    expect(textoTotalCuotas(111_561, Number(''))).toBeNull()
  })
})
