// Lösningen till en deluppgift. En rad med bara [[figur]] visar nästa figur ur solutionFigures
// just där i texten, så att grafen hamnar bredvid stegen den förklarar. Figurer utan egen rad
// visas sist.
import type { ReactNode } from 'react'
import type { Figure } from '../content/types.ts'
import { Figures } from '../ui/Figure.tsx'
import { MathText } from '../ui/MathText.tsx'

export const FIGURE_MARK = /^[ \t]*\[\[figur\]\][ \t]*$/m

export function Solution({ text, figures, className }: { text: string; figures?: Figure[]; className?: string }) {
  const chunks = text.split(new RegExp(FIGURE_MARK.source, 'gm'))
  const figs = figures ?? []
  const out: ReactNode[] = []
  chunks.forEach((chunk, i) => {
    if (chunk.trim()) out.push(<MathText key={`t${i}`} text={chunk.trim()} />)
    if (i < chunks.length - 1 && figs[i]) out.push(<Figures key={`f${i}`} figures={[figs[i]]} />)
  })
  const rest = figs.slice(chunks.length - 1)
  if (rest.length) out.push(<Figures key="rest" figures={rest} />)
  return <div className={className}>{out}</div>
}
