import { describe, expect, it } from 'vitest'
import { agruparPorMes, faltaParaMeta, signoEnBolsillo, textoTipo } from './ahorroApi'

describe('ahorroApi', () => {
  it('nombra cada tipo de movimiento', () => {
    expect(textoTipo('APORTE')).toBe('Aporte')
    expect(textoTipo('RETIRO')).toBe('Retiro')
    expect(textoTipo('RENDIMIENTO')).toBe('Rendimiento')
  })

  it('solo el retiro baja el saldo del bolsillo', () => {
    expect(signoEnBolsillo('APORTE')).toBe('+')
    expect(signoEnBolsillo('RENDIMIENTO')).toBe('+')
    expect(signoEnBolsillo('RETIRO')).toBe('−')
  })

  it('calcula lo que falta para la meta', () => {
    expect(faltaParaMeta({ meta: 3_000_000, saldo: 1_200_000 })).toBe(1_800_000)
    expect(faltaParaMeta({ meta: 3_000_000, saldo: 3_500_000 })).toBe(0)
    expect(faltaParaMeta({ meta: null, saldo: 500 })).toBeNull()
  })

  it('agrupa el historial por mes conservando el orden', () => {
    const grupos = agruparPorMes([
      { id: 3, fecha: '2026-12-20' },
      { id: 2, fecha: '2026-12-01' },
      { id: 1, fecha: '2026-11-15' },
    ])
    expect(grupos.map((g) => g.titulo)).toEqual(['Diciembre 2026', 'Noviembre 2026'])
    expect(grupos[0].items.map((m) => m.id)).toEqual([3, 2])
  })
})
