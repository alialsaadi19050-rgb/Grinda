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

// Där facit och mina svar skiljer sig godkänns båda (alsoAccept), t.ex. facits 17, 30, 43 i Diagnos 3.
describe.skipIf(!files.length)('Matte 5 kapitel 2: andra godkända svar', () => {
  for (const f of files) {
    const sec = JSON.parse(readFileSync(join(DATA, f), 'utf8')) as SectionFile
    for (const ex of sec.exercises)
      ex.parts.forEach((p) => {
        const a = p.answer
        if (!('alsoAccept' in a) || !a.alsoAccept) return
        for (const alt of a.alsoAccept as (string | string[])[]) {
          const input = Array.isArray(alt) ? (a.type === 'set' ? `{${alt.join(', ')}}` : alt.join('; ')) : alt
          it(`${ex.id}${p.label ?? ''}: ${input}`, () => {
            expect(checkAnswer(a, input).status).toBe('correct')
          })
        }
      })
  }
})

describe.skipIf(!files.length)('Matte 5 kapitel 2: både facits och exaktare svar godkänns', () => {
  const parts = new Map<string, Answer>()
  for (const f of files)
    for (const ex of (JSON.parse(readFileSync(join(DATA, f), 'utf8')) as SectionFile).exercises)
      for (const p of ex.parts) parts.set(`${ex.id}${p.label ?? ''}`, p.answer)
  const cases: [string, string][] = [
    ['m5-2242a', '160'], ['m5-2242a', '159,7'],
    ['m5-2259a', '310'], ['m5-2259a', '312'],
    ['m5-2263', '20'], ['m5-2263', '19,84'],
    ['m5-2273c', '110'], ['m5-2273c', '109'],
    ['m5-2272b', '9,6 · 10^6'], ['m5-2272b', '9575000'],
    ['m5-2145b', '-1'], ['m5-2145b', '4'],
    ['m5-2253', 'n ≥ 17'], ['m5-2253', 'n > 16'],
    ['m5-b2-16', '12 dygn'], ['m5-b2-16', '12'],
  ]
  for (const [id, input] of cases)
    it(`${id}: ${input}`, () => {
      const a = parts.get(id)
      expect(a, id).toBeDefined()
      expect(checkAnswer(a!, input).status).toBe('correct')
    })
})
