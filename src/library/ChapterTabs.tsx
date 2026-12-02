// Väljare för kapitlen i ett ämne, högst upp på stigen och i Lär dig. Visas bara när ämnet
// har mer än ett kapitel.
import type { ContentIndex } from '../content/types.ts'

type Chapter = ContentIndex['chapters'][number]

/** ”Fysik 2 · kapitel 3” → ”Kapitel 3”. */
export function shortChapterLabel(c: Chapter): string {
  const s = (c.label ?? `Kapitel ${c.id}`).split('·').pop()!.trim()
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function ChapterTabs({
  chapters,
  current,
  onSelect,
  count,
}: {
  chapters: Chapter[]
  current: number
  onSelect: (id: number) => void
  /** Klara och totalt antal uppgifter i kapitlet. */
  count?: (id: number) => { solved: number; total: number }
}) {
  if (chapters.length < 2) return null
  return (
    <nav className="chtabs" aria-label="Välj kapitel">
      {chapters.map((c) => {
        const n = count?.(c.id)
        const on = c.id === current
        return (
          <button key={c.id} className={`chtab ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => onSelect(c.id)}>
            <small>{shortChapterLabel(c)}</small>
            <b>{c.title}</b>
            {n && (
              <span className="chtab-meta">
                <span className="chtab-bar" aria-hidden="true">
                  <i style={{ width: `${n.total ? (100 * n.solved) / n.total : 0}%` }} />
                </span>
                {n.solved}/{n.total}
              </span>
            )}
          </button>
        )
      })}
    </nav>
  )
}
