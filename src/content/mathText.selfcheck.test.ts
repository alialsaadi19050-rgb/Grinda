import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'

// En radbrytning inne i $…$ gör att formeln visas som text med dollartecken. Det händer när
// generatorn tolkar \n i t.ex. \neg som radbrytning (då blir $\neg P$ till "$" + radbrytning + "eg P$").
const DATA = join(import.meta.dirname, '..', '..', 'public', 'content', 'data')
const files = existsSync(DATA) ? readdirSync(DATA).filter((f) => f.endsWith('.json')) : []

function* strings(o: unknown, path: string): Generator<[string, string]> {
  if (typeof o === 'string') yield [path, o]
  else if (Array.isArray(o)) for (const [i, v] of o.entries()) yield* strings(v, `${path}[${i}]`)
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) yield* strings(v, `${path}.${k}`)
}

describe.skipIf(!files.length)('formlerna i innehållet', () => {
  for (const f of files)
    it(`${f}: ingen radbrytning inne i $…$`, () => {
      const broken: string[] = []
      for (const [path, s] of strings(JSON.parse(readFileSync(join(DATA, f), 'utf8')), f))
        for (const m of s.matchAll(/(?<!\$)\$(?!\$)([^$]*)\$/g)) if (m[1].includes('\n')) broken.push(`${path}: ${m[0].slice(0, 30)}`)
      expect(broken).toEqual([])
    })
})
