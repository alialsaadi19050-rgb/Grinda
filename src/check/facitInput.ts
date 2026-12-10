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
 * Ett tal i en lista: avrundat bara om det inte ändrar värdet. Listor rättas oftast utan (eller med snäv) tolerans,
 * så 27/64 ska stå kvar som bråk (inte 0,4219) och 0,321875 med alla decimaler.
 */
function exact(expr: string): string {
  try {
    const v = evalNumber(expr)
    if (Number.isFinite(v) && Math.abs(Math.round(v * 1e4) / 1e4 - v) < 1e-12) return fmt(v)
  } catch {
    return expr
  }
  return /^-?\d+\.\d+$/.test(expr.trim()) ? expr.trim().replace('.', ',') : expr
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
      return a.variables?.length ? a.items.join('; ') : a.items.map(exact).join('; ')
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
