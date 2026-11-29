import { useMemo } from 'react'
import { mathInlineToHtml, mathTextToHtml } from './mathText.ts'

export function MathText({ text, className }: { text: string; className?: string }) {
  const html = useMemo(() => mathTextToHtml(text), [text])
  if (!text) return null
  return <div className={`math-text ${className ?? ''}`} dangerouslySetInnerHTML={{ __html: html }} />
}

/** Kort text med matte på en rad, t.ex. i en knapp. */
export function MathSpan({ text, className }: { text: string; className?: string }) {
  const html = useMemo(() => mathInlineToHtml(text), [text])
  if (!text) return null
  return <span className={`math-text ${className ?? ''}`} dangerouslySetInnerHTML={{ __html: html }} />
}
