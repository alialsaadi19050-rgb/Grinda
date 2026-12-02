import { describe, expect, it } from 'vitest'
import { pickChapter } from './chapter.ts'

const ch = (id: number) => ({ id, title: `K${id}`, subject: 'fysik' as const, sections: [] })
const chapters = [ch(102), ch(103)]

describe('valt kapitel', () => {
  it('visar det senaste kapitlet om inget är valt', () => {
    expect(pickChapter(chapters, 'fysik', {})?.id).toBe(103)
  })
  it('kommer ihåg valet per ämne', () => {
    expect(pickChapter(chapters, 'fysik', { fysik: 102 })?.id).toBe(102)
    expect(pickChapter(chapters, 'fysik', { matte4: 102 })?.id).toBe(103)
  })
  it('faller tillbaka på det senaste om det valda kapitlet inte finns', () => {
    expect(pickChapter(chapters, 'fysik', { fysik: 999 })?.id).toBe(103)
    expect(pickChapter([], 'fysik', {})).toBeUndefined()
  })
})
