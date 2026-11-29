import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import type { SectionFile } from '../content/types.ts'
import { checkAnswer } from './check.ts'
import { facitInput } from './facitInput.ts'

// Facitsvaret som fylls i av ”Rätt enligt facit” ska också godkännas av rättningen.
const DATA = join(import.meta.dirname, '..', '..', 'public', 'content', 'data')
const files = existsSync(DATA) ? readdirSync(DATA).filter((f) => f.endsWith('.json')) : []

describe.skipIf(!files.length)('facitInput godkänns av rättningen', () => {
  for (const f of files) {
    const sec = JSON.parse(readFileSync(join(DATA, f), 'utf8')) as Partial<SectionFile>
    if (!Array.isArray(sec.exercises)) continue
    for (const ex of sec.exercises)
      ex.parts.forEach((p) => {
        if (p.answer.type === 'self') return
        const input = facitInput(p.answer)
        it(`${ex.id}${p.label ?? ''}: ${input}`, () => {
          expect(checkAnswer(p.answer, input).status).toBe('correct')
        })
      })
  }
})
