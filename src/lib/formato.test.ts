import { describe, expect, it } from 'vitest'
import { formatearPesos, primerNombre } from './formato'
import { errorContrasena, limpiarCodigo } from './validacion'

describe('formatearPesos', () => {
  it('usa pesos colombianos sin decimales y con puntos de miles', () => {
    expect(formatearPesos(1886356)).toBe('$ 1.886.356')
    expect(formatearPesos(0)).toBe('$ 0')
    expect(formatearPesos(999.6)).toBe('$ 1.000')
  })

  it('muestra los negativos', () => {
    expect(formatearPesos(-160742)).toContain('160.742')
    expect(formatearPesos(-160742)).toContain('-')
  })
})

describe('primerNombre', () => {
  it('toma la primera palabra', () => {
    expect(primerNombre('  Angie Paola ')).toBe('Angie')
    expect(primerNombre('')).toBe('')
  })
})

describe('validacion', () => {
  it('exige 8 caracteres con letras y numeros', () => {
    expect(errorContrasena('Finix2026')).toBeNull()
    expect(errorContrasena('corta1')).not.toBeNull()
    expect(errorContrasena('soloLetras')).not.toBeNull()
    expect(errorContrasena('12345678')).not.toBeNull()
  })

  it('limpia el codigo de 6 digitos', () => {
    expect(limpiarCodigo('123 456')).toBe('123456')
    expect(limpiarCodigo('12a34-5678')).toBe('123456')
  })
})
