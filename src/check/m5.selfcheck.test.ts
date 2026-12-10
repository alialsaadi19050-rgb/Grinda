import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { Answer, SectionFile } from '../content/types.ts'
import { checkAnswer } from './check.ts'
import { evalNumber } from '../math/expr.ts'

const DATA = join(import.meta.dirname, '..', '..', 'public', 'content', 'data')
// Alla avsnitt i Matte 5 kapitel 2 (filerna ma5-*.json).
const files = existsSync(DATA) ? readdirSync(DATA).filter((f) => f.startsWith('ma5-')) : []
const fmt = (v: number) => String(Math.round(v * 1e4) / 1e4).replace('.', ',')

function studentInput(a: Answer): string | null {
  switch (a.type) {
    case 'number':
      return (a.approx ? a.approx.replace('.', ',') : fmt(evalNumber(a.value))) + (a.unit ? ' ' + a.unit : '')
    case 'list':
      return a.variables?.length ? a.items.join('; ') : a.items.map((i) => (/^-?\d+\/\d+$/.test(i) ? i : /^-?\d+\.\d+$/.test(i) ? i.replace('.', ',') : fmt(evalNumber(i)))).join('; ')
    case 'expression':
      return a.form === 'prime-factors' ? a.value.replace(/\*/g, ' · ') : a.value
    case 'periodic':
      return a.values.map((v) => `x = ${fmt(evalNumber(v))} + n*${fmt(evalNumber(a.period))}`).join(' eller ')
    case 'choice':
      return a.value
    case 'set':
      return a.elements.length ? `{${a.elements.join(', ')}}` : '∅'
    case 'inequality':
      return `${a.variable} ${a.op} ${a.bound}`
    default:
      return null
  }
}

describe.skipIf(!files.length)('Matte 5 kapitel 2: facit godkänns av rättningen', () => {
  for (const f of files) {
    const sec = JSON.parse(readFileSync(join(DATA, f), 'utf8')) as SectionFile
    for (const ex of sec.exercises)
      ex.parts.forEach((p) => {
        const input = studentInput(p.answer)
        if (input === null) return
        it(`${ex.id}${p.label ?? ''}: ${input}`, () => {
          expect(checkAnswer(p.answer, input).status).toBe('correct')
        })
      })
  }
})
