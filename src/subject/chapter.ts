// Vilket kapitel du jobbar med i varje ämne. Stigen, Lär dig och menyns ”Kapitel” visar det
// kapitlet, och väljaren högst upp byter. Utan sparat val visas det senaste (nyaste) kapitlet.
import { useSyncExternalStore } from 'react'
import type { ContentIndex } from '../content/types.ts'
import { useSubject, type Subject } from './subject.ts'

type Chapter = ContentIndex['chapters'][number]

const KEY = 'grinda.chapter'
const read = (): Partial<Record<Subject, number>> => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return v && typeof v === 'object' ? v : {}
  } catch {
    return {}
  }
}

let chosen = read()
const listeners = new Set<() => void>()

export function setChapter(subject: Subject, id: number) {
  if (chosen[subject] === id) return
  chosen = { ...chosen, [subject]: id }
  try {
    localStorage.setItem(KEY, JSON.stringify(chosen))
  } catch {
    /* gäller bara den här sessionen */
  }
  listeners.forEach((l) => l())
}

/** Det valda kapitlet bland ämnets kapitel: det sparade om det finns, annars det senaste. */
export function pickChapter(chapters: Chapter[], subject: Subject, choice = chosen): Chapter | undefined {
  return chapters.find((c) => c.id === choice[subject]) ?? chapters[chapters.length - 1]
}

/** Det valda kapitlet i det aktuella ämnet, och en funktion för att byta. */
export function useChapter(chapters: Chapter[] | undefined): [Chapter | undefined, (id: number) => void] {
  const subject = useSubject()
  const choice = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => chosen,
  )
  return [chapters ? pickChapter(chapters, subject, choice) : undefined, (id) => setChapter(subject, id)]
}
