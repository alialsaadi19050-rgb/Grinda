import type { Answer } from '../content/types.ts'
import { evalNumber } from '../math/expr.ts'

const fmt = (v: number) => String(Math.round(v * 1e4) / 1e4).replace('.', ',')

function num(expr: string): string {
  try {
    const v = evalNumber(expr)
    // Jättestora tal (t.ex. 64^200) skrivs som uttrycket självt.
    return Number.isFinite(v) ? fmt(v) : expr
  } catch {
    return expr
  }
}

/**
 * Facitsvaret skrivet som ett elevsvar, så som rättningen godkänner det.
 * Fylls i svarsrutan när du markerar en del som rätt efter att ha jämfört med facit.
 * Tom text för självbedömda delar.
 */
export function facitInput(a: Answer): string {
  switch (a.type) {
    case 'number':
      return (a.approx ? a.approx.replace('.', ',') : num(a.value)) + (a.unit ? ' ' + a.unit : '')
    case 'list':
      return a.variables?.length ? a.items.join('; ') : a.items.map(num).join('; ')
    case 'expression':
    case 'set-expression':
    case 'choice':
      return a.value
    case 'periodic':
      return a.values.map((v) => `${a.variable ?? 'x'} = ${num(v)} + n*${num(a.period)}`).join(' eller ')
    case 'set':
      return `{${[...a.elements, ...(a.infinite ? ['...'] : [])].join(', ')}}`
    case 'inequality':
      return `${a.variable} ${a.op} ${a.bound}`
    case 'self':
      return ''
  }
}
