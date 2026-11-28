import { describe, expect, it } from 'vitest'
import { mathTextToHtml } from './mathText.ts'

describe('mathTextToHtml', () => {
  it('gör fet och kursiv text', () => {
    expect(mathTextToHtml('**fet** och *kursiv*')).toBe('<p><strong>fet</strong> och <em>kursiv</em></p>')
  })

  it('låter fetstil omsluta matte', () => {
    const html = mathTextToHtml('**Steg 1: Lös $x = 1$.** Sedan')
    expect(html.startsWith('<p><strong>Steg 1: Lös ')).toBe(true)
    expect(html).toContain('katex')
    expect(html).toContain('.</strong> Sedan')
    expect(html).not.toContain('**')
  })

  it('stänger fetstil som inte avslutas på raden', () => {
    expect(mathTextToHtml('**öppen')).toBe('<p><strong>öppen</strong></p>')
  })

  it('läcker inte fetstil till nästa rad', () => {
    expect(mathTextToHtml('**a\nb')).toBe('<p><strong>a</strong><br>b</p>')
  })
})
