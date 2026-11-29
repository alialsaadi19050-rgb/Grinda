// Kontrollerar genomgångarna: att varje formel går att rita med KaTeX och att facit till
// varje testfråga godkänns av rättningen. Genomgångarna ligger utanför git (de kommer från
// boken), så testet hoppar över sig själv om filen saknas.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import katex from 'katex'
import { describe, expect, it } from 'vitest'
import type { Answer, Lesson, LessonBlock } from '../content/types.ts'
import { checkAnswer } from '../check/check.ts'
import { evalNumber } from '../math/expr.ts'

const FILE = join(import.meta.dirname, '..', '..', 'public', 'content', 'data', 'lessons.json')
const lessons: Lesson[] = existsSync(FILE) ? (JSON.parse(readFileSync(FILE, 'utf8')) as { lessons: Lesson[] }).lessons : []

/** All text i ett block där det kan finnas matte. */
function texts(b: LessonBlock): string[] {
  switch (b.type) {
    case 'text':
    case 'tip':
      return [b.text]
    case 'term':
      return [b.term, b.text]
    case 'rule':
    case 'aside':
    case 'mistake':
      return [b.title, b.text]
    case 'example':
      return [b.title, b.prompt, b.answer ?? '', ...b.steps.map((s) => (typeof s === 'string' ? s : s.text))]
    case 'check':
      return [b.prompt, b.solution, b.hint ?? '']
    case 'derivation':
      return [b.title, b.intro ?? '', b.result ?? '', ...b.steps.flatMap((s) => [s.math, s.why])]
    case 'goals':
    case 'summary':
      return b.items
    case 'think':
      return [b.prompt, b.answer]
    case 'animation':
      return [b.caption]
    case 'figure':
      return [b.caption ?? '']
    case 'problem':
      return [b.title, b.prompt, b.why ?? '', b.model ?? '', ...b.steps.flatMap((s) => [s.ask, s.explain, s.hint ?? '']), ...(b.rubric ?? []).map((r) => r.text)]
    case 'order':
      return [b.title ?? '', b.prompt, b.explain ?? '', ...b.items]
    case 'spot':
      return [b.title ?? '', b.prompt, b.explain, ...b.lines]
    case 'match':
      return [b.title ?? '', b.prompt, b.explain ?? '', ...b.pairs.flatMap((p) => [p.left, p.right])]
    case 'ladder':
      return [b.title, ...b.rungs.flatMap((r) => [r.prompt, r.answer, r.note])]
  }
}

/** Plockar ut $$…$$ och $…$ ur en text. */
function formulas(s: string): { tex: string; display: boolean }[] {
  const out: { tex: string; display: boolean }[] = []
  const rest = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex: string) => {
    out.push({ tex, display: true })
    return ' '
  })
  for (const m of rest.matchAll(/\$([^$]+)\$/g)) out.push({ tex: m[1], display: false })
  return out
}

const canonical = (a: Answer): string[] => {
  if (a.type === 'choice') return [a.value]
  if (a.type !== 'number') return []
  const unit = a.unit ? ` ${a.unit}` : ''
  const v = evalNumber(a.value)
  const out = [`${String(v).replace('.', ',')}${unit}`]
  if (a.approx) out.push(`${a.approx.replace('.', ',')}${unit}`)
  return out
}

describe.skipIf(!lessons.length)('genomgångarna', () => {
  for (const l of lessons) {
    it(`${l.id}: all matte går att rita`, () => {
      for (const b of l.blocks)
        for (const t of texts(b))
          for (const f of formulas(t)) expect(() => katex.renderToString(f.tex, { throwOnError: true, displayMode: f.display }), f.tex).not.toThrow()
    })
    it(`${l.id}: facit till testfrågorna godkänns`, () => {
      const answers = l.blocks.flatMap((b) => (b.type === 'check' ? [{ answer: b.answer, where: b.prompt }] : b.type === 'problem' ? b.steps.flatMap((s) => (s.answer ? [{ answer: s.answer, where: `${b.title}: ${s.ask}` }] : [])) : []))
      for (const { answer, where } of answers) {
        if (answer.type === 'choice') expect(answer.options, where).toContain(answer.value)
        for (const input of canonical(answer)) expect(checkAnswer(answer, input), `${where} → ${input}`).toMatchObject({ status: 'correct' })
      }
    })
    it(`${l.id}: övningarna hänger ihop`, () => {
      for (const b of l.blocks) {
        if (b.type === 'spot') expect(b.wrong >= 0 && b.wrong < b.lines.length, b.prompt).toBe(true)
        if (b.type === 'order') expect(new Set(b.items).size, b.prompt).toBe(b.items.length)
        if (b.type === 'match') expect(new Set(b.pairs.map((p) => p.right)).size, b.prompt).toBe(b.pairs.length)
        if (b.type === 'problem') expect(b.steps.length, b.title).toBeGreaterThan(0)
      }
    })
  }
})
